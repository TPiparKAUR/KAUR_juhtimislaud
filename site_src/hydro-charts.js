/* Hydrology charts (extends window.KaurCharts). Data: data/hydro.json. */
(() => {
  'use strict';
  const C = window.KaurCharts;
  const { fmt } = C;
  const { el, frame, responsive, niceTicks, hover, axisY, sequential } = C.kit;
  const MONTHS = ['jaan', 'veebr', 'märts', 'apr', 'mai', 'juuni', 'juuli', 'aug', 'sept', 'okt', 'nov', 'dets'];

  /* A <select> above a chart; re-renders the chart into a holder on change. */
  function selectable(host, items, initial, label, render) {
    host.innerHTML = '';
    const bar = Object.assign(document.createElement('label'), { className: 'viz-select' });
    bar.append(`${label} `);
    const sel = document.createElement('select');
    for (const it of items) sel.appendChild(Object.assign(document.createElement('option'), { value: it.value, textContent: it.text, selected: it.value === initial }));
    bar.appendChild(sel);
    const holder = document.createElement('div');
    host.append(bar, holder);
    const go = () => render(holder, sel.value);
    sel.addEventListener('change', go);
    go();
  }

  /* ---- seasonal regime band with current year ---- */
  function regimeBands(host, r, name, opt) {
    const rows = r.months.map((m, i) => [MONTHS[m - 1], fmt(r.q10[i], 2), fmt(r.median[i], 2), fmt(r.q90[i], 2), String(r.n_years[i]), fmt(r.current[r.current_months.indexOf(m)] ?? null, 2)]);
    const cur = new Map(r.current_months.map((m, i) => [m, r.current[i]]));
    const outside = r.months.filter((m, i) => cur.has(m) && (cur.get(m) > r.q90[i] || cur.get(m) < r.q10[i]))
      .map((m) => `${MONTHS[m - 1]} (${cur.get(m) > r.q90[r.months.indexOf(m)] ? 'üle' : 'alla'} tavavahemiku)`);
    const stage = frame(host, {
      title: `${name}: kuu keskmine vooluhulk`, subtitle: opt.subtitle,
      legend: [['band', 'var(--neg)', `10.–90. protsentiil, ${opt.refFrom}–${r.current_year - 1}`], ['dash', 'var(--neg)', 'Mediaan'], ['dot', 'var(--pos)', `${r.current_year}`]],
      table: { head: ['Kuu', 'P10', 'Mediaan', 'P90', 'Aastaid', `${r.current_year}`], rows },
      note: opt.note,
    });
    stage.insertAdjacentHTML('beforebegin', `<p class="viz-verdict">${r.current_year}: ${outside.length ? outside.join(', ') : 'kõik täis kuud jäävad tavavahemikku'}.</p>`);
    responsive(stage, (box, w) => {
      const m = { l: 48, r: 12, t: 20, b: 26 }, h = 300;
      const svg = el('svg', { width: w, height: h, role: 'img', 'aria-label': `${name} vooluhulga režiim` }, box);
      const hi = Math.max(...r.q90, ...r.current) * 1.05;
      const { ticks } = niceTicks(0, hi, 5);
      const y = (v) => m.t + (h - m.t - m.b) * (1 - v / hi);
      const x = (mo) => m.l + (w - m.l - m.r) * ((mo - 1) / 11);
      axisY(el('g', {}, svg), y, ticks, w, m, opt.unit, 1);
      const top = r.months.map((mo, i) => `${i ? 'L' : 'M'}${x(mo)},${y(r.q90[i])}`).join('');
      const bot = r.months.map((mo, i) => `L${x(r.months[r.months.length - 1 - i])},${y(r.q10[r.months.length - 1 - i])}`).join('');
      el('path', { d: `${top}${bot}Z`, class: 'ribbon' }, svg);
      el('path', { d: r.months.map((mo, i) => `${i ? 'L' : 'M'}${x(mo)},${y(r.median[i])}`).join(''), class: 'line' }, svg);
      el('path', { d: r.current_months.map((mo, i) => `${i ? 'L' : 'M'}${x(mo)},${y(r.current[i])}`).join(''), class: 'line-cur' }, svg);
      r.current_months.forEach((mo, i) => {
        const k = r.months.indexOf(mo);
        const c = el('circle', { cx: x(mo), cy: y(r.current[i]), r: 4.5, class: 'dot-pos', tabindex: 0 }, svg);
        const tipf = () => `<b>${MONTHS[mo - 1]} ${r.current_year}</b><br>Vooluhulk: <b>${fmt(r.current[i], 2)} ${opt.unit}</b><br>Tavavahemik: ${fmt(r.q10[k], 2)} … ${fmt(r.q90[k], 2)}<br>Mediaan: ${fmt(r.median[k], 2)}`;
        hover(c, tipf);
      });
      r.months.forEach((mo, i) => {
        const hit = el('rect', { x: x(mo) - 14, width: 28, y: m.t, height: h - m.t - m.b, fill: 'transparent' }, svg);
        hover(hit, () => `<b>${MONTHS[mo - 1]}</b><br>Mediaan: ${fmt(r.median[i], 2)} ${opt.unit}<br>10.–90.: ${fmt(r.q10[i], 2)} … ${fmt(r.q90[i], 2)}<br>${r.n_years[i]} aastat`);
        el('text', { x: x(mo), y: h - 8, 'text-anchor': 'middle', class: 'tick' }, svg, MONTHS[mo - 1]);
      });
    });
  }

  /* ---- generic matrix heat (rows x columns) ---- */
  function matrix(host, o) {
    const stage = frame(host, { title: o.title, subtitle: o.subtitle, table: { head: [o.rowHead, ...o.cols.map(String)], rows: o.rows.map((r) => [r.label, ...o.cols.map((c) => o.fmtCell(r.cells.get(c)))]) }, note: o.note });
    if (o.ramp) { const legend = document.createElement('div'); legend.className = 'viz-ramp'; legend.innerHTML = o.ramp; host.insertBefore(legend, stage.nextSibling); }
    responsive(stage, (box, w) => {
      const m = { l: o.labelW || 150, r: 8, t: 6, b: 24 }, rh = o.rowH || 20, h = m.t + rh * o.rows.length + m.b;
      const cw = (w - m.l - m.r) / o.cols.length;
      const svg = el('svg', { width: w, height: h, role: 'img', 'aria-label': o.title }, box);
      o.rows.forEach((r, ri) => {
        el('text', { x: m.l - 6, y: m.t + rh * ri + rh - 6, 'text-anchor': 'end', class: 'tick' }, svg, r.label);
        o.cols.forEach((c, ci) => {
          const v = r.cells.get(c);
          const rect = el('rect', { x: m.l + cw * ci, y: m.t + rh * ri, width: Math.max(1, cw - 0.8), height: rh - 1, fill: v === undefined || v === null ? 'transparent' : o.color(v), class: v === undefined || v === null ? 'cell-empty' : 'cell' }, svg);
          if (v !== undefined && v !== null) hover(rect, () => `<b>${r.label}, ${o.colLabel(c)}</b><br>${o.tip(v)}`);
        });
      });
      const every = Math.max(1, Math.ceil((Math.max(...o.cols.map((c) => String(o.colLabel(c)).length)) * 6.4 + 5) / cw));
      o.cols.forEach((c, ci) => { if (o.showCol(c, ci) && ci % every === 0) el('text', { x: m.l + cw * ci + cw / 2, y: h - 8, 'text-anchor': 'middle', class: 'tick' }, svg, o.colLabel(c)); });
    });
  }

  function specificHeat(host, d) {
    const rows = d.stations.filter((s) => d.regime[s.code] && s.area_km2).sort((a, b) => b.area_km2 - a.area_km2).map((s) => {
      const r = d.regime[s.code];
      return { label: `${s.name} (${s.river ?? '–'})`, cells: new Map(r.months.map((m, i) => [m, r.median[i] * 1000 / s.area_km2])) };
    });
    const max = Math.max(...rows.flatMap((r) => [...r.cells.values()])) * 0.9;
    matrix(host, { title: 'Millal on jõgedes vett', subtitle: 'Kuu tavaline vooluhulk valgala ruutkilomeetri kohta, l/s/km²; jaamad suurema valgalaga jõest väiksemani.', rowHead: 'Jaam', cols: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], rows,
      color: (v) => sequential(v, max), colLabel: (c) => MONTHS[c - 1], showCol: () => true, fmtCell: (v) => fmt(v, 1), tip: (v) => `Erivool: <b>${fmt(v, 1)} l/s/km²</b>`,
      ramp: `<span>0</span><i class="seq"></i><span>${fmt(max, 0)}+ l/s/km²</span>`, labelW: 190, note: 'Vooluhulk on jagatud valgala pindalaga (erivool), et suuri ja väikesi jõgesid saaks võrrelda.' });
  }

  /* ---- simple one-colour bars per year ---- */
  function yearBars(host, years, values, opt) {
    const stage = frame(host, { title: opt.title, subtitle: opt.subtitle, table: { head: ['Aasta', opt.unit], rows: years.map((y, i) => [String(y), fmt(values[i], opt.dec)]) }, note: opt.note });
    responsive(stage, (box, w) => {
      const m = { l: 48, r: 10, t: 16, b: 26 }, h = opt.height || 220;
      const svg = el('svg', { width: w, height: h, role: 'img', 'aria-label': opt.title }, box);
      const vals = values.filter((v) => v !== null);
      const hi = Math.max(...vals) * 1.08;
      const { ticks } = niceTicks(0, hi, 4);
      const y = (v) => m.t + (h - m.t - m.b) * (1 - v / hi);
      axisY(el('g', {}, svg), y, ticks, w, m, opt.unit, opt.dec);
      const band = (w - m.l - m.r) / years.length, bw = Math.max(3, Math.min(26, band * 0.7));
      years.forEach((yr, i) => {
        if (values[i] === null) return;
        const cx = m.l + band * (i + 0.5);
        const r = el('rect', { x: cx - bw / 2, width: bw, y: y(values[i]), height: Math.max(1, y(0) - y(values[i])), rx: 2, class: 'bar-neg', tabindex: 0 }, svg);
        hover(r, () => `<b>${yr}</b><br>${fmt(values[i], opt.dec)} ${opt.unit}`);
        if (band >= 26 || i % 2 === 0) el('text', { x: cx, y: h - 8, 'text-anchor': 'middle', class: 'tick' }, svg, String(yr));
      });
    });
  }

  function extremesPanel(host, d, message) {
    const items = d.stations.filter((s) => d.extremes[s.code] && d.extremes[s.code].years.length >= 5);
    const initial = String((items.find((s) => s.name === 'Tartu') ?? items[0]).code);
    selectable(host, items.map((s) => ({ value: String(s.code), text: `${s.name} (${s.river ?? '–'})` })), initial, 'Jaam:', (holder, code) => {
      const e = d.extremes[code];
      holder.innerHTML = '<div class="panels"><div></div><div></div></div>';
      const [a, b] = holder.firstChild.children;
      yearBars(a, e.years, e.peak, { title: 'Aasta suurim vooluhulk', subtitle: 'Suurim tunniväärtus aastas, m³/s.', unit: 'm³/s', dec: 1, note: 'Mõõtmisi on liiga vähe, et öelda, kui sageli selline tipp kordub.' });
      yearBars(b, e.years, e.q7min, { title: 'Aasta madalvesi', subtitle: 'Väikseim 7 järjestikuse päeva keskmine vooluhulk aastas, m³/s.', unit: 'm³/s', dec: 2, note: 'Nädala keskmine näitab kuiva aega paremini kui üksik päev.' });
      const name = items.find((s) => String(s.code) === code).name;
      C.punch(a, message(name, e, 'peak'));
      C.punch(b, message(name, e, 'q7min'));
    });
  }

  /* ---- annual precipitation vs runoff scatter ---- */
  function linkScatter(host, link) {
    const rows = link.years.map((y, i) => [String(y), fmt(link.precip_pct_of_normal[i], 0), fmt(link.runoff_pct_of_mean[i], 0)]);
    const sp = link.spearman;
    const stage = frame(host, { title: 'Sademed ja jõgede vooluhulk', subtitle: `Iga punkt on aasta. Spearmani järgkorrelatsioon ρ = ${fmt(sp.rho, 2)} (95% vahemik ${fmt(sp.lo, 2)} … ${fmt(sp.hi, 2)}, n = ${sp.n}).`, table: { head: ['Aasta', 'Sademed % normist', 'Äravool % keskmisest'], rows },
      note: 'Sademed on võrreldud 1991.–2020. aasta normiga, vooluhulk sama jaama keskmisega. Vooluhulka mõjutavad ka lumi, aurumine ja sademete jaotus aasta sees.' });
    responsive(stage, (box, w) => {
      const m = { l: 52, r: 16, t: 14, b: 40 }, h = 340;
      const svg = el('svg', { width: w, height: h, role: 'img', 'aria-label': 'Sademed ja äravool' }, box);
      const xs = link.precip_pct_of_normal, ys = link.runoff_pct_of_mean;
      const [x0, x1] = [Math.min(...xs, 100) - 4, Math.max(...xs, 100) + 4], [y0, y1] = [Math.min(...ys, 100) - 8, Math.max(...ys, 100) + 8];
      const x = (v) => m.l + (w - m.l - m.r) * ((v - x0) / (x1 - x0)), y = (v) => m.t + (h - m.t - m.b) * (1 - (v - y0) / (y1 - y0));
      for (const t of niceTicks(y0, y1, 5).ticks) { el('line', { x1: m.l, x2: w - m.r, y1: y(t), y2: y(t), class: 'grid' }, svg); el('text', { x: m.l - 6, y: y(t) + 4, 'text-anchor': 'end', class: 'tick' }, svg, fmt(t, 0)); }
      for (const t of niceTicks(x0, x1, 6).ticks) el('text', { x: x(t), y: h - 22, 'text-anchor': 'middle', class: 'tick' }, svg, fmt(t, 0));
      el('line', { x1: x(100), x2: x(100), y1: m.t, y2: h - m.b, class: 'ax-zero' }, svg);
      el('line', { x1: m.l, x2: w - m.r, y1: y(100), y2: y(100), class: 'ax-zero' }, svg);
      el('text', { x: w / 2, y: h - 4, 'text-anchor': 'middle', class: 'unit' }, svg, 'Aastased sademed, % 1991–2020 normist');
      el('text', { x: m.l, y: 8, 'text-anchor': 'start', class: 'unit' }, svg, 'Äravool, % jaamade keskmisest');
      link.years.forEach((yr, i) => {
        const c = el('circle', { cx: x(xs[i]), cy: y(ys[i]), r: 6, class: 'dot-pos', tabindex: 0 }, svg);
        el('text', { x: x(xs[i]) + 9, y: y(ys[i]) + 4, class: 'tick' }, svg, String(yr));
        hover(c, () => `<b>${yr}</b><br>Sademed: ${fmt(xs[i], 0)}% normist<br>Äravool: ${fmt(ys[i], 0)}% keskmisest`);
      });
    });
  }

  Object.assign(window.KaurCharts, { matrix, regimeBands, specificHeat, yearBars, extremesPanel, linkScatter, selectable });
})();
