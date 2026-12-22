/* Shared line chart: several series on a common axis. Loaded before the page scripts. */
(() => {
  'use strict';
  const C = window.KaurCharts, { fmt } = C;
  const { el, frame, responsive, axisTicks, yearLabels, linePath, hover, axisY } = C.kit;

  /* Each series has its own marker shape as well as colour, so a line can be told apart in print
     and by readers who do not see the colour difference. */
  const SHAPES = ['dot', 'sq', 'dia', 'tri'];
  function marker(svg, shape, x, y, attrs) {
    if (shape === 'dot') return el('circle', { cx: x, cy: y, r: 3.2, ...attrs }, svg);
    const d = { sq: 'M-3,-3h6v6h-6Z', dia: 'M0,-4.4L4.4,0L0,4.4L-4.4,0Z', tri: 'M0,-4.2L4.2,3.4H-4.2Z' }[shape];
    return el('path', { d, transform: `translate(${x} ${y})`, ...attrs }, svg);
  }

  /* Lines of several series on a common axis; series: [{label,color,data:[{year,value,n}]}].
     Months instead of years: xHead names the column and xName turns 1–12 into a name. */
  function lines(host, o) {
    const series = o.series.filter((s) => s.data.length);
    const xName = o.xName || String;
    const counts = !o.plain && o.nName !== '–'; // no count column when there is nothing to count
    const years = [...new Set(series.flatMap((s) => s.data.map((r) => r.year)))].sort((a, b) => a - b);
    const frm = frame(host, { title: o.title, subtitle: o.subtitle, legend: series.map((s, i) => [SHAPES[i % SHAPES.length], s.color, s.label]),
      table: { head: [o.xHead || 'Aasta', ...series.flatMap((s) => [`${s.label}${o.unit === '' ? '' : ` (${o.unit ?? '%'})`}`, ...(counts ? [`${s.label}: ${o.nName || 'puid'}`] : [])])], rows: years.map((y) => [xName(y), ...series.flatMap((s) => { const r = s.data.find((x) => x.year === y); return [r ? fmt(r.value, o.dec ?? 1) : '–', ...(counts ? [r ? fmt(r.n, 0) : '–'] : [])]; })]) }, note: o.note });
    responsive(frm, (box, w) => {
      const m = { l: 52, r: 18, t: 26, b: 28 }, h = o.height || 300;
      const svg = el('svg', { width: w, height: h, role: 'img', 'aria-label': o.title }, box);
      const top = Math.max(...series.flatMap((s) => s.data.map((r) => r.value)), o.ref ? o.ref.value : 0, 1e-9) * 1.02;
      const low = Math.min(0, ...series.flatMap((s) => s.data.map((r) => r.value)));
      const ticks = axisTicks(low, top, 5);
      const x = (yr) => m.l + (w - m.l - m.r) * ((yr - years[0]) / (years[years.length - 1] - years[0] || 1));
      const y = (v) => m.t + (h - m.t - m.b) * (1 - (v - ticks[0]) / (ticks[ticks.length - 1] - ticks[0] || 1));
      axisY(el('g', {}, svg), y, ticks, w, m, o.unit ?? '%', o.axisDec ?? 0);
      if (o.ref) { el('line', { x1: m.l, x2: w - m.r, y1: y(o.ref.value), y2: y(o.ref.value), stroke: C.PAL.CLS[5], 'stroke-dasharray': '5 4', 'stroke-width': 1.5 }, svg); el('text', { x: w - m.r - 4, y: y(o.ref.value) - 5, 'text-anchor': 'end', class: 'tick' }, svg, o.ref.label); }
      for (const yr of yearLabels(years, w < 500 ? 5 : 8)) el('text', { x: x(yr), y: h - 8, 'text-anchor': 'middle', class: 'tick' }, svg, xName(yr));
      for (const [si, s] of series.entries()) {
        el('path', { d: linePath(s.data.map((r) => [r.year, r.value]), x, y), fill: 'none', stroke: s.color, 'stroke-width': 2.4 }, svg);
        for (const r of s.data) { const c = marker(svg, SHAPES[si % SHAPES.length], x(r.year), y(r.value), { fill: s.color, tabindex: 0 }); hover(c, () => `<b>${xName(r.year)}</b><br>${s.label}: <b>${fmt(r.value, o.dec ?? 1)} ${o.unit ?? '%'}</b>${r.extra ? `<br>${r.extra}` : r.plots ? `<br>${fmt(r.n, 0)} puud, ${r.plots} prooviala` : ''}`); }
      }
    });
  }

  C.lines = lines;
})();
