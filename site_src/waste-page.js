/* Renders the waste analysis from data/waste.json into [data-waste] hosts. */
window.KaurCharts.mount('waste', (d) => {
  'use strict';
  const C = window.KaurCharts, { fmt, moved } = C;
  const years = d.meta.years, last = d.meta.latest_year, first = years[0];
  const flow = (f, y) => d.flows.find((r) => r.maht_liik === f && r.aasta === y);
  const mt = (t) => `${fmt(t / 1e6, 1)} Mt`;
  const amt = (t) => (t >= 1e6 ? mt(t) : `${fmt(t / 1e3, 0)} kt`);
  const pct = (v) => `${fmt(v, 0)}%`;
  const BIG = ['01', '10']; // mining and thermal processes: they hide everything else
  const chapter = (y, keep) => d.generation_by_chapter.filter((r) => r.aasta === y && keep(r.pohigrupp));
  const sum = (rows) => rows.reduce((a, r) => a + r.tonnes, 0);
  const isBig = (k) => BIG.includes(k), isRest = (k) => !BIG.includes(k);
  const folds = (r) => Math.max(r.ratio, 1 / r.ratio); // how many times two stocks differ

  const LINES = [['Jäätmeteke', 'Tekkis', 0], ['Taaskasutamine', 'Taaskasutati', 2], ['Ladestatud prügilasse', 'Ladestati prügilasse', 1], ['Saadud kodumajapidamistelt', 'Saadi kodumajapidamistelt', 6]];
  function stream(host, key, name, note) {
    const st = d.streams && d.streams[key];
    if (!st) { host.innerHTML = '<p class="viz-note">Selle jäätmerühma andmeid ei ole.</p>'; return; }
    host.innerHTML = '';
    const hostA = document.createElement('div'), hostB = document.createElement('div');
    host.append(hostA, hostB);
    const rows = (f) => st.flows[f] || [];
    const [unit, scale, dec] = C.wasteUnit(Math.max(0, ...LINES.flatMap(([f]) => rows(f).map((r) => r.tonnes))));
    C.lines(hostA, { title: `${name}: teke ja käitlus`, subtitle: `${unit} aastas.`, unit, dec, axisDec: dec, nName: '–', note,
      series: LINES.map(([f, label, i]) => ({ label, color: C.SLOTS[i], data: rows(f).map((r) => ({ year: r.aasta, value: r.tonnes / scale })) })) });
    const val = (f, y) => (rows(f).find((r) => r.aasta === y) || { tonnes: null }).tonnes;
    const g = val('Jäätmeteke', last), r = val('Taaskasutamine', last), l = val('Ladestatud prügilasse', last), l0 = val('Ladestatud prügilasse', first), g0 = val('Jäätmeteke', first);
    if (g == null) C.punch(hostA, `${name}: ${last}. aasta andmeid ei ole.`);
    else {
      const treated = [r != null ? `taaskasutati ${amt(r)}` : '', l != null ? `prügilasse ladestati ${amt(l)}${l0 > 10000 ? ` (${first}: ${amt(l0)})` : ''}` : ''].filter(Boolean).join(' ja ');
      // First against last year can hide a fall and a rise in between, so name the lowest year too.
      const low = rows('Jäätmeteke').filter((x) => x.tonnes > 0).sort((a, b) => a.tonnes - b.tonnes)[0];
      const dip = low && low.aasta !== first && low.aasta !== last && g > 1.2 * low.tonnes ? `, madalaim ${low.aasta}: ${amt(low.tonnes)}` : '';
      C.punch(hostA, `${name}: ${last}. aastal tekkis ${amt(g)}${g0 > 0 ? ` (${first}: ${amt(g0)}${dip})` : ''}${treated ? `, ${treated}` : ''}.`);
    }
    const top = st.top_generation.slice(0, 8);
    if (!top.length) return;
    C.natureBars(hostB, { rows: top.map((t) => ({ name: t.jaatmeliik_nimi, value: t.tonnes / 1e3 })), unit: 'kt', fmt: (v) => fmt(v, v < 10 ? 1 : 0), title: `${name}: suurimad jäätmeliigid ${last}`, subtitle: 'Jäätmeteke, kt.', color: C.SLOTS[0] });
    C.punch(hostB, `Suurim osa on ${top[0].jaatmeliik_nimi.split(' (sealhulgas')[0].toLowerCase()}: ${amt(top[0].tonnes)}${g ? ` ehk ${pct(100 * top[0].tonnes / g)}` : ''}.`);
  }

  const builders = {
    findings(host) {
      const li = [`<li><b>Mida see on:</b> riigi jäätmearuandluse koondandmed ${first}–${last}. Arvud on tonnides (1 kt = 1000 t, 1 Mt = 1 miljon t).</li>`];
      const g = flow('Jäätmeteke', last);
      if (g) li.push(`<li><b>Jäätmeteke:</b> ${mt(g.tonnes)} (${last}). Sellest ${pct(100 * sum(chapter(last, isBig)) / g.tonnes)} tuleb kaevandamisest ja põletamisest (sh põlevkivituhk).</li>`);
      const out = ['Taaskasutamine', 'Ladestatud prügilasse'].map((f) => flow(f, last));
      if (out[0] && out[1]) li.push(`<li><b>Käitlus:</b> taaskasutati ${mt(out[0].tonnes)} ja prügilasse ladestati ${mt(out[1].tonnes)} (${last}).</li>`);
      const h = d.hazardous_generation.find((r) => r.aasta === last);
      if (h && h.share != null) li.push(`<li><b>Ohtlikud jäätmed:</b> ${fmt(100 * h.share, 1)}% jäätmetekkest (${last}).</li>`);
      host.innerHTML = `<ul class="findings">${li.join('')}</ul>`;
    },
    generation(host) {
      C.wasteChapters(host, d, { title: 'Jäätmeteke', subtitle: 'Jäätmed jäätmenimistu peatüki järgi', note: 'Põletamise jäätmed on siin peatükk 10: põlevkivi ja muu kütuse tuhk, räbu jms, mitte jäätmete põletamine. Peatükkide nimed on lühendatud. Kogused on netosummad: aruannete negatiivsed read on maha arvatud.' });
      const all = (y) => sum(chapter(y, () => true)), big = (y) => pct(100 * sum(chapter(y, isBig)) / all(y));
      if (all(last) > 0 && all(first) > 0) C.punch(host, `${last}. aastal tekkis ${mt(all(last))} jäätmeid. Kaevandamise ja põletamise jäätmete osa ${moved(sum(chapter(first, isBig)) / all(first), sum(chapter(last, isBig)) / all(last))} ${big(first)}-lt (${first}) ${big(last)}-ni.`);
    },
    generationRest(host) {
      C.wasteChapters(host, d, { exclude: BIG, title: 'Jäätmeteke ilma kaevandamise ja põletamiseta', subtitle: 'Peatükid 01 ja 10 on välja jäetud, et teised oleksid näha', note: 'Värvid on samad mis eelmisel graafikul.' });
      const rows = chapter(last, isRest).sort((a, b) => b.tonnes - a.tonnes), all = sum(rows), all0 = sum(chapter(first, isRest));
      if (!(all > 0)) return;
      const t = rows[0], t0 = d.generation_by_chapter.find((r) => r.aasta === first && r.pohigrupp === t.pohigrupp);
      C.punch(host, `Ilma kaevandamise ja põletamiseta tekkis ${last}. aastal ${mt(all)} jäätmeid (${first}: ${mt(all0)}). Suurim rühm on ${(d.meta.chapter_labels_short[t.pohigrupp] || `peatükk ${t.pohigrupp}`).toLowerCase()}: ${mt(t.tonnes)}${t0 ? ` (${first}: ${mt(t0.tonnes)})` : ''}.`);
    },
    hazardous(host) {
      C.wasteHazardous(host, d);
      const hs = d.hazardous_generation.filter((r) => r.share != null).sort((a, b) => a.aasta - b.aasta), h = hs.find((r) => r.aasta === last);
      if (!h) return;
      const drop = hs.slice(1).map((r, i) => ({ y: r.aasta, a: hs[i].share, b: r.share })).sort((p, q) => (p.b - p.a) - (q.b - q.a))[0];
      const big = drop && drop.a - drop.b > 0.15, cause = big && drop.y === 2020 ? ', sest põlevkivituhka ei loeta enam ohtlikuks jäätmeks' : '';
      const why = big ? ` ${drop.y}. aastal langes see ühe aastaga ${pct(100 * drop.a)}-lt ${pct(100 * drop.b)}-ni${cause}.` : '';
      C.punch(host, `Ohtlikud jäätmed olid ${last}. aastal ${fmt(100 * h.share, 1)}% jäätmetekkest.${why}`);
    },
    top(host) {
      C.wasteTopTypes(host, d);
      const t = d.top_generation, all = flow('Jäätmeteke', last), n = Math.min(3, t.length);
      if (n && all) C.punch(host, `${['', 'Üks', 'Kaks', 'Kolm'][n]} suurimat jäätmeliiki andsid ${last}. aastal ${pct(100 * sum(t.slice(0, n)) / all.tonnes)} kõigist jäätmetest. Esimesel kohal on ${t[0].jaatmeliik_nimi.toLowerCase()}.`);
    },
    treatment(host) {
      const t = C.wasteTreatment(host, d), L = 'Ladestatud prügilasse', R = 'Taaskasutamine';
      if (t && Number.isFinite(t.share(R, first)) && Number.isFinite(t.share(R, last))) C.punch(host, `Prügilasse ladestatud jäätmete osa ${moved(t.share(L, first), t.share(L, last))} ${pct(t.share(L, first))}-lt (${first}) ${pct(t.share(L, last))}-ni (${last}). Taaskasutatud osa ${moved(t.share(R, first), t.share(R, last))} ${pct(t.share(R, first))}-lt ${pct(t.share(R, last))}-ni.`);
    },
    operations(host) {
      const o = C.wasteOperations(host, d);
      if (!o) return;
      const [a, b] = [...o.parts].sort((x, y) => y[1] - x[1]), low = (s) => s.split(' (')[0].toLowerCase();
      C.punch(host, `Kõige rohkem taaskasutati jäätmeid ${o.year}. aastal nii: ${low(a[0])} ${pct(a[1])} ja ${low(b[0])} ${pct(b[1])}. Energiaks läks ${pct(o.parts.find((p) => p[0] === 'Energiaks')[1])}.`);
    },
    smunicipal(host) { stream(host, 'municipal', 'Olmejäätmed', 'Jäätmenimistu peatükk 20. Pakendijäätmed on eraldi graafikul. Taaskasutamine hõlmab ka sortimist ja energiaks põletamist.'); },
    spackaging(host) { stream(host, 'packaging', 'Pakendijäätmed', 'Jäätmenimistu jaotis 15 01. Esimestel aastatel võis aruandlus olla puudulik (kinnitamata), seega ei pruugi kogu kasv olla tegelik.'); },
    sbio(host) { stream(host, 'bio', 'Biojäätmete märkega jäätmed', 'Märke täpne tähendus on kinnitamata: siia kuuluvad ka sõnnik ja segaolmejäätmed. Osa neist on ka olmejäätmete graafikul, seega neid rühmi ei saa liita.'); },
    trade(host) {
      const total = { export_partners: ['Eksport', 'Eksporditi', 'kuhu'], import_partners: ['Import', 'Imporditi', 'kust'] };
      C.wasteTrade(host, d, (key, by, keys) => {
        const [f, verb] = total[key], all = flow(f, last), since = last - 4;
        const top = keys.map((k) => [k, [...by.get(k)].filter(([y]) => y >= since).reduce((a, [, v]) => a + v, 0)]).sort((a, b) => b[1] - a[1])[0];
        return `${verb} ${last}. aastal ${all ? amt(all.tonnes) : '–'} jäätmeid.${top && top[1] > 0 ? ` Viimasel viiel aastal oli suurim partner ${top[0]} (kokku ${amt(top[1])}).` : ''}`;
      });
    },
    stocks(host) {
      C.wasteStocks(host, d);
      const r = d.stock_continuity.filter((x) => x.ratio > 0);
      if (!r.length) return;
      const ok = r.filter((x) => folds(x) <= 1.05).length, worst = [...r].sort((a, b) => folds(b) - folds(a))[0];
      C.punch(host, `Aasta lõpu laoseis klappis järgmise aasta algusega ${ok} korral ${r.length}-st (vahe kuni 5%). Suurim vahe oli ${worst.aasta}. aasta lõpus: ${fmt(folds(worst), 1)} korda.`);
    },
    methods(host) {
      host.innerHTML = `<div class="methods"><b>Andmed ja meetod</b> <span class="review-flag">valdkonnaekspert ülevaatamata</span>
        <p><b>Allikas:</b> Keskkonnaagentuuri avaandmed (tabel f_jaatmeliikumine_fix_riik), mis põhinevad ettevõtete jäätmearuannetel. Siin on ainult riigi koondarvud. Analüüsitud ${d.meta.generated_utc.slice(0, 10).split('-').reverse().join('.')}.</p>
        <p><b>Bilanss klapib:</b> aasta alguse laoseis + teke + import on võrdne taaskasutatud, kõrvaldatud, ladestatud, eksporditud ja määratlemata käitlusega jäätmete ning aasta lõpu laoseisu summaga. Suurim vahe ühel aastal on ${fmt(C.wasteBalanceError(d), 0)} tonni. Seepärast saab käitlusviise omavahel võrrelda ja liita.</p>
        <p><b>Piirangud:</b> andmetabelis ühikut ei ole. Tonn on kontrollitud Keskkonnaagentuuri <a href="https://keskkonnaportaal.ee/et/keskkonnaulevaade/keskkonnaulevaade-jaatmed-ja-ringmajandus">keskkonnaülevaate</a> järgi: 2024. aasta jäätmeteke on mõlemas 14,59 mln t. Taaskasutuse viiside rühmitus on meie oma (kinnitamata). Aruandjate ring ja jäätmete märkimine on ajas muutunud, viimase aasta andmed võivad täieneda. Negatiivsed read (parandused või ümberliigitamine, põhjus kinnitamata) on summades sees.</p></div>`;
    },
  };
  return builders;
});
