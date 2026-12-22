/* Air-emission and energy charts (extends window.KaurCharts). Data: data/airenergy.json. */
(() => {
  'use strict';
  const C = window.KaurCharts;
  const { fmt } = C;
  const { el, frame, responsive, niceTicks, wrapLines, multiline, hover, axisY, sequential } = C.kit;
  // Fixed categorical order; entity -> colour never changes with filtering.
  const { SLOTS, GREY } = C.PAL;
  const FUEL_COLOR = { 'Põlevkivi': SLOTS[3], 'Põlevkiviõli': SLOTS[5], 'Maagaas': GREY, 'Puit ja biomass': SLOTS[1], 'Tööstus- ja muud gaasid': SLOTS[2], 'Jäätmed': SLOTS[4], 'Turvas': SLOTS[7], 'Nafta- ja veeldatud gaasid': SLOTS[6] };

  /* Stacked bars by year. series: [{key,label,color,values:Map(year->value)}] */
  function stackedBars(host, o) {
    const years = o.years;
    const totals = years.map((y) => o.series.reduce((a, s) => a + (s.values.get(y) || 0), 0));
    if (!(Math.max(...totals) > 0)) { host.insertAdjacentHTML('beforeend', `<p class="viz-note">${o.title}: andmeid ei ole.</p>`); return; }
    const rows = years.map((y, i) => [String(y), ...o.series.map((s) => fmt((s.values.get(y) || 0) / o.scale, o.dec)), fmt(totals[i] / o.scale, o.dec)]);
    const stage = frame(host, {
      title: o.title, subtitle: o.subtitle,
      legend: o.series.map((s) => ['box', s.color, s.label]),
      table: { head: [years.every((y) => /^\d{4}$/.test(String(y))) ? 'Aasta' : 'Rühm', ...[...o.series.map((s) => s.label), 'Kokku'].map((l) => (o.unit ? `${l} (${o.unit})` : l)), ...(o.coverage ? ['n'] : [])], rows: o.coverage ? rows.map((r, i) => [...r, String(o.coverage.get(years[i]) ?? '–')]) : rows }, note: o.note,
    });
    responsive(stage, (box, w) => {
      const m = { l: 52, r: 12, t: 24, b: 40 };
      // Categories (not years) keep every label: wrap it to the band and make room below the axis.
      const named = years.some((v) => !/^\d{4}$/.test(String(v)));
      const slant = named && (w - m.l - m.r) / years.length < 52; // too narrow to wrap: slanted text
      const labels = named && !slant ? years.map((v) => wrapLines(v, (w - m.l - m.r) / years.length - 4)) : [];
      const extra = slant ? 72 : 12 * (Math.max(1, ...labels.map((l) => l.length)) - 1), h = (o.height || 300) + extra;
      m.b += extra;
      const svg = el('svg', { width: w, height: h, role: 'img', 'aria-label': o.title }, box);
      const hi = Math.max(...totals) * 1.08 / o.scale;
      const { ticks } = niceTicks(0, hi, 5);
      const y = (v) => m.t + (h - m.t - m.b) * (1 - v / hi);
      axisY(el('g', {}, svg), y, ticks, w, m, o.unit, o.dec);
      const band = (w - m.l - m.r) / years.length, bw = Math.max(6, Math.min(64, band * 0.7));
      years.forEach((yr, i) => {
        const cx = m.l + band * (i + 0.5);
        let acc = 0;
        o.series.forEach((s, k) => {
          const v = (s.values.get(yr) || 0) / o.scale;
          if (v <= 0) return;
          const r = el('rect', { x: cx - bw / 2, width: bw, y: y(acc + v), height: Math.max(1, y(acc) - y(acc + v) - 2), rx: 2, fill: s.color, tabindex: 0 }, svg);
          hover(r, () => `<b>${yr}</b><br>${s.label}: <b>${fmt(v, o.dec)} ${o.unit}</b><br>Kokku: ${fmt(totals[i] / o.scale, o.dec)} ${o.unit}${o.coverage ? `<br>n = ${o.coverage.get(yr)}` : ''}`);
          acc += v;
        });
        if (!o.noLabels && band >= 30) el('text', { x: cx, y: y(acc) - 5, 'text-anchor': 'middle', class: 'lbl' }, svg, fmt(acc, o.dec));
        if (slant) el('text', { x: cx + 4, y: h - 26 - extra, 'text-anchor': 'end', class: 'tick', transform: `rotate(-45 ${cx + 4} ${h - 26 - extra})` }, svg, yr.length > 17 ? `${yr.slice(0, 16)}…` : yr);
        else if (named) multiline(svg, cx, h - 22 - extra, labels[i], 'tick');
        else if (i % Math.max(1, Math.ceil(30 / ((w - m.l - m.r) / years.length))) === 0) el('text', { x: cx, y: h - 22, 'text-anchor': 'middle', class: 'tick' }, svg, String(yr));
        if (o.coverage && !slant && i % Math.max(1, Math.ceil((named ? 40 : 72) / ((w - m.l - m.r) / years.length))) === 0) el('text', { x: cx, y: h - 8, 'text-anchor': 'middle', class: 'unit' }, svg, `n=${o.coverage.get(yr)}`);
      });
    });
  }

  function seriesOf(rows, key, valKey, filter) {
    const map = new Map();
    for (const r of rows) { if (filter && !filter(r)) continue; if (!map.has(r[key])) map.set(r[key], new Map()); map.get(r[key]).set(r.aruanne_aasta, (map.get(r[key]).get(r.aruanne_aasta) || 0) + r[valKey]); }
    return map;
  }

  function co2(host, d) {
    const line = (group, label, color) => ({ label, color, data: d.co2.filter((r) => r.aine_stat_grupp === group).map((r) => ({ year: r.aruanne_aasta, value: r.tonnes / 1e6, n: r.reports, extra: `${fmt(r.reports, 0)} aruannet` })) });
    C.lines(host, { title: 'Käitiste CO₂ heide', subtitle: 'Käitajate aastaaruannetes esitatud kogus, miljonit tonni aastas.', unit: 'Mt', dec: 1, nName: 'aruandeid',
      series: [line('CO2', 'Fossiilsed kütused', SLOTS[3]), line('CO2 bio', 'Biomass', SLOTS[1])],
      note: 'Käitajate aruanded, mitte riigi koguheide. Biomassi CO₂ arvestatakse eraldi ja fossiilsele ei liideta.' });
  }

  /* Sectors shown apart: a fixed name and colour, so a sector looks the same for every substance. */
  const SECTORS = [['1A1a', 'Elektri- ja soojatootmine', SLOTS[3]], ['1A1c', 'Kütuste tootmine', SLOTS[5]], ['1A2f', 'Mineraalmaterjalide tööstus', SLOTS[2]], ['1A2gviii', 'Muu tööstus', SLOTS[4]],
    ['3Dc', 'Muu põllumajandus', SLOTS[1]], ['3B1a', 'Piimakarja sõnnik', SLOTS[0]], ['3B1b', 'Muu veise sõnnik', SLOTS[6]], ['3B3', 'Seasõnnik', SLOTS[7]]];

  function sectors(host, d, punchFn) {
    const groups = [['CO2', 'Fossiilne CO₂', 'Mt', 1e6], ['NO2', 'Lämmastikoksiidid (NOx)', 'kt', 1e3], ['NH3', 'Ammoniaak (NH₃)', 'kt', 1e3]];
    C.selectable(host, groups.map(([v, t]) => ({ value: v, text: t })), 'CO2', 'Aine:', (holder, g) => {
      const [, label, unit, scale] = groups.find((x) => x[0] === g);
      // Farm emissions were filed under other codes in 2019, so ammonia starts a year later.
      const years = d.meta.years.slice(g === 'NH3' ? 1 : 0), known = new Set(SECTORS.map((s) => s[0]));
      const rows = d.sectors[g].filter((r) => years.includes(r.aruanne_aasta)).map((r) => ({ ...r, sector: known.has(r.sector) ? r.sector : 'Muu' }));
      const by = seriesOf(rows, 'sector', 'tonnes');
      const series = [...SECTORS, ['Muu', 'Muu', GREY]].filter(([k]) => by.has(k)).map(([key, name, color]) => ({ key, label: name, color, values: by.get(key) }));
      stackedBars(holder, { years, scale, unit, dec: 1, height: 320, title: `${label}: tegevusalad`, subtitle: `Käitajate aruannetes esitatud kogus, ${unit} aastas.`, series,
        note: `Tegevusalade nimed on lühendatud rahvusvahelise NFR-klassifikaatori koodidest (${series.filter((s) => s.key !== 'Muu').map((s) => `${s.label} ${s.key}`).join(', ')}).${g === 'NH3' ? ' 2019. aasta on välja jäetud, sest siis jaotati põllumajanduse heide koodide vahel teisiti.' : ''}` });
      if (punchFn) C.punch(holder, punchFn(g, series, years));
    });
  }

  const POLLUTANTS = [['NO2', 'Lämmastikoksiidid (NOx)'], ['SO2', 'Vääveldioksiid (SO₂)'], ['NH3', 'Ammoniaak (NH₃)'], ['CO', 'Vingugaas (CO)'], ['LOÜ', 'Lenduvad orgaanilised ühendid (LOÜ)'], ['PM10', 'Peened osakesed (PM10)'], ['PM2,5', 'Eriti peened osakesed (PM2,5)']];

  function pollutants(host, d, punchFn) {
    const by = seriesOf(d.pollutants, 'aine_stat_grupp', 'tonnes'), n = seriesOf(d.pollutants, 'aine_stat_grupp', 'reports');
    const known = POLLUTANTS.filter(([k]) => by.has(k));
    if (!known.length) return;
    C.selectable(host, known.map(([value, text]) => ({ value, text })), known[0][0], 'Aine:', (holder, g) => {
      const label = known.find(([k]) => k === g)[1];
      stackedBars(holder, { years: d.meta.years, scale: 1e3, unit: 'kt', dec: 1, height: 280, title: `${label} käitiste aruannetes`, subtitle: 'Kogus tuhandetes tonnides aastas; n = aruanded, kus aine on kirjas.', coverage: n.get(g),
        series: [{ key: g, label, color: SLOTS[0], values: by.get(g) }], note: 'Aastaid saab võrrelda ainult siis, kui ainet esitatakse umbes sama paljudes aruannetes ja korduvad read tulemust ei muuda.' });
      if (punchFn) C.punch(holder, punchFn(g, label));
    });
  }

  function counties(host, d, punchFn) {
    const groups = [['CO2', 'Fossiilne CO₂'], ['NO2', 'Lämmastikoksiidid (NOx)']];
    C.selectable(host, groups.map(([v, t]) => ({ value: v, text: t })), 'CO2', 'Aine:', (holder, g) => {
      const by = seriesOf(d.counties[g], 'county', 'tonnes');
      const years = d.meta.years;
      const keys = [...by.keys()].filter((k) => k !== 'teadmata').sort((a, b) => Math.max(...by.get(b).values()) - Math.max(...by.get(a).values()));
      const max = Math.max(...keys.flatMap((k) => [...by.get(k).values()]));
      const rows = keys.map((k) => ({ label: k.replace(' maakond', ''), cells: by.get(k) }));
      const unit = g === 'CO2' ? ['kt', 1e3] : ['t', 1];
      C.matrix(holder, { title: `${g === 'CO2' ? 'Fossiilne CO₂' : 'Lämmastikoksiidid (NOx)'} maakondades`, subtitle: `Kogus käitise asukoha järgi, ${unit[0] === 'kt' ? 'tuhat tonni' : 'tonni'} aastas.`, rowHead: 'Maakond', cols: years, rows,
        color: (v) => sequential(Math.sqrt(v), Math.sqrt(max)), colLabel: String, showCol: () => true, fmtCell: (v) => (v === undefined ? '–' : fmt(v / unit[1], 1)), tip: (v) => `${fmt(v / unit[1], 1)} ${unit[0]}`, labelW: 130, rowH: 22,
        ramp: `<span>0</span><i class="seq"></i><span>${fmt(max / unit[1], 0)} ${unit[0]}</span>`, note: 'Tume värv tähendab suuremat kogust; väikeste koguste erinevused on värvides võimendatud. Arv näitab maakonna käitiste, mitte elanike heidet.' });
      if (punchFn) C.punch(holder, punchFn(g));
    });
  }

  function energyFuel(host, d) {
    const rows = d.energy.by_fuel;
    const by = seriesOf(rows.map((r) => ({ ...r, fuel: r.fuel ?? 'Muu' })), 'fuel', 'heat');
    const total = (k) => [...by.get(k).values()].reduce((a, b) => a + b, 0);
    const keys = [...by.keys()].filter((k) => k !== 'Muu').sort((a, b) => total(b) - total(a));
    const series = keys.map((k, i) => ({ key: k, label: k, color: FUEL_COLOR[k] || C.PAL.GREY_LO, values: by.get(k) }));
    if (by.has('Muu')) series.push({ key: 'Muu', label: 'Muu', color: C.PAL.GREY_LO, values: by.get('Muu') });
    stackedBars(host, { years: d.meta.years, scale: 1e6, unit: 'TWh', dec: 1, height: 320, title: 'Deklareeritud soojatoodang kütuse järgi', subtitle: 'Aruannetes deklareeritud soojus, ühik eeldatud MWh (tabeli skeemis puudub). Ebareaalse soojus/kütus suhtega read on välja jäetud; „Muu“ sisaldab ka kütuseta ridu.',
      series, note: `Väljajäetud read: ${d.meta.data_quality.heat.flagged_rows} (ühiku- või sisestusvea tunnused). Aruannete arv muutub aastati; see on kõigi aruandvate käitiste, mitte kogu Eesti soojatoodang.` });
  }

  function energyElectricity(host, d) {
    const rows = d.energy.by_fuel;
    const by = seriesOf(rows.map((r) => ({ ...r, fuel: r.fuel ?? 'Muu' })), 'fuel', 'electricity');
    const total = (k) => [...by.get(k).values()].reduce((a, b) => a + b, 0);
    const keys = [...by.keys()].filter((k) => total(k) > 0).sort((a, b) => total(b) - total(a));
    const series = keys.map((k, i) => ({ key: k, label: k, color: FUEL_COLOR[k] || C.PAL.GREY_LO, values: by.get(k) }));
    stackedBars(host, { years: d.meta.years, scale: 1e6, unit: 'TWh', dec: 2, height: 260, title: 'Deklareeritud elektritoodang kütuse järgi', subtitle: 'Soojus- ja elektrijaamade aruannetest; ühik eeldatud MWh.', series, note: 'Aruandjate koosseis muutub, seega ei ole see riigi elektritoodangu statistika.' });
  }

  Object.assign(window.KaurCharts, { stackedBars, seriesOf, SLOTS, GREY, aeCo2: co2, aeSectors: sectors, aePollutants: pollutants, aeCounties: counties, aeFuel: energyFuel, aeElectricity: energyElectricity });
})();
