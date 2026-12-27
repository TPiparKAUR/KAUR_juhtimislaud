/* Charts that answer one question each (extends window.KaurCharts): change bars, estimates with
   intervals, year scatter, line with a band, levels against limits. Used by derived-page.js. */
(() => {
  'use strict';
  const C = window.KaurCharts, { fmt, PAL } = C;
  const { el, frame, responsive, niceTicks, axisTicks, yearLabels, linePath, hover, axisY, tickDec, wrapLines } = C.kit;
  const sgn = (v, dec) => (Math.abs(v) < 0.5 / 10 ** dec ? fmt(0, dec) : `${v > 0 ? '+' : '−'}${fmt(Math.abs(v), dec)}`);
  const UP = PAL.SLOTS[0], DOWN = PAL.SLOTS[1], INK = 'var(--ink-2)';

  /* Name column of a horizontal chart: up to 40% of the width, wrapped, never cut. */
  function nameColumn(w, rows, size = 26) {
    const width = Math.min(210, w * 0.38), lines = rows.map((r) => wrapLines(r.name, width - 10));
    return { width, lines, rowH: Math.max(size, 13 * Math.max(...lines.map((l) => l.length)) + 9) };
  }
  function drawName(svg, col, i, cy, strong) {
    const ls = col.lines[i];
    ls.forEach((t, k) => el('text', { x: col.width - 8, y: cy + 4 + 13 * (k - (ls.length - 1) / 2), 'text-anchor': 'end', class: strong ? 'lbl-strong' : 'tick' }, svg, t));
  }
  function xAxis(svg, ticks, x, top, bottom, minDec, zero) {
    const dec = tickDec(ticks, minDec);
    for (const t of ticks) {
      el('line', { x1: x(t), x2: x(t), y1: top, y2: bottom, class: t === zero ? 'ax-zero' : 'grid' }, svg);
      el('text', { x: x(t), y: bottom + 15, 'text-anchor': 'middle', class: 'tick' }, svg, fmt(t, dec));
    }
  }
  const inside = (ticks, lo, hi) => ticks.filter((t) => t >= lo - 1e-9 && t <= hi + 1e-9);

  /* Bars to both sides of zero: rows = [{ name, value, note?, strong? }]. */
  function changeBars(host, o) {
    const stage = frame(host, { title: o.title, subtitle: o.subtitle, note: o.note,
      legend: [['box', DOWN, o.downLabel || 'Vähenes'], ['box', UP, o.upLabel || 'Kasvas']],
      table: { head: [o.nameHead, `Muutus (${o.unit})`], rows: o.rows.map((r) => [r.name, sgn(r.value, o.dec)]) } });
    responsive(stage, (box, w) => {
      const col = nameColumn(w, o.rows), m = { t: 6, b: 38, r: 10 }, h = m.t + col.rowH * o.rows.length + m.b;
      const svg = el('svg', { width: w, height: h, role: 'img', 'aria-label': o.title }, box);
      const values = o.rows.map((r) => r.value), lo = Math.min(0, ...values), hi = Math.max(0, ...values);
      const left = col.width + (lo < 0 ? 46 : 0), right = w - m.r - (hi > 0 ? 46 : 0);
      const x = (v) => left + (right - left) * ((v - lo) / (hi - lo || 1));
      xAxis(svg, inside(niceTicks(lo, hi, w < 500 ? 3 : 6).ticks, lo, hi), x, m.t, h - m.b, o.axisDec ?? 0, 0);
      o.rows.forEach((r, i) => {
        const y = m.t + col.rowH * i, cy = y + col.rowH / 2;
        drawName(svg, col, i, cy, r.strong);
        const rc = el('rect', { x: Math.min(x(0), x(r.value)), y: y + 4, width: Math.max(1.5, Math.abs(x(r.value) - x(0))), height: col.rowH - 8, rx: 2, fill: r.strong ? PAL.GREY : r.value < 0 ? DOWN : UP, tabindex: 0 }, svg);
        hover(rc, () => `<b>${r.name}</b><br>${sgn(r.value, o.dec)} ${o.unit}${r.note ? `<br>${r.note}` : ''}`);
        el('text', { x: x(r.value) + (r.value < 0 ? -5 : 5), y: cy + 4, 'text-anchor': r.value < 0 ? 'end' : 'start', class: 'lbl' }, svg, sgn(r.value, o.dec));
      });
      el('text', { x: w - m.r, y: h - 4, 'text-anchor': 'end', class: 'unit' }, svg, o.axisLabel);
    });
  }

  /* Estimates with 95% intervals: rows = [{ name, value, lo, hi, strong? }]. */
  function intervals(host, o) {
    const stage = frame(host, { title: o.title, subtitle: o.subtitle, note: o.note,
      legend: [['dot', UP, 'Vahemik ei sisalda nulli'], ['hollow', INK, 'Vahemik sisaldab nulli']],
      table: { head: [o.nameHead, `Muutus (${o.unit})`, 'Alumine 95%', 'Ülemine 95%'], rows: o.rows.map((r) => [r.name, sgn(r.value, o.dec), sgn(r.lo, o.dec), sgn(r.hi, o.dec)]) } });
    responsive(stage, (box, w) => {
      const col = nameColumn(w, o.rows, 24), m = { t: 6, b: 38, r: 16 }, h = m.t + col.rowH * o.rows.length + m.b;
      const svg = el('svg', { width: w, height: h, role: 'img', 'aria-label': o.title }, box);
      const lo = Math.min(0, ...o.rows.map((r) => r.lo)), hi = Math.max(0, ...o.rows.map((r) => r.hi));
      const x = (v) => col.width + 6 + (w - m.r - col.width - 6) * ((v - lo) / (hi - lo || 1));
      xAxis(svg, inside(niceTicks(lo, hi, w < 500 ? 4 : 6).ticks, lo, hi), x, m.t, h - m.b, 0, 0);
      o.rows.forEach((r, i) => {
        const cy = m.t + col.rowH * (i + 0.5), clear = r.lo > 0 || r.hi < 0;
        const g = el('g', { tabindex: 0 }, svg);
        drawName(g, col, i, cy, r.strong);
        el('line', { x1: x(r.lo), x2: x(r.hi), y1: cy, y2: cy, class: 'ci' }, g);
        el('circle', { cx: x(r.value), cy, r: r.strong ? 7 : 5.5, class: clear ? 'dot-c1' : 'dot-hollow' }, g);
        const hit = el('rect', { x: 0, y: cy - col.rowH / 2, width: w, height: col.rowH, fill: 'transparent' }, g);
        hover(hit, () => `<b>${r.name}</b><br>${sgn(r.value, o.dec)} ${o.unit}<br>95% vahemik: ${sgn(r.lo, o.dec)} … ${sgn(r.hi, o.dec)}${r.note ? `<br>${r.note}` : ''}`);
      });
      el('text', { x: w - m.r, y: h - 4, 'text-anchor': 'end', class: 'unit' }, svg, o.axisLabel);
    });
  }

  /* One point per year; labels are drawn where there is room, every value is in the tooltip. */
  function yearScatter(host, o) {
    const P = o.points, left = P.some((p) => p.left_out);
    const stage = frame(host, { title: o.title, subtitle: o.subtitle, note: o.note,
      legend: [['dot', UP, 'Aasta'], ...(left ? [['hollow', INK, 'Aasta, mida sirge ei arvesta']] : []), ...(o.fit ? [['dash', INK, 'Vähimruutude sirge']] : [])],
      table: { head: ['Aasta', o.xHead, o.yHead], rows: P.map((p) => [String(p.year), fmt(p.x, o.xDec), fmt(p.y, o.yDec)]) } });
    responsive(stage, (box, w) => {
      const m = { l: 52, r: 18, t: 26, b: 42 }, h = 340;
      const svg = el('svg', { width: w, height: h, role: 'img', 'aria-label': o.title }, box);
      const span = (vals) => { const a = Math.min(...vals), b = Math.max(...vals), pad = (b - a) * 0.08 || 1; return [a - pad, b + pad]; };
      const [x0, x1] = span(P.map((p) => p.x)), [y0, y1] = span(P.map((p) => p.y));
      const x = (v) => m.l + (w - m.l - m.r) * ((v - x0) / (x1 - x0)), y = (v) => m.t + (h - m.t - m.b) * (1 - (v - y0) / (y1 - y0));
      const yTicks = inside(niceTicks(y0, y1, 5).ticks, y0, y1), yDec = tickDec(yTicks, o.yAxisDec ?? o.yDec);
      for (const t of yTicks) {
        el('line', { x1: m.l, x2: w - m.r, y1: y(t), y2: y(t), class: t === o.yRef ? 'ax-zero' : 'grid' }, svg);
        el('text', { x: m.l - 6, y: y(t) + 4, 'text-anchor': 'end', class: 'tick' }, svg, fmt(t, yDec));
      }
      xAxis(svg, inside(niceTicks(x0, x1, w < 500 ? 4 : 7).ticks, x0, x1), x, m.t, h - m.b, o.xAxisDec ?? o.xDec, o.xRef);
      el('text', { x: 4, y: 12, class: 'unit' }, svg, o.yLabel);
      el('text', { x: w - m.r, y: h - 6, 'text-anchor': 'end', class: 'unit' }, svg, o.xLabel);
      if (o.fit) {
        const xs = P.filter((p) => !p.left_out).map((p) => p.x), f = (v) => o.fit.intercept + o.fit.slope * v;
        const a = Math.min(...xs), b = Math.max(...xs);
        el('line', { x1: x(a), y1: y(f(a)), x2: x(b), y2: y(f(b)), stroke: INK, 'stroke-width': 1.6, 'stroke-dasharray': '6 4' }, svg);
      }
      /* The newest years get their label first; a label that would touch another one is left out. */
      const taken = P.map((p) => [x(p.x) - 7, y(p.y) - 7, x(p.x) + 7, y(p.y) + 7]);
      const free = (b) => b[2] <= w && taken.every((t) => b[2] < t[0] || b[0] > t[2] || b[3] < t[1] || b[1] > t[3]);
      for (const p of [...P].sort((a, b) => b.year - a.year)) {
        const c = [x(p.x), y(p.y)];
        const spots = [[c[0] + 9, c[1] + 4, 'start'], [c[0] - 9, c[1] + 4, 'end'], [c[0], c[1] - 10, 'middle'], [c[0], c[1] + 18, 'middle']];
        for (const [tx, ty, anchor] of spots) {
          const l = anchor === 'start' ? tx : anchor === 'end' ? tx - 28 : tx - 14, b = [l, ty - 10, l + 28, ty + 2];
          if (b[0] < m.l || b[1] < m.t || b[3] > h - m.b || !free(b)) continue;
          taken.push(b);
          el('text', { x: tx, y: ty, 'text-anchor': anchor, class: 'tick halo' }, svg, String(p.year));
          break;
        }
      }
      for (const p of P) {
        const c = el('circle', { cx: x(p.x), cy: y(p.y), r: 6, class: p.left_out ? 'dot-hollow' : 'dot-c1', tabindex: 0 }, svg);
        hover(c, () => `<b>${p.year}</b><br>${o.xHead}: ${fmt(p.x, o.xDec)}<br>${o.yHead}: ${fmt(p.y, o.yDec)}`);
      }
    });
  }

  /* A yearly share with its 95% interval: years = [{ year, pct, lo, hi, extra }]. */
  function bandLine(host, o) {
    const R = o.years, unit = o.unit ?? '%', dec = o.dec ?? 1, band = o.bandLabel || '95% vahemik', step = o.step || 1;
    const name = (r) => r.label || String(r.year), of = unit ? ` (${unit})` : '', val = (v) => `${fmt(v, dec)}${unit === '%' ? '%' : unit && ` ${unit}`}`;
    const stage = frame(host, { title: o.title, subtitle: o.subtitle, note: o.note,
      legend: [['dot', UP, o.label], ['band', UP, band]],
      table: { head: ['Aasta', `${o.label}${of}`, `${band}: alates${of}`, `${band}: kuni${of}`, o.nHead], rows: R.map((r) => [name(r), fmt(r.pct, dec), fmt(r.lo, dec), fmt(r.hi, dec), fmt(r.n, 0)]) } });
    responsive(stage, (box, w) => {
      const wide = R.some((r) => r.label), m = { l: 46, r: wide ? 36 : 18, t: 26, b: 28 }, h = 300;
      const svg = el('svg', { width: w, height: h, role: 'img', 'aria-label': o.title }, box);
      const ticks = axisTicks(o.from ?? 0, Math.max(...R.map((r) => r.hi)), 5), low = ticks[0], top = ticks[ticks.length - 1];
      const years = R.map((r) => r.year), a = years[0], b = years[years.length - 1];
      const x = (yr) => m.l + (w - m.l - m.r) * ((yr - a) / (b - a || 1)), y = (v) => m.t + (h - m.t - m.b) * (1 - (v - low) / (top - low || 1));
      axisY(el('g', {}, svg), y, ticks, w, m, unit, o.axisDec ?? 0);
      if (o.ref != null) el('line', { x1: m.l, x2: w - m.r, y1: y(o.ref), y2: y(o.ref), stroke: 'var(--ink-2)', 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }, svg);
      const labels = new Map(R.map((r) => [r.year, name(r)]));
      for (const yr of yearLabels(years, w < 500 ? 5 : 8)) el('text', { x: x(yr), y: h - 8, 'text-anchor': 'middle', class: 'tick' }, svg, labels.get(yr) ?? String(yr));
      const runs = []; // the band breaks where a year is missing, like the line
      for (const r of R) { const run = runs[runs.length - 1]; if (run && r.year === run[run.length - 1].year + step) run.push(r); else runs.push([r]); }
      for (const run of runs) el('path', { d: `M${run.map((r) => `${x(r.year)},${y(r.hi)}`).join('L')}L${[...run].reverse().map((r) => `${x(r.year)},${y(r.lo)}`).join('L')}Z`, fill: UP, opacity: 0.18 }, svg);
      el('path', { d: linePath(R.map((r) => [r.year, r.pct]), x, y), fill: 'none', stroke: UP, 'stroke-width': 2.4 }, svg);
      for (const r of R) {
        const c = el('circle', { cx: x(r.year), cy: y(r.pct), r: 3.6, fill: UP, tabindex: 0 }, svg);
        hover(c, () => `<b>${name(r)}</b><br>${o.label}: <b>${val(r.pct)}</b><br>${band}: ${fmt(r.lo, dec)} … ${val(r.hi)}<br>${o.nHead}: ${fmt(r.n, 0)}`);
      }
    });
  }

  /* Station range against two reference levels: rows = [{ name, unit, min, median, max, limit, guide }]. */
  function levels(host, o) {
    const stage = frame(host, { title: o.title, subtitle: o.subtitle, note: o.note,
      legend: [['dot', UP, 'Jaamade mediaan; joon = vähim kuni suurim jaam'], ['dash', PAL.CLS[5], o.limitLabel], ['dia', PAL.SLOTS[1], o.guideLabel]],
      table: { head: ['Aine', 'Ühik', 'Vähim jaam', 'Mediaan', 'Suurim jaam', o.limitLabel, o.guideLabel, 'Jaamu', 'Aasta'], rows: o.rows.map((r) => [r.name, r.unit, fmt(r.min, 1), fmt(r.median, 1), fmt(r.max, 1), fmt(r.limit, 0), fmt(r.guide, 0), fmt(r.stations, 0), String(r.year)]) } });
    responsive(stage, (box, w) => {
      const col = nameColumn(w, o.rows, 52), m = { t: 10, b: 38, r: 18 }, h = m.t + col.rowH * o.rows.length + m.b;
      const svg = el('svg', { width: w, height: h, role: 'img', 'aria-label': o.title }, box);
      const top = 1.06 * Math.max(100, ...o.rows.map((r) => (100 * r.max) / r.limit));
      const x = (v) => col.width + 6 + (w - m.r - col.width - 6) * (v / top);
      xAxis(svg, [0, 25, 50, 75, 100, 125, 150].filter((t) => t <= top), x, m.t, h - m.b, 0, 0);
      el('line', { x1: x(100), x2: x(100), y1: m.t, y2: h - m.b, stroke: PAL.CLS[5], 'stroke-width': 2, 'stroke-dasharray': '5 4' }, svg);
      o.rows.forEach((r, i) => {
        const cy = m.t + col.rowH * (i + 0.5), p = (v) => x((100 * v) / r.limit), g = el('g', { tabindex: 0 }, svg);
        drawName(g, col, i, cy);
        el('line', { x1: p(r.min), x2: p(r.max), y1: cy, y2: cy, stroke: UP, 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.45 }, g);
        el('circle', { cx: p(r.median), cy, r: 6.5, class: 'dot-c1' }, g);
        el('path', { d: 'M0,-7L7,0L0,7L-7,0Z', transform: `translate(${p(r.guide)} ${cy})`, fill: PAL.SLOTS[1], stroke: 'var(--surface)', 'stroke-width': 1.5 }, g);
        const hit = el('rect', { x: 0, y: cy - col.rowH / 2, width: w, height: col.rowH, fill: 'transparent' }, g);
        hover(hit, () => `<b>${r.name}</b>, ${r.year}<br>Mediaan ${fmt(r.median, 1)} ${r.unit}, jaamad ${fmt(r.min, 1)} … ${fmt(r.max, 1)} (${r.stations} jaama)<br>${o.limitLabel}: ${fmt(r.limit, 0)}<br>${o.guideLabel}: ${fmt(r.guide, 0)}`);
      });
      el('text', { x: w - m.r, y: h - 4, 'text-anchor': 'end', class: 'unit' }, svg, o.axisLabel);
    });
  }

  /* Shares of each group that add up to 100%: parts = [{ label, color }], rows = [{ name, n, pct: [one per part] }]. */
  function shareBars(host, o) {
    const stage = frame(host, { title: o.title, subtitle: o.subtitle, note: o.note, legend: o.parts.map((p) => ['box', p.color, p.label]),
      table: { head: [o.nameHead, ...o.parts.map((p) => `${p.label}, %`), o.countHead], rows: o.rows.map((r) => [r.name, ...r.pct.map((v) => fmt(v, 0)), fmt(r.n, 0)]) } });
    responsive(stage, (box, w) => {
      const names = o.rows.map((r) => ({ name: `${r.name} (n=${fmt(r.n, 0)})` })), col = nameColumn(w, names, 40), m = { t: 6, b: 22, r: 16 }, h = m.t + col.rowH * o.rows.length + m.b;
      const svg = el('svg', { width: w, height: h, role: 'img', 'aria-label': o.title }, box);
      const x = (v) => col.width + (w - m.r - col.width) * (v / 100);
      xAxis(svg, [0, 25, 50, 75, 100], x, m.t, h - m.b, 0, 0);
      o.rows.forEach((r, i) => {
        const y = m.t + col.rowH * i, cy = y + col.rowH / 2;
        drawName(svg, col, i, cy);
        let to = 0;
        for (const [k, { label, color }] of o.parts.entries()) {
          const from = to;
          to += r.pct[k];
          if (to - from < 0.05) continue;
          const rc = el('rect', { x: x(from) + (from ? 1 : 0), y: y + 7, width: Math.max(1, x(to) - x(from) - 1), height: col.rowH - 14, fill: color, tabindex: 0 }, svg);
          hover(rc, () => `<b>${r.name}</b><br>${label}: ${fmt(to - from, 0)}%`);
          if (to - from >= 12) el('text', { x: x((from + to) / 2), y: cy + 4, 'text-anchor': 'middle', class: 'lbl halo' }, svg, `${fmt(to - from, 0)}%`);
        }
      });
    });
  }

  Object.assign(C, { shareBars, changeBars, intervals, yearScatter, bandLine, levels, signed: sgn });
})();
