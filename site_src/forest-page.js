/* Renders the forest-inventory (SMI) analysis from data/forest.json into [data-forest] hosts. */
window.KaurCharts.mount('forest', (d) => {
  'use strict';
  const C = window.KaurCharts, { fmt } = C;
  const COL = C.FOREST_COLORS;
  const N = d.national, L = d.meta.latest_year;
  const last = (s) => s[s.length - 1];
  const decadeAgo = (s) => s.find((r) => r.year === L - 10) ?? s[0];
  const pe = (e) => (e == null ? 'viga teadmata' : `±${fmt(100 * e, 1)}%`);
  const mln = (v) => fmt(v / 1000, 0);
  const inMln = (s) => s.map((r) => ({ ...r, value: r.value / 1000 }));

  /* Change between two estimates; ``sure`` when it is larger than their combined sampling error. */
  const change = (a, b) => {
    const half = a.err == null || b.err == null ? null : Math.hypot(a.value * a.err, b.value * b.err);
    const v = b.value - a.value;
    return { a, b, v, pct: 100 * (b.value / a.value - 1), sure: half != null && Math.abs(v) > half };
  };
  const decade = (s) => change(decadeAgo(s), last(s));
  const byChange = (obj) => Object.entries(obj).map(([name, s]) => ({ name, ...decade(s) })).filter((c) => c.sure).sort((p, q) => p.v - q.v);

  const PAIR = [COL[2], COL[0]];
  const pairs = (obj) => Object.entries(obj).map(([label, s]) => ({
    label, points: [decadeAgo(s), last(s)].map((r, i) => ({ name: String(r.year), color: PAIR[i], value: r.value, err: r.err })),
  }));
  /* True (and an explanatory note) when a breakdown has no data, instead of a broken chart. */
  const none = (host, obj, what) => {
    const ok = obj && (Array.isArray(obj) ? obj.length : Object.keys(obj).length);
    if (!ok) host.innerHTML = `<p class="viz-note">${what}: andmed puuduvad.</p>`;
    return !ok;
  };
  const STANDS = { Mänd: 'männikutes', Kuusk: 'kuusikutes', Kask: 'kaasikutes', Haab: 'haavikutes', 'Hall lepp': 'hall-lepikutes', Sanglepp: 'sanglepikutes' };
  /* "41…60 a" -> "41–60-aastast", "…20 a" -> "kuni 20-aastast", "121… a" -> "üle 120-aastast". */
  const aged = (k) => { const [a, b] = k.replace(' a', '').split('…'); return b == null ? k : !a ? `kuni ${b}-aastast` : !b ? `üle ${a - 1}-aastast` : `${a}–${b}-aastast`; };

  const builders = {
    findings(host) {
      const A = last(N.area), S = last(N.stock), a = decade(N.area), li = [];
      li.push(`<li><b>Palju metsa on:</b> metsamaad on ${fmt(A.value, 0)} tuhat ha (${pe(A.err)}) ja kasvavaid puid ${mln(S.value)} mln m³ (${pe(S.err)}), ${L}. aasta hinnang.${a.sure ? ` Metsamaa pindala ${a.v > 0 ? 'kasvas' : 'vähenes'} kümne aastaga ${fmt(Math.abs(a.pct), 1)}%.` : ''}</li>`);
      const own = d.owners && d.owners.Riigimetsamaa, all = own && Object.values(d.owners);
      if (own) { const share = (pick) => (100 * pick(own).value) / all.reduce((t, s) => t + pick(s).value, 0); li.push(`<li><b>Kellele mets kuulub:</b> riigile ${fmt(share(last), 0)}% metsamaast (${decadeAgo(own).year}. aastal ${fmt(share(decadeAgo), 0)}%), ülejäänu teistele omanikele.</li>`); }
      li.push('<li><b>Kuidas arve lugeda:</b> need on proovitükkide põhjal arvutatud hinnangud, mitte täisloendus. Muutust nimetame siin ainult siis, kui see on suurem kui hinnangute viga.</li>');
      host.innerHTML = `<ul class="findings">${li.join('')}</ul>`;
    },
    stock(host) {
      const s = N.stock, now = last(s), peak = s.reduce((a, r) => (r.value > a.value ? r : a), s[0]), c = change(peak, now);
      C.errLines(host, { title: 'Kasvavate puude tagavara', subtitle: 'Kogu metsamaa puude maht, mln m³.', unit: 'mln m³', dec: 0, series: [{ label: 'Tagavara', color: COL[0], data: inMln(s) }], note: 'Telg ei alga nullist. Iga hinnang hõlmab tõenäoliselt viit aastat (kinnitamata), seega on naaberaastad osaliselt samad andmed. Keskkonnaagentuur arvutas tagavara 2025. aastal uue meetodiga ümber: selle järgi oli see 2017. aastal 497, 2024. aastal 465 ja 2025. aastal 466 mln m³ (SMI 2025). Siin on veel vana arvutus.' });
      C.punch(host, c.sure
        ? `Metsa tagavara oli suurim ${peak.year}. aastal (${mln(peak.value)} mln m³) ja oli ${now.year}. aastaks vähenenud ${fmt(-c.pct, 0)}%, ${mln(now.value)} mln m³-ni.`
        : `Metsa tagavara on ${mln(now.value)} mln m³ (${pe(now.err)}).`);
    },
    balance(host) {
      if (none(host, N.felling_to_increment_5y, 'Juurdekasv ja raie')) return;
      const felled = new Map(N.felling_5y.map((r) => [r.year, r.value])), r = last(N.felling_to_increment_5y);
      const years = N.increment.filter((x) => x.year > L - 10 && felled.has(x.year)), left = years.reduce((t, x) => t + x.value - felled.get(x.year), 0);
      const s = decade(N.stock), shrinks = s.sure && s.v < 0 && left > 0;
      C.errLines(host, { title: 'Juurdekasv ja raie', subtitle: 'Proovitükkide põhjal hinnatud maht, mln m³ aastas; raie on viie aasta keskmine.', unit: 'mln m³/a', dec: 1, zero: true, series: [{ label: 'Juurdekasv (suremust maha arvamata)', color: COL[2], data: inMln(N.increment) }, { label: 'Raie', color: COL[1], data: inMln(N.felling_5y) }],
        note: `Juurdekasvust ei ole maha arvatud puid, mis ise surevad. Keskkonnaagentuuri järgi raiuti majandatavates metsades viimasel kümnendil elusaid puid rohkem, kui neid pärast suremuse mahaarvamist juurde kasvas (SMI 2025). Raie erineb raiedokumentide statistikast.` });
      C.punch(host, shrinks
        ? 'Raie on juurdekasvust väiksem, kuid metsa tagavara siiski vähenes: juurdekasvu arvus on ka puud, mis ise surevad.'
        : `Raiuti ${fmt(100 * r.value, 0)}% juurdekasvust (${L}, ${pe(r.err)}).`);
    },
    species(host) {
      if (none(host, d.species, 'Tagavara puuliigi järgi')) return;
      C.errBars(host, { title: 'Tagavara puuliigi järgi', subtitle: 'Puistud on rühmitatud enamuspuuliigi järgi; mln m³.', unit: 'mln m³', dec: 0, cats: pairs(Object.fromEntries(Object.entries(d.species).map(([k, s]) => [k, inMln(s)]))), note: 'Näiteks „Mänd“ on kõik puud puistutes, kus kasvab kõige rohkem mändi.' });
      const [fall, next] = byChange(d.species).filter((c) => c.v < 0 && STANDS[c.name]);
      const total = Object.values(d.species).reduce((t, s) => t + last(s).value, 0), top = Object.entries(d.species).map(([name, s]) => ({ name, v: last(s).value })).sort((p, q) => q.v - p.v)[0];
      const part = (c) => `${STANDS[c.name]} ${mln(-c.v)} mln m³ (${fmt(-c.pct, 0)}%)`;
      C.punch(host, fall ? `Kümne aastaga vähenes tagavara kõige rohkem: ${part(fall)}${next ? ` ja ${part(next)}` : ''}.` : `Kõige suurem on enamuspuuliigi ${top.name.toLowerCase()} tagavara: ${fmt((100 * top.v) / total, 0)}% kogu mahust.`);
    },
    age(host) {
      if (none(host, d.age, 'Vanuseline jaotus')) return;
      C.errBars(host, { title: 'Kui vana on mets', subtitle: 'Puudega kaetud metsamaa pindala puistu vanuse järgi (aastates), tuhat ha.', unit: 'tuhat ha', dec: 0, rotate: true, height: 320, cats: pairs(d.age).map((c) => ({ ...c, label: aged(c.label).replace('-aastast', '') })), note: 'Raiesmikke ja teisi ajutiselt puudeta alasid siin ei ole.' });
      const c = byChange(d.age), fall = c[0], rise = last(c), top = Object.entries(d.age).map(([k, s]) => ({ k, v: last(s).value })).sort((p, q) => q.v - p.v)[0];
      C.punch(host, fall && fall.v < 0 && rise.v > 0
        ? `Kümne aastaga jäi ${aged(fall.name)} metsa ${fmt(-fall.pct, 0)}% vähemaks, ${aged(rise.name)} metsa tuli ${fmt(rise.pct, 0)}% juurde.`
        : `Kõige rohkem on ${aged(top.k)} metsa: ${fmt(top.v, 0)} tuhat ha.`);
    },
    management(host) {
      const keys = (d.management_parts || []).filter((k) => d.management[k]);
      if (none(host, keys, 'Majandatav ja kaitstav mets')) return;
      C.errBars(host, { title: 'Majandatav ja kaitstav mets', subtitle: 'Metsamaa pindala majandamise piirangute järgi, tuhat ha.', unit: 'tuhat ha', dec: 0, height: 260, cats: pairs(Object.fromEntries(keys.map((k) => [k, d.management[k]]))), note: 'Rühmad on metsainventuuri omad ega ole sama mis õiguslik kaitse. Osa kasvust võib tulla sellest, et varem osalise piiranguga mets viidi range kaitse alla (kinnitamata).' });
      const strict = d.management['Rangelt kaitstav mets'], all = d.management['Kokku mets'];
      const share = (pick) => fmt((100 * pick(strict).value) / pick(all).value, 0);
      C.punch(host, strict && all ? `Rangelt kaitstavat metsa on ${share(last)}% metsamaast; ${decadeAgo(strict).year}. aastal oli seda ${share(decadeAgo)}%.` : 'Metsamaa jaguneb majandatavaks ja kaitstavaks metsaks.');
    },
    deadwood(host) {
      if (none(host, N.deadwood_per_ha, 'Surnud puit')) return;
      const s = N.deadwood_per_ha, now = last(s), all = change(s[0], now), ten = decade(s);
      C.errLines(host, { title: 'Surnud puit metsas', subtitle: 'Püstised kuivanud puud ja lamapuit kokku, m³ hektari kohta.', unit: 'm³/ha', dec: 1, zero: true, height: 260, series: [{ label: 'Surnud puit', color: COL[5], data: s }], note: 'Surnud puidus elab palju metsaliike, seepärast on see metsa elurikkuse üks näitaja.' });
      C.punch(host, `Surnud puitu on ${fmt(now.value, 0)} m³ hektaril${all.sure ? ` ehk ${fmt(Math.abs(all.pct), 0)}% ${all.v > 0 ? 'rohkem' : 'vähem'} kui ${s[0].year}. aastal` : ''}${ten.sure ? `; viimase kümne aastaga see ${ten.v > 0 ? 'kasvas' : 'vähenes'} ${fmt(Math.abs(ten.pct), 0)}%` : ', kuid viimase kümne aastaga kindlat muutust ei olnud'}.`);
    },
    methods(host) {
      host.innerHTML = `<div class="methods"><b>Andmed ja meetod</b> <span class="review-flag">valdkonnaeksperdi ülevaatuseta</span>
        <p><b>Andmed:</b> Keskkonnaagentuuri avaandmed, riikliku statistilise metsainventuuri (SMI) tulemused ${d.meta.years[0]}–${L} (tabel f_smi_tulemused).</p>
        <p><b>Hinnangu viga:</b> tabelis on iga hinnangu juures suhteline viga. Käsitleme seda 95% vahemikuna, nagu aastaraamatus „Mets 2021“. Kahe hinnangu muutust peame kindlaks, kui see on suurem kui nende ühine viga.</p>
        <p><b>Ühikud:</b> tabelis ühikuid ei ole. Hektarid ja kuupmeetrid on tuletatud arvude suurusest (kinnitamata).</p>
        <p><b>Juurdekasv ja suremus:</b> meie andmetabelis suremust ei ole. Suremus (ligikaudu 4 mln m³ aastas) seletab umbes poole juurdekasvu, raie ja tagavara vahest; ülejäänu võib tulla vanast arvutusviisist (kinnitamata). Selgitus ja uue meetodi arvud pärinevad Keskkonnaagentuuri <a href="https://keskkonnaportaal.ee/sites/default/files/Teemad/Mets/SMI%20tulemused%202025/SMI%202025%20ettekanne.pdf">SMI 2025 ettekandest</a>.</p>
        <p><b>Kontroll:</b> puuliikide, omanike, majandamisrühmade ja vanuseklasside summad klapivad kogusummaga.</p>
        <p><b>Piirangud:</b> mitme aasta andmed kattuvad, seega ei näita graafik ühe aasta muutust. Mida väiksem rühm, seda ebatäpsem hinnang. Andmed on koondatud ${d.meta.generated_utc.slice(0, 10)}.</p></div>`;
    },
  };
  return builders;
});
