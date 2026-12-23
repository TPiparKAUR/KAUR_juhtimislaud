/* Renders nature-conservation analyses from data/nature.json into [data-nature] hosts. */
window.KaurCharts.mount('nature', (d) => {
  'use strict';
  const C = window.KaurCharts, { fmt } = C;
  const pa = d.protected_areas, hb = d.habitats, sp = d.species_stats, ss = d.species_sites, kh = d.key_habitats;
  const lastV = hb.per_version[hb.per_version.length - 1], firstV = hb.per_version[0];
  const share = (a, b) => (b ? (100 * a) / b : 0);
  const ha = (v) => `${fmt(v, 0)} ha`;
  const topLand = [...pa.by_type].filter((r) => r.n_land_area > 0).sort((a, b) => b.land_ha - a.land_ha);
  const GROUPS = { Katteseemnetaimed: 'Õistaimed' };
  const goodShare = (v) => share(v.counts['1'] + v.counts['2'], v.rated);

  const builders = {
    /* ---- Ökosüsteemid ---- */
    efindings(host) {
      const li = [];
      li.push(`<li><b>Mida see on:</b> kaitsealade, Natura alade, Natura elupaigatüüpide ja vääriselupaikade registrite koondid (Keskkonnaagentuuri avaandmed). Nimesid ja koordinaate ei laeta ega avaldata. Pindalad kattuvad (vööndid ja püsielupaigad kaitsealade sees), seepärast ei liideta neid tüüpide vahel; ühik (ha) on eeldatud.</li>`);
      li.push(`<li><b>Kaitsealad:</b> ${fmt(pa.designated, 0)} kehtivat kaitsealust ala või objekti ja ${fmt(pa.planned, 0)} kavandatavat; suurima maismaapindalaga tüüp on ${topLand[0].name} (${ha(topLand[0].land_ha)}), mereosa suurim on hoiualadel.</li>`);
      li.push(`<li><b>Natura elupaigad:</b> ${fmt(lastV.records, 0)} elupaigatüübi kirjet ${fmt(lastV.sites, 0)} alal (versioon ${lastV.version}); ${fmt(goodShare(lastV), 0)}% hinnatud kirjetest on „väga hästi“ või „hästi säilinud“. Sama ala ja elupaigatüübi võrdluses ${firstV.version} → ${lastV.version} on ${fmt(share(hb.paired.same, hb.paired.n), 0)}% klassist muutumata (${fmt(hb.paired.improved, 0)} paranes, ${fmt(hb.paired.worsened, 0)} halvenes, n=${fmt(hb.paired.n, 0)}).</li>`);
      li.push(`<li><b>Vääriselupaigad:</b> ${fmt(kh.n, 0)} registrikirjet, kokku ${ha(kh.area_ha)} (kattuvaid osi ei ole kontrollitud); ainult ${fmt(kh.with_contract, 0)} (${fmt(share(kh.with_contract, kh.n), 1)}%) on kehtiva lepinguga. Registreerimine toimus kampaaniatena (vt graafikut), seega registreeritud arvu kasv ei näita vääriselupaikade arvu muutust looduses.</li>`);
      host.innerHTML = `<ul class="findings">${li.join('')}</ul>`;
    },
    areas(host) {
      C.natureBars(host, { rows: topLand.map((r) => ({ name: `${r.name} (${fmt(r.n, 0)})`, value: r.land_ha })), unit: 'ha', title: 'Kaitsealade maismaapindala tüübi järgi', subtitle: 'Kehtivate kaitsealade ja objektide maismaapindala; sulgudes alade arv.', color: C.SLOTS[2],
        note: 'Tüüpide pindalad kattuvad ja neid ei liideta. Pindala puudub osal kirjetest (nt kudemis- ja elupaigad, mõned üksikobjektid). Ühik (ha) on eeldatud.' });
      C.punch(host, `Suurima maismaapindalaga tüüp on ${topLand[0].name} (${ha(topLand[0].land_ha)}), kuid arvult on kõige rohkem ${[...pa.by_type].sort((a, b) => b.n - a.n)[0].name} (${fmt([...pa.by_type].sort((a, b) => b.n - a.n)[0].n, 0)}); pindalasid ei liideta, sest tüübid kattuvad.`);
    },
    habgroups(host) {
      const g = hb.groups_latest;
      C.natureClasses(host, { cats: g.map((x) => ({ label: x.name, counts: x.counts, n: x.rated })), title: `Natura elupaigatüüpide säilimine rühmade kaupa (versioon ${lastV.version})`, subtitle: 'Osakaal hinnatud elupaigakirjetest, %; n = kirjete arv (ala × elupaigatüüp).', height: 330,
        note: 'Hinnang on Natura ala standardandmebaasi ala-taseme hinnang elupaiga säilimisele, mitte riiklik soodsa seisundi hinnang.' });
      const rs = [...g].filter((x) => x.rated >= 30).sort((a, b) => b.counts['3'] / b.rated - a.counts['3'] / a.rated);
      const worst = rs[0], best = rs[rs.length - 1];
      if (!(worst && best && worst !== best)) C.punch(host, `Hinnatud elupaigakirjeid on rühmades liiga vähe, et rühmi usaldusväärselt võrrelda (n=${g.reduce((a, x) => a + x.rated, 0)}).`);
      else C.punch(host, `Kõige suurema „keskmiselt või vähe säilinud“ osakaaluga rühm on ${worst.name.toLowerCase()} (${fmt(share(worst.counts['3'], worst.rated), 0)}% kirjetest, n=${worst.rated}), väikseima osakaaluga ${best.name.toLowerCase()} (${fmt(share(best.counts['3'], best.rated), 0)}%, n=${best.rated}).`);
    },
    habchange(host) {
      C.naturePaired(host, { paired: hb.paired, label: `${hb.paired.from} → ${hb.paired.to}`, title: 'Natura elupaiga säilimisklassi muutus samas alas', subtitle: 'Osakaal kirjetest, mis on hinnatud mõlemas versioonis; n = kirjete arv.', note: 'Hinnang on ekspertide ja andmete täiendamise tulemus; muutus ei pruugi kajastada tegelikku muutust looduses.' });
      C.punch(host, `Sama ala ja elupaigatüübi säilimisklass on ${hb.paired.from}. ja ${hb.paired.to}. versioonis ${fmt(share(hb.paired.same, hb.paired.n), 0)}% kirjetest sama (paranes ${fmt(hb.paired.improved, 0)}, halvenes ${fmt(hb.paired.worsened, 0)}); Natura hinnang ei näita seega mõõdetavat suunda.`);
    },
    keyhab(host) {
      const t = kh.by_type.slice(0, 12);
      C.natureBars(host, { rows: t.map((r) => ({ name: r.name, value: r.area_ha, note: `${fmt(r.n, 0)} vääriselupaika` })), unit: 'ha', title: 'Vääriselupaigad tüübi järgi', subtitle: `Registreeritud vääriselupaikade pindala (12 suurimat tüüpi ${kh.by_type.length}-st).`, color: C.SLOTS[2], fmt: (v) => fmt(v, 0),
        note: 'Vääriselupaigad on metsa tüübiti tuvastatud elupaigad; pindala ha (eeldatud).' });
      C.punch(host, `Kõige suurema pindalaga tüüp on „${t[0].name}“ (${ha(t[0].area_ha)}, ${fmt(share(t[0].area_ha, kh.area_ha), 0)}% koguala ${ha(kh.area_ha)}).`);
    },
    keyhabYear(host) {
      const rows = kh.by_year.map((r) => ({ year: r.year, value: r.n }));
      C.natureYearly(host, { rows, unit: 'tk', label: 'Esmakordselt registreeritud vääriselupaigad', title: 'Vääriselupaikade esmaregistreerimine aasta järgi', subtitle: 'Registreeritud vääriselupaikade arv esmase registreerimise aasta järgi.', note: `Esmase registreerimise kuupäev puudus või ei olnud tuvastatav ${fmt(kh.year_unparsed, 0)} kirjel.` });
      const top = [...kh.by_year].sort((a, b) => b.n - a.n).slice(0, 3).sort((a, b) => a.year - b.year);
      C.punch(host, `Registreerimine toimus kampaaniatena: ${top.map((r) => `${r.year} (${fmt(r.n, 0)})`).join(', ')}; registreeritud arvu kasv peegeldab inventeerimist, mitte vääriselupaikade tegelikku arvu.`);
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
