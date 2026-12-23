/* Renders nature-conservation analyses from data/nature.json into [data-nature] hosts. */
window.KaurCharts.mount('nature', (d) => {
  'use strict';
  const C = window.KaurCharts, { fmt } = C;
  const pa = d.protected_areas, hb = d.habitats, sp = d.species_stats, ss = d.species_sites, kh = d.key_habitats;
  const lastV = hb.per_version[hb.per_version.length - 1];
  const share = (a, b) => (b ? (100 * a) / b : 0);
  const topLand = [...pa.by_type].filter((r) => r.n_land_area > 0).sort((a, b) => b.land_ha - a.land_ha);
  const GROUPS = { Katteseemnetaimed: 'Õistaimed' };
  const goodShare = (v) => share(v.counts['1'] + v.counts['2'], v.rated);

  const builders = {
    /* ---- Ökosüsteemid ---- */
    efindings(host) {
      const p = hb.paired, li = [];
      li.push(`<li><b>Elupaigad Natura 2000 aladel:</b> ${fmt(goodShare(lastV), 0)}% hinnatud elupaikadest on säilinud hästi või väga hästi (${lastV.version}).</li>`);
      if (p && p.n) li.push(`<li><b>Muutus:</b> ${p.from}. ja ${p.to}. aasta hinnang on ${fmt(share(p.same, p.n), 0)}% juhtudest sama; paranes ${fmt(p.improved, 0)} ja halvenes ${fmt(p.worsened, 0)} hinnangut. Suur osa hinnanguid võib olla vahepeal uuendamata (kinnitamata).</li>`);
      li.push(`<li><b>Metsa vääriselupaigad:</b> registris on ${fmt(kh.n, 0)} ala, kokku ${fmt(kh.area_ha / 1000, 0)} tuhat ha. Kehtiv kaitseleping on ${fmt(kh.with_contract, 0)} alal. Registri kasv näitab uusi inventuure, mitte seda, et vääriselupaiku tekkis juurde.</li>`);
      host.innerHTML = `<ul class="findings">${li.join('')}</ul>`;
    },
    areas(host) {
      if (pa.zones == null) { // results made before zones were told apart count the same land twice
        host.innerHTML = '<p class="viz-note">Kaitsealade pindala siin praegu ei ole. Varasem graafik liitis kaitseala ja selle sees olevad vööndid, seega oli pindala liiga suur (rahvusparkidel üle kahe korra). Graafik tuleb tagasi, kui andmed on uuesti koondatud.</p>';
        return;
      }
      const [top] = topLand;
      C.natureBars(host, { rows: topLand.map((r) => ({ name: r.name, value: r.land_ha / 1000, note: `${fmt(r.n, 0)} ala` })), unit: 'tuhat ha', fmt: (v) => fmt(v, 1), title: 'Kaitsealade pindala', subtitle: 'Maismaa pindala kaitseala liigi järgi, tuhat ha.', color: C.SLOTS[2],
        note: 'Eri liiki alad võivad kattuda, seega ei saa pindalasid kokku liita. Kaitsealade vööndeid eraldi ei loeta. Rahvusparkide pindala on siin suurem kui Euroopa kaitsealade andmebaasis; põhjus on selgitamata. Ühik (ha) on eeldatud.' });
      C.punch(host, `Kõige suurema maismaapindalaga kaitseala liik on ${top.name}: ${fmt(top.land_ha / 1000, 0)} tuhat ha.`);
    },
    habgroups(host) {
      const g = hb.groups_latest, poor = (x) => share(x.counts['3'], x.rated);
      C.natureClasses(host, { cats: g.map((x) => ({ label: x.name, counts: x.counts, n: x.rated })), title: 'Natura 2000 elupaikade säilimine', subtitle: `Osa hinnatud elupaikadest, % (${lastV.version}); n = hinnangute arv.`, height: 330,
        note: 'Üks hinnang on ühe elupaigatüübi seisund ühel alal, sõltumata selle suurusest. See ei ole hinnang kogu Eesti kohta.' });
      const rs = g.filter((x) => x.rated >= 100).sort((a, b) => poor(b) - poor(a)), worst = rs[0], best = rs[rs.length - 1];
      C.punch(host, rs.length > 1
        ? `Suurtest rühmadest on kõige kehvemini säilinud ${worst.name.toLowerCase()}: ${fmt(poor(worst), 0)}% hinnangutest on „keskmiselt või vähe säilinud“. Kõige paremini on säilinud ${best.name.toLowerCase()} (${fmt(poor(best), 0)}%).`
        : `Hinnanguid on liiga vähe, et rühmi võrrelda (${fmt(g.reduce((a, x) => a + x.rated, 0), 0)}).`);
    },
    keyhab(host) {
      const t = kh.by_type.slice(0, 10), [a, b] = t;
      C.natureBars(host, { rows: t.map((r) => ({ name: r.name, value: r.area_ha / 1000, note: `${fmt(r.n, 0)} vääriselupaika` })), unit: 'tuhat ha', title: 'Vääriselupaikade pindala', subtitle: `Registris olevad vääriselupaigad tüübi järgi, tuhat ha${kh.by_type.length > 10 ? '; kümme suuremat tüüpi' : ''}.`, color: C.SLOTS[2], fmt: (v) => fmt(v, 1),
        note: 'Vääriselupaik on metsaosa, kus elab tõenäoliselt ohustatud või haruldasi liike. Ühik (ha) on eeldatud; alade kattumist ei ole kontrollitud.' });
      C.punch(host, `Vääriselupaikade pindalast moodustavad suurima osa ${a.name.toLowerCase()} (${fmt(share(a.area_ha, kh.area_ha), 0)}%)${b ? ` ja ${b.name.toLowerCase()} (${fmt(share(b.area_ha, kh.area_ha), 0)}%)` : ''}.`);
    },
    /* ---- Liigid ---- */
    findings(host) {
      const li = [], v = sp.per_version[sp.per_version.length - 1], alien = ss.alien_by_group[0];
      li.push(`<li><b>Kaitsealused liigid:</b> registris on ${fmt(ss.protected_species_sites, 0)} leiukohta.</li>`);
      if (alien) li.push(`<li><b>Võõrliigid:</b> registris on ${fmt(ss.alien_sites, 0)} leiukohta, neist ${fmt(share(alien.sites, ss.alien_sites), 0)}% on ${(GROUPS[alien.name] || alien.name).toLowerCase()}. See näitab, mida on kaardistatud, mitte seda, millist võõrliiki on kõige rohkem.</li>`);
      li.push(`<li><b>Natura 2000 alade liigid:</b> ${fmt(goodShare(v), 0)}% hinnatud kirjetest on märgitud heaks või eeskujulikuks (${v.version}), kuid ${fmt(100 - share(v.rated, v.records), 0)}% kirjetest on hindamata.</li>`);
      li.push('<li><b>Leiukoht ei ole arvukus:</b> leiukohti on rohkem seal, kus on rohkem otsitud.</li>');
      host.innerHTML = `<ul class="findings">${li.join('')}</ul>`;
    },
    spgroups(host) {
      const sites = (g) => Object.values(g.by_category).reduce((a, n) => a + n, 0), name = (g) => GROUPS[g.name] || g.name;
      const rows = [...ss.by_group].sort((a, b) => sites(b) - sites(a)), all = rows.reduce((a, g) => a + sites(g), 0), [a, b] = rows;
      C.natureBars(host, { rows: rows.slice(0, 10).map((g) => ({ name: name(g), value: sites(g), note: `${fmt(g.species, 0)} liiki` })), unit: 'leiukohta', title: 'Kaitsealuste liikide leiukohad', subtitle: `Registris olevate leiukohtade arv liigirühma järgi${rows.length > 10 ? ', kümme suuremat rühma' : ''}.`, color: C.SLOTS[2],
        note: 'Arv sõltub sellest, kui palju on liike otsitud ja registreeritud. Rühmade arvukust selle järgi võrrelda ei saa.' });
      C.punch(host, `${fmt(share(sites(a), all), 0)}% kaitsealuste liikide leiukohtadest on ${name(a).toLowerCase()}${b ? ` ja ${fmt(share(sites(b), all), 0)}% ${name(b).toLowerCase()}` : ''}.`);
    },
    methods(host) {
      host.innerHTML = `<div class="methods"><b>Andmed ja meetod</b> <span class="review-flag">valdkonnaeksperdi ülevaatuseta</span>
        <p><b>Andmed:</b> Keskkonnaagentuuri avaandmed Eesti looduse infosüsteemist (EELIS): kaitsealad, Natura 2000 alad, liikide leiukohad ja vääriselupaigad.</p>
        <p><b>Mis andmed need on:</b> register, mitte korrapärane loendus. Seepärast ei näita need, kas liike või elupaiku on looduses rohkem või vähem.</p>
        <p><b>Natura hinnang:</b> ekspert hindab elupaika või liiki ühel alal. See ei ole hinnang kogu Eesti kohta.</p>
        <p><b>Kaitse:</b> kaitsealuste liikide asukohti me ei näita. Andmed on koondatud ${d.meta.generated_utc.slice(0, 10)}.</p></div>`;
    },
  };
  return builders;
});
