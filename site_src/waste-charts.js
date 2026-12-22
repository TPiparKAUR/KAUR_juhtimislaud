/* Waste-statistics charts (extends window.KaurCharts). Data: data/waste.json. Needs airenergy-charts.js. */
(() => {
  'use strict';
  const C = window.KaurCharts;
  const { fmt } = C;
  const { el, frame, responsive, hover } = C.kit;
  const { stackedBars, seriesOf, SLOTS, GREY } = C;

  const unitFor = (max) => (max >= 2e6 ? ['Mt', 1e6, 1] : max >= 2e3 ? ['kt', 1e3, 0] : ['t', 1, 0]);

  /* Stacked bars by catalogue chapter; a chapter keeps its colour when others are left out. */
  const TOP_CHAPTERS = 7;
  function chapters(host, d, o) {
    const by = seriesOf(d.generation_by_chapter.map((r) => ({ ...r, aruanne_aasta: r.aasta })), 'pohigrupp', 'tonnes');
    const tot = (k) => [...by.get(k).values()].reduce((a, b) => a + b, 0);
    const keys = [...by.keys()].filter((k) => tot(k) > 0).sort((a, b) => tot(b) - tot(a));
    const color = new Map(keys.slice(0, TOP_CHAPTERS).map((k, i) => [k, SLOTS[i]]));
    const shown = keys.filter((k) => !(o.exclude || []).includes(k));
    const rest = shown.filter((k) => !color.has(k));
    const series = shown.filter((k) => color.has(k)).map((k) => ({ key: k, label: `${k} ${d.meta.chapter_labels_short[k] || ''}`.trim(), color: color.get(k), values: by.get(k) }));
    if (rest.length) {
      const m = new Map();
      for (const k of rest) for (const [y, v] of by.get(k)) m.set(y, (m.get(y) || 0) + v);
      series.push({ key: 'Muu', label: `Muud jäätmed (${rest.length} peatükki)`, color: GREY, values: m });
    }
    const years = d.meta.years;
    const [unit, scale, dec] = unitFor(Math.max(...years.map((y) => series.reduce((a, x) => a + (x.values.get(y) || 0), 0))));
    stackedBars(host, { years, scale, unit, dec, height: 320, title: o.title, subtitle: `${o.subtitle}, ${unit} aastas (ühik tonn on eeldatud).`, series, note: o.note });
  }

  const flowMap = (d, names) => {
    const m = new Map();
    for (const r of d.flows) if (names(r.maht_liik)) m.set(r.aasta, (m.get(r.aasta) || 0) + r.tonnes);
    return m;
  };

  /* Where the waste of a year went. The table is a closed balance (see wasteBalanceError), so the
     parts do not overlap and may be stacked. */
  const OUT = [['Taaskasutamine', 'Taaskasutatud', SLOTS[2]], ['Ladestatud prügilasse', 'Prügilasse ladestatud', SLOTS[1]], ['Eksport', 'Eksporditud', SLOTS[0]]];
  const OUT_REST = ['Kõrvaldamine', 'Määratlemata käitlemine'];
  function treatment(host, d) {
    const series = OUT.map(([f, label, color]) => ({ key: f, label, color, values: flowMap(d, (n) => n === f) }));
    series.push({ key: 'Muu', label: 'Muul viisil kõrvaldatud või määratlemata', color: GREY, values: flowMap(d, (n) => OUT_REST.includes(n)) });
    const years = d.meta.years, total = (y) => series.reduce((a, s) => a + (s.values.get(y) || 0), 0);
    const [unit, scale, dec] = unitFor(Math.max(...years.map(total)));
    stackedBars(host, { years, scale, unit, dec, height: 320, title: 'Kuhu jäätmed läksid', subtitle: `Aasta jooksul käideldud ja eksporditud jäätmed, ${unit} aastas (ühik tonn on eeldatud).`, series,
      note: 'Käideldakse ka varasemate aastate jäätmeid laost, seepärast võib aasta summa erineda jäätmetekkest. Taaskasutamine hõlmab ka sortimist, tagasitäidet ja energiaks põletamist; see ei ole ELi ringlussevõtu määr.' });
    return { years, share: (f, y) => (100 * (series.find((s) => s.key === f).values.get(y) || 0)) / total(y) };
  }

  /* Opening stock + generation + import − everything that left − closing stock: largest gap in tonnes. */
  function balanceError(d) {
    const sign = { 'Laoseis aasta alguses': 1, 'Jäätmeteke': 1, Import: 1, 'Laoseis aasta lõpul': -1 };
    for (const f of [...OUT.map((o) => o[0]), ...OUT_REST]) sign[f] = -1;
    const gap = new Map();
    for (const r of d.flows) if (sign[r.maht_liik]) gap.set(r.aasta, (gap.get(r.aasta) || 0) + sign[r.maht_liik] * r.tonnes);
    return Math.max(...[...gap.values()].map(Math.abs));
  }

  /* Recovery by operation: names in the data are long legal texts, so they are matched by their start. */
  const OPERATIONS = [
    ['Ehitus- ja mineraalmaterjaliks', SLOTS[0], ['mehaaniline ringlussevõtt, sealhulgas anorgaaniliste']],
    ['Tagasitäiteks (nt karjääride täitmine)', SLOTS[1], ['jäätmete taaskasutamine tagasitäitena']],
    ['Sortimine ja muu eeltöötlus', GREY, ['Jäätmete sortimine või muu eeltöötlus']],
    ['Muu ringlussevõtt (kompost, metall, plast jm)', SLOTS[2], ['bioloogiline ringlussevõtt', 'mehaaniline ringlussevõtt ehk', 'metallide või metalliühendite', 'ringlussevõtt toormevaruna', 'keemiline ringlussevõtt', 'pinnase puhastamine', 'jäätmeteks muutunud']],
    ['Põldudele ja haljastusse', SLOTS[4], ['pinnastöötlus põllumajanduses']],
    ['Energiaks', SLOTS[3], ['jäätmete kasutamine peamiselt kütusena']],
  ];
  function operations(host, d) {
    const total = flowMap(d, (n) => n === 'Taaskasutamine');
    const series = OPERATIONS.map(([label, color, starts]) => ({ key: label, label, color, values: flowMap(d, (n) => starts.some((s) => n.startsWith(s))) }));
    const named = (y) => series.reduce((a, s) => a + (s.values.get(y) || 0), 0);
    // Early years have much recovery without an operation; they would show reporting, not treatment.
    const years = d.meta.years.filter((y) => total.get(y) > 0 && Math.abs(named(y) / total.get(y) - 1) < 0.01);
    if (!years.length) return null;
    const [unit, scale, dec] = unitFor(Math.max(...years.map(named)));
    stackedBars(host, { years, scale, unit, dec, height: 320, title: 'Kuidas jäätmeid taaskasutati', subtitle: `Taaskasutatud jäätmed toimingu järgi, ${unit} aastas (ühik tonn on eeldatud).`, series,
      note: `Rühmad on koostatud selle lehe jaoks andmetabeli toimingutest. Näidatud on aastad, kus peaaegu kogu taaskasutusel on toiming märgitud (alates ${years[0]}).` });
    return { year: years[years.length - 1], parts: series.map((s) => [s.label, (100 * (s.values.get(years[years.length - 1]) || 0)) / named(years[years.length - 1])]) };
  }

  function hazardous(host, d) {
    const years = d.meta.years;
    const haz = new Map(d.hazardous_generation.map((r) => [r.aasta, r.hazardous]));
    const oth = new Map(d.hazardous_generation.map((r) => [r.aasta, r.total - r.hazardous]));
    const mx = Math.max(...d.hazardous_generation.map((r) => r.total));
    const [unit, scale, dec] = unitFor(mx);
    stackedBars(host, { years, scale, unit, dec, height: 280, title: 'Ohtlike jäätmete teke', subtitle: `Jäätmeteke, ${unit} aastas (ühik tonn on eeldatud).`, series: [{ key: 'haz', label: 'Ohtlikud jäätmed', color: SLOTS[7], values: haz }, { key: 'oth', label: 'Muud jäätmed', color: SLOTS[0], values: oth }],
      note: 'Ohtlikuks märkimist mõjutab kõige rohkem põlevkivituhk (peatükk 10).' });
  }

  function trade(host, d, punchFn) {
    const groups = [['export_partners', 'Eksport partnerriigi järgi'], ['import_partners', 'Import partnerriigi järgi']];
    C.selectable(host, groups.map(([v, t]) => ({ value: v, text: t })), 'export_partners', 'Suund:', (holder, key) => {
      const rows = d[key];
      const by = seriesOf(rows.map((r) => ({ ...r, aruanne_aasta: r.aasta })), 'partner_riik_nimi', 'tonnes');
      const keys = [...by.keys()].sort((a, b) => Math.max(...by.get(b).values()) - Math.max(...by.get(a).values()));
      const max = Math.max(...keys.flatMap((k) => [...by.get(k).values()]), 1);
      const [unit, scale] = unitFor(max);
      C.matrix(holder, { title: groups.find((g) => g[0] === key)[1], subtitle: 'Kümme suurimat partnerit kogu perioodi summa järgi; värv = kogus ruutjuure skaalal.', rowHead: 'Riik', cols: d.meta.years,
        rows: keys.map((k) => ({ label: k, cells: by.get(k) })), color: (v) => C.kit.sequential(Math.sqrt(Math.max(v, 0)), Math.sqrt(max)), colLabel: String, showCol: () => true,
        fmtCell: (v) => (v === undefined ? '–' : fmt(v / scale, scale === 1 ? 0 : 1)), tip: (v) => `${fmt(v / scale, scale === 1 ? 0 : 1)} ${unit}`, labelW: 130, rowH: 22,
        ramp: `<span>0</span><i class="seq"></i><span>${fmt(max / scale, 0)} ${unit}</span>`, note: '„Määramata“ tähendab, et riik ei ole andmetes kirjas.' });
      if (punchFn) C.punch(holder, punchFn(key, by, keys));
    });
  }

  function stocks(host, d) {
    const data = d.stock_continuity.filter((r) => r.ratio != null).map((r) => ({ year: r.aasta, value: r.ratio, extra: `lõpus ${fmt(r.closing / 1e3, 0)} kt, järgmise aasta alguses ${fmt(r.next_opening / 1e3, 0)} kt` }));
    if (!data.length) return;
    C.lines(host, { title: 'Kas laoseis klapib aastast aastasse', subtitle: 'Järgmise aasta alguse laoseis jagatud aasta lõpu laoseisuga; 1 tähendab, et need klapivad.', unit: 'korda', dec: 2, axisDec: 0, nName: '–', height: 220, series: [{ label: 'Laoseisude suhe', color: SLOTS[0], data }], ref: { value: 1, label: 'klapib' },
      note: 'See näitab andmete kvaliteeti, mitte jäätmete liikumist. Vahe võib tulla aruandjate vahetumisest või parandustest (kinnitamata).' });
  }

  function topTypes(host, d) {
    const rows = d.top_generation;
    const max = Math.max(...rows.map((r) => r.tonnes), 1);
    const [unit, scale, dec] = unitFor(max);
    const frm = frame(host, { title: `Suurimad jäätmeliigid ${d.meta.latest_year}`, subtitle: `Jäätmeteke jäätmeliigi järgi, ${unit} (ühik tonn on eeldatud).`,
      table: { head: ['Kood', 'Nimetus', `Kogus, ${unit}`], rows: rows.map((r) => [r.jaatmeliik, r.jaatmeliik_nimi, fmt(r.tonnes / scale, dec)]) },
      note: `${d.meta.latest_year}. aasta andmed võivad veel täieneda.` });
    responsive(frm, (box, w) => {
      const rowH = 24, labelW = Math.min(340, w * 0.55), m = { t: 8, r: 70 }, h = m.t + rowH * rows.length + 8;
      const svg = el('svg', { width: w, height: h, role: 'img', 'aria-label': 'Suurimad jäätmeliigid' }, box);
      rows.forEach((r, i) => {
        const y = m.t + i * rowH, bw = Math.max(1, (w - labelW - m.r) * Math.max(r.tonnes, 0) / max);
        const full = `${r.jaatmeliik} ${r.jaatmeliik_nimi}`, cap = Math.max(12, Math.floor((labelW - 10) / 6.4));
        el('text', { x: labelW - 6, y: y + 15, 'text-anchor': 'end', class: 'tick' }, svg, full.length > cap ? `${full.slice(0, cap - 1)}…` : full);
        const rc = el('rect', { x: labelW, y: y + 3, width: bw, height: rowH - 8, rx: 2, fill: SLOTS[0], tabindex: 0 }, svg);
        hover(rc, () => `<b>${r.jaatmeliik}</b><br>${r.jaatmeliik_nimi}<br>${fmt(r.tonnes / scale, dec)} ${unit}`);
        el('text', { x: labelW + bw + 5, y: y + 15, class: 'lbl' }, svg, fmt(r.tonnes / scale, dec));
      });
    });
  }

  Object.assign(window.KaurCharts, { wasteUnit: unitFor, wasteChapters: chapters, wasteTreatment: treatment, wasteOperations: operations, wasteBalanceError: balanceError, wasteHazardous: hazardous, wasteTrade: trade, wasteStocks: stocks, wasteTopTypes: topTypes });
})();
