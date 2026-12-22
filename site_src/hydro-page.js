/* Renders the hydrology analysis from data/hydro.json into [data-hydro] containers. */
window.KaurCharts.mount('hydro', (d) => {
  'use strict';
  const C = window.KaurCharts, { fmt } = C;
  const unit = 'm³/s';
  const named = (s) => `${s.name} (${s.river ?? '–'})`;
  const N = d.national_runoff;
  const ranked = N.year.map((y, i) => [y, N.pct_of_mean[i], N.n[i]]).filter((r) => r[1] !== null).sort((a, b) => b[1] - a[1]);

  /* Months of the running year below or above the usual range (10th to 90th percentile). */
  const outside = (r) => {
    let below = 0, above = 0, n = 0;
    r.current_months.forEach((m, k) => { const i = r.months.indexOf(m); if (i < 0) return; n += 1; if (r.current[k] < r.q10[i]) below += 1; else if (r.current[k] > r.q90[i]) above += 1; });
    return { below, above, n };
  };
  const MONTHS = ['jaanuaris', 'veebruaris', 'märtsis', 'aprillis', 'mais', 'juunis', 'juulis', 'augustis', 'septembris', 'oktoobris', 'novembris', 'detsembris'];

  const builders = {
    findings(host) {
      const li = [`<li><b>Mida see on:</b> ${d.stations.length} jõejaama mõõtmised alates ${Math.min(...d.stations.map((s) => +s.first.slice(0, 4)))}. aastast. Vooluhulk on vee kogus, mis läbib jõge ühes sekundis; ühik ${unit} on <b>eeldatud</b>, sest tabelis seda ei ole.</li>`];
      if (ranked.length >= 4) li.push(`<li><b>Veerikkaim aasta</b> oli ${ranked[0][0]} (${fmt(ranked[0][1], 0)}% keskmisest), kõige kuivem ${ranked[ranked.length - 1][0]} (${fmt(ranked[ranked.length - 1][1], 0)}%).</li>`);
      let below = 0, above = 0, total = 0;
      for (const s of d.stations) if (d.regime[s.code]) { const o = outside(d.regime[s.code]); below += o.below; above += o.above; total += o.n; }
      if (total) li.push(`<li><b>${d.meta.current_year}. aasta:</b> vett oli tavapärasest vähem ${fmt(100 * below / total, 0)}% ja rohkem ${fmt(100 * above / total, 0)}% juhtudest (jaamad ja kuud kokku). Tavalisel aastal on kumbagi umbes 10%.</li>`);
      host.innerHTML = `<ul class="findings">${li.join('')}</ul>`;
    },
    regime(host) {
      const items = d.stations.filter((s) => d.regime[s.code]);
      const initial = String((items.find((s) => s.name === 'Tartu') ?? items[0]).code);
      C.selectable(host, items.map((s) => ({ value: String(s.code), text: named(s) })), initial, 'Jaam:', (holder, code) => {
        const s = items.find((x) => String(x.code) === code);
        C.regimeBands(holder, d.regime[code], named(s), { unit, refFrom: 2013, subtitle: `Kuu keskmine vooluhulk, ${unit}, võrreldes varasemate aastatega.`, note: 'Tavapärane vahemik katab 80% varasemate aastate väärtustest. See põhineb umbes 12 aastal, seega ei ole vahemikust väljas olev kuu tingimata haruldane.' });
        const o = outside(d.regime[code]);
        C.punch(holder, `${named(s)}: ${d.meta.current_year}. aasta ${o.n} kuust ${o.below} olid tavapärasest kuivemad ja ${o.above} veerikkamad.`);
      });
    },
    specific(host) {
      C.specificHeat(host, d);
      const per = d.stations.filter((s) => d.regime[s.code] && s.area_km2);
      const monthly = MONTHS.map((_, m) => { const v = per.map((s) => { const r = d.regime[s.code], i = r.months.indexOf(m + 1); return i < 0 ? null : r.median[i] * 1000 / s.area_km2; }).filter((x) => x !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; });
      const known = monthly.map((v, m) => [v, m]).filter(([v]) => v !== null).sort((a, b) => b[0] - a[0]);
      if (known.length > 1) C.punch(host, `Kõige rohkem vett on jõgedes ${MONTHS[known[0][1]]} ja kõige vähem ${MONTHS[known[known.length - 1][1]]}: keskmiselt ${fmt(known[0][0], 1)} ja ${fmt(known[known.length - 1][0], 1)} liitrit sekundis valgala ruutkilomeetri kohta.`);
    },
    runoff(host) {
      C.annualBars(host, { years: N.year, mean: N.pct_of_mean, p10: N.p10, p90: N.p90, n_stations: N.n, trend: null }, { title: 'Kui veerikas oli aasta', subtitle: 'Jõgede aastane vooluhulk, % sama jaama paljude aastate keskmisest; kriips näitab jaamade erinevust.', unit: '%', valueHead: '% keskmisest', dec: 0, baseline: 100, wet: true, posLabel: 'Keskmisest veerikkam', negLabel: 'Keskmisest kuivem', height: 280, labelTop: 2, note: '100% on jaama enda keskmine alates mõõtmiste algusest, mitte 30 aasta norm. Kasutatud on aastaid, millel on andmed vähemalt 350 päeva kohta.' });
      if (ranked.length >= 2) C.punch(host, `Veerikkaim aasta oli ${ranked[0][0]} (${fmt(ranked[0][1], 0)}% keskmisest), kõige kuivem ${ranked[ranked.length - 1][0]} (${fmt(ranked[ranked.length - 1][1], 0)}%).`);
    },
    link(host) {
      if (!d.climate_link) return;
      C.linkScatter(host, d.climate_link);
      const sp = d.climate_link.spearman;
      if (sp) C.punch(host, sp.lo > 0 ? 'Sajusel aastal on jõgedes rohkem vett.' : 'Sademete ja jõgede vooluhulga seos ei ole nende aastatega eristatav.');
    },
    extremes(host) {
      C.extremesPanel(host, d, (name, e, key) => {
        const rows = e.years.map((y, i) => [y, e[key][i]]).filter(([, v]) => v !== null).sort((a, b) => b[1] - a[1]);
        const [y, v] = key === 'peak' ? rows[0] : rows[rows.length - 1], dec = v < 10 ? 2 : 0;
        return key === 'peak' ? `${name}: suurim tipp oli ${fmt(v, dec)} m³/s (${y}).` : `${name}: kõige väiksem madalvesi oli ${fmt(v, dec)} m³/s (${y}).`;
      });
    },
    methods(host) {
      const dropped = d.quality.dropped.reduce((a, x) => a + x.negative + x.spike + x.out_of_range, 0);
      const cells = d.coverage.cells.filter((x) => x[1] < d.meta.current_year), full = cells.filter((x) => x[2] >= 0.95).length;
      host.innerHTML = `<div class="methods"><b>Andmed ja meetod</b> <span class="review-flag">valdkonnaekspert ülevaatamata</span>
        <p><b>Allikas:</b> Keskkonnaagentuuri avaandmed (tabel f_hydroseire), tunnimõõtmised on koondatud päevadeks UTC aja järgi. Analüüsitud ${d.meta.generated_utc.slice(0, 10).split('-').reverse().join('.')}.</p>
        <p><b>Andmete katvus:</b> ${fmt(100 * full / cells.length, 0)}% jaamade täisaastatest on andmed vähemalt 95% päevade kohta. Välja jäeti ${fmt(dropped, 0)} päevaväärtust, mis olid negatiivsed või ebausutavalt suured.</p>
        <p><b>Piirangud:</b> mõõtmised algavad siin 2012. aastal, seega pikaajalist muutust ega haruldaste üleujutuste sagedust hinnata ei saa. Jaamad on valitud mõõterea pikkuse järgi ega esinda kõiki jõgesid. Paisude ja järvede mõju ei ole eraldatud. Ühikud (m³/s ja °C) on eeldatud.</p></div>`;
    },
  };
  return builders;
});
