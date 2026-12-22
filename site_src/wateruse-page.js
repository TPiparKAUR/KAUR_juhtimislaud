/* Renders water use / discharge analyses from data/wateruse.json into [data-wateruse] hosts. */
window.KaurCharts.mount('wateruse', (d) => {
  'use strict';
  const C = window.KaurCharts, { fmt, moved, SLOTS, GREY } = C;
  const M = 1e6, mm = (v) => `${fmt(v / M, 0)} mln m³`, pct = (v, n = 0) => `${fmt(v, n)}%`;
  const S = d.use_by_sector, first = S[0], last = S[S.length - 1];
  const years = S.map((r) => String(r.year));
  const SECT = { olme: 'Olme', toostus: 'Tööstus', jahutus: 'Jahutus', energeetika: 'Energeetika', pollumajandus: 'Põllumajandus', niisutus: 'Niisutus', muu: 'Muu' };
  const COLOR = Object.fromEntries(Object.keys(SECT).map((k, i) => [k, SLOTS[i]])); // same colour in both charts
  const ds = d.discharge.years, dl = ds[ds.length - 1], df = ds[0];
  const cmp = d.discharge.compliance;
  const comp = (key, yr) => cmp.find((r) => r.key === key && r.year === yr);
  /* Mine and quarry water is pumped out to keep the pits dry; it is reported as groundwater abstraction. */
  const DRAIN = ['Kaevandusvesi', 'Karjäärivesi'];
  const byType = (types, y) => d.use_by_type.filter((r) => r.aruandeaasta === y && types.includes(r.veeliik)).reduce((a, r) => a + r.m3, 0);
  const abstracted = (y) => (d.abstraction.groundwater.find((r) => r.year === y) || { m3: 0 }).m3;
  const ag = d.agglomerations, big = ag.by_size.find((r) => r.tyyp_selg.startsWith('Üle'));
  const LOADS = { nyldkogus: 'Üldlämmastik', pkogus: 'Üldfosfor', bht7kogus: 'Orgaaniline aine (BHT7)', helkogus: 'Heljum', khtkogus: 'Keemiline hapnikutarve (KHT)' };
  const AQUIFER = { Q: 'Kvaternaar', D2: 'Kesk-Devon', 'D2-1': 'Kesk-Alam-Devon', 'D2-1-S': 'Kesk-Alam-Devon–Silur', S: 'Silur', 'S-O': 'Silur-Ordoviitsium', O: 'Ordoviitsium', 'O-Cm': 'Ordoviitsium-Kambrium', 'Cm-V': 'Kambrium-Vend', V2gd: 'Vend, Gdovi', V2vr: 'Vend, Voronka' };
  const aquifer = (k) => (AQUIFER[k] ? `${AQUIFER[k]} (${k})` : k);

  const sectors = (host, skip, o) => {
    const series = Object.keys(SECT).filter((k) => !skip.includes(k)).map((k) => ({ key: k, label: SECT[k], color: COLOR[k], values: new Map(S.map((r) => [String(r.year), r[k] || 0])) }));
    // The table's own loss column equals total minus sectors; the difference also covers older results without it.
    series.push({ key: 'loss', label: 'Veekadu', color: GREY, values: new Map(S.map((r) => [String(r.year), Math.max(0, (r.kokku || 0) - (r.sectors_sum || 0))])) });
    C.stackedBars(host, { years, scale: M, unit: 'mln m³', dec: 0, height: 320, series, ...o });
  };

  const builders = {
    wfindings(host) {
      const li = [`<li><b>Mida see on:</b> ettevõtete iga-aastaste veearuannete koondandmed ${first.year}–${last.year}. Nelja aasta põhjal ei saa pikemat muutust hinnata.</li>`];
      li.push(`<li><b>Veekasutus:</b> ${mm(last.kokku)} (${last.year}), sellest ${pct(100 * last.jahutus / last.kokku)} on jahutusvesi.</li>`);
      if (abstracted(last.year) > 0) li.push(`<li><b>Põhjavesi:</b> maa alt võeti ${mm(abstracted(last.year))} vett, sellest ${pct(100 * byType(DRAIN, last.year) / abstracted(last.year))} pumbati välja kaevandustest ja karjääridest.</li>`);
      li.push(`<li><b>Heitvesi:</b> veekogudesse jõudis ${fmt(dl.nyldkogus, 0)} tonni lämmastikku ja ${fmt(dl.pkogus, 0)} tonni fosforit (${dl.year}).</li>`);
      if (big) li.push(`<li><b>Reoveekogumisalad:</b> ${fmt(ag.valid, 0)} ala. Neist ${fmt(big.n, 0)} suuremat (üle 2000 inimekvivalendi) annavad ${pct(100 * big.load_pe / ag.load_pe_total)} reostuskoormusest.</li>`);
      host.innerHTML = `<ul class="findings">${li.join('')}</ul>`;
    },
    wsector(host) {
      sectors(host, [], { title: 'Veekasutus', subtitle: 'Veearuannetes esitatud veekasutus, mln m³ aastas; n = aruannete arv.', coverage: new Map(S.map((r) => [String(r.year), r.reports])),
        note: 'Jahutusvesi võetakse enamasti jõest, järvest või merest. Kaevandustest ja karjääridest välja pumbatud vesi on samuti veekasutuse hulgas.' });
      C.punch(host, `Veekasutus ${moved(first.kokku, last.kokku)} ${mm(first.kokku)}-lt (${first.year}) ${mm(last.kokku)}-ni (${last.year}). Jahutusvee kogus ${moved(first.jahutus, last.jahutus)} samal ajal ${mm(first.jahutus)}-lt ${mm(last.jahutus)}-ni.`);
    },
    wsectorRest(host) {
      sectors(host, ['jahutus'], { title: 'Veekasutus ilma jahutusveeta', subtitle: 'Jahutusvesi on välja jäetud, et teised kasutusalad oleksid näha; mln m³ aastas.', note: `Värvid on samad mis eelmisel graafikul. Kogusummas on ka kaevandus- ja karjäärivesi (${mm(byType(DRAIN, last.year))}, ${last.year}).` });
      C.punch(host, `Ilma jahutusveeta kasutati ${last.year}. aastal ${mm(last.kokku - last.jahutus)} vett (${first.year}: ${mm(first.kokku - first.jahutus)}). Olmevett kulus ${mm(last.olme)} (${first.year}: ${mm(first.olme)}).`);
    },
    wtype(host) {
      const ys = d.abstraction.groundwater.map((r) => r.year), rest = (y) => abstracted(y) - byType([...DRAIN, 'Põhjavesi'], y);
      const series = [['Kaevandusvesi', 'Kaevandusvesi', GREY], ['Karjäärivesi', 'Karjäärivesi', SLOTS[3]], ['Põhjavesi', 'Muu põhjavesi (nt joogi- ja tootmisvesi)', SLOTS[0]]].map(([t, label, color]) => ({ key: t, label, color, values: new Map(ys.map((y) => [String(y), byType([t], y)])) }));
      series.push({ key: 'rest', label: 'Veeliik täpsustamata', color: SLOTS[4], values: new Map(ys.map((y) => [String(y), Math.max(0, rest(y))])) });
      C.stackedBars(host, { years: ys.map(String), scale: M, unit: 'mln m³', dec: 0, height: 300, series, title: 'Maa alt võetud vesi', subtitle: 'Põhjaveevõtt veeliigi järgi, mln m³ aastas.',
        note: 'Kaevandus- ja karjäärivesi pumbatakse välja, et kaevandus või karjäär püsiks kuiv. „Täpsustamata“ on põhjaveevõtu ja nimetatud veeliikide vahe; osa sellest võib olla veevärgivees (kinnitamata).' });
      const y = ys[ys.length - 1], p = ys[ys.length - 2];
      if (abstracted(y) > 0) C.punch(host, `Maa alt võetud veest ${pct(100 * byType(DRAIN, y) / abstracted(y))} pumbati ${y}. aastal välja kaevandustest ja karjääridest.${p ? ` Muud põhjavett võeti ${mm(byType(['Põhjavesi'], y))} (${p}: ${mm(byType(['Põhjavesi'], p))}).` : ''}`);
    },
    wloads(host) {
      C.selectable(host, Object.entries(LOADS).map(([value, text]) => ({ value, text })), 'nyldkogus', 'Aine:', (holder, col) => {
        const name = LOADS[col];
        C.stackedBars(holder, { years: ds.map((r) => String(r.year)), scale: 1, unit: 't', dec: 0, height: 260, series: [{ key: col, label: name, color: SLOTS[1], values: new Map(ds.map((r) => [String(r.year), r[col]])) }], title: `Heitveega veekogudesse: ${name}`, subtitle: 'Tonni aastas.',
          note: `${pct(100 * dl.calculated_share)} väljalaskmetest on kogus arvutatud, mitte mõõdetud (${dl.year}). Seepärast võib aastate vahe tulla ka arvutamise viisist.` });
        C.punch(holder, `${name}: heitveega jõudis veekogudesse ${fmt(dl[col], 0)} tonni (${dl.year}); ${df.year}. aastal ${fmt(df[col], 0)} tonni.`);
      });
    },
    wcompliance(host) {
      const share = (r) => 100 * r.over_limit / r.with_limit;
      const rows = ['helj', 'kht', 'bht7', 'p', 'n'].map((k) => ({ r: comp(k, dl.year), l: comp(k, df.year) })).filter((x) => x.r && x.r.with_limit).map((x) => ({ name: x.r.pollutant, value: share(x.r), before: x.l ? share(x.l) : null, note: `${x.r.over_limit} väljalaset ${x.r.with_limit}-st${x.l ? `; ${x.l.year}. aastal ${pct(share(x.l), 1)}` : ''}` })).sort((a, b) => b.value - a.value);
      if (!rows.length) return;
      C.natureBars(host, { rows, unit: '%', fmt: (v) => fmt(v, 1), title: `Heitvee väljalaskmed, kus piirmäär ületati (${dl.year})`, subtitle: '% väljalaskmetest, millel on aine piirmäär; vähemalt üks kvartal üle piiri.', color: SLOTS[1],
        note: 'Ületamine ei tähenda tingimata rikkumist: piirmäär võib kehtida aasta keskmisele ja erandid ei ole andmetes näha. Suur osa väärtustest on arvutatud, mitte mõõdetud.' });
      const t = rows[0];
      C.punch(host, `${t.name} ületas piirmäära kõige sagedamini: ${pct(t.value)} väljalaskmetest (${dl.year})${t.before === null ? '' : `, ${df.year}. aastal ${pct(t.before)}`}.`);
    },
    wreserves(host) {
      const r = d.reserves, top = r.by_aquifer[0];
      C.natureBars(host, { rows: r.by_aquifer.map((x) => ({ name: aquifer(x.geol_indeks), value: x.t1_olme / 1e3, note: `${fmt(x.deposits, 0)} varukirjet` })), unit: 'tuhat m³ ööpäevas', fmt: (v) => fmt(v, 1), title: 'Kinnitatud põhjaveevaru veekihi järgi', subtitle: 'Olmevee varu (kategooria T1), tuhat m³ ööpäevas (ühik eeldatud).', color: SLOTS[0],
        note: 'Kinnitatud varu on veekogus, mille riik on hinnanud võtmiseks sobivaks. Näidatud on ainult kehtivad varud; veekihi tähis on sulgudes.' });
      C.punch(host, `Suurim kinnitatud olmevee varu on veekihis ${aquifer(top.geol_indeks)}: ${fmt(top.t1_olme / 1e3, 0)} tuhat m³ ööpäevas ehk ${pct(100 * top.t1_olme / r.t1_olme_total)} kogu varust.`);
    },
    wbalance(host) {
      const b = d.gw_balance; if (!b) return;
      const l = b.latest, STATE = { 1: 'kogus hea', 2: 'kogus ohustatud', 3: 'kogus halb' };
      const name = (r) => `Kogum ${(r.kood || '').split('§')[0]}${STATE[r.quantity_status] ? ` (${STATE[r.quantity_status]})` : ''}`;
      C.natureBars(host, { rows: l.bodies.slice(0, 20).map((r) => ({ name: name(r), value: 100 * r.ratio, note: `võetud ${fmt(r.abstraction_m3_d, 0)} ja varu ${fmt(r.reserve_t1_olme, 0)} m³ ööpäevas` })), unit: '%', fmt: (v) => fmt(v, 0), title: `Kui suur osa põhjaveevarust on kasutusel (${l.year})`, subtitle: '% kinnitatud olmevee varust; põhjaveekogumid registri numbri järgi, sulgudes ametlik hinnang veekogusele.', color: SLOTS[0],
        note: 'Üle 100% ei tähenda, et vett võetakse liiga palju: varu on kinnitatud ainult osale kogumist, võtt on arvestatud kogu kogumi kohta. Kaevandus- ja karjäärivesi on peaaegu täielikult välja jäänud, sest seda ei saa kogumiga siduda. Varu ühik (m³ ööpäevas) on eeldatud.' });
      C.punch(host, `${l.bodies_with_both} põhjaveekogumis kokku kasutati ${pct(100 * l.abstraction_in_both_m3_d / l.reserve_in_both)} kinnitatud olmevee varust (${l.year}). Varust rohkem võeti ${fmt(l.ratio_gt1, 0)} kogumis.`);
    },
    wmethods(host) {
      host.innerHTML = `<div class="methods"><b>Andmed ja meetod</b> <span class="review-flag">valdkonnaekspert ülevaatamata</span>
        <p><b>Allikas:</b> Keskkonnaagentuuri avaandmed: veearuanded, põhjaveevarude, veehaarete ja reoveekogumisalade registrid. Aruanded esitavad ettevõtted ise; siin on ainult koondarvud. Analüüsitud ${d.meta.generated_utc.slice(0, 10).split('-').reverse().join('.')}.</p>
        <p><b>Arvutus:</b> veekasutus kokku võrdub kasutusalade ja veekao summaga. Põhja- ja pinnaveevõtt kokku võrdub veekasutusega (vahe alla 0,1%). Põhjaveevõtt on kogumiga seotud veehaarde ja selle puuraukude kaudu.</p>
        <p><b>Piirangud:</b> andmeid on ainult nelja aasta kohta ja muutus võib tulla ka aruandlusest. Ühikud (m³, tonn, mg/l) on võetud tabeli kirjeldusest. Suur osa heitvee kogustest on arvutatud.</p></div>`;
    },
  };
  return builders;
});
