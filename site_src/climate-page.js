/* Renders the climate analysis from data/climate.json into [data-climate] containers. */
window.KaurCharts.mount('climate', (d) => {
  'use strict';
  const C = window.KaurCharts, { fmt, sgn } = C;
  const T = d.temperature, P = d.precipitation, A = T.annual, stName = Object.fromEntries(d.stations.map((s) => [s.code, s.name]));
  const excl0 = (t) => t && t.lo !== null && (t.lo > 0 || t.hi < 0);
  const range = (t, dec) => `95% vahemik ${fmt(t.lo, dec)} … ${fmt(t.hi, dec)}`;
  const last = (a) => a[a.length - 1];
  const seasonNames = { DJF: 'Talv (dets–veebr)', MAM: 'Kevad (märts–mai)', JJA: 'Suvi (juuni–aug)', SON: 'Sügis (sept–nov)' };
  const stationTrends = T.station_trends.map((s) => ({ ...s, name: stName[s.code] })).filter((s) => s.slope_per_decade !== null).sort((a, b) => a.slope_per_decade - b.slope_per_decade);
  const nPos = stationTrends.filter((s) => s.lo > 0).length;
  const top = A.top_years.slice(0, 3);

  const MONTHS = ['jaanuar', 'veebruar', 'märts', 'aprill', 'mai', 'juuni', 'juuli', 'august', 'september', 'oktoober', 'november', 'detsember'];
  const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} ja ${last(a)}` : a.join(''));
  const season = (k) => seasonNames[k].split(' ')[0].toLowerCase();
  const seasonsWhere = (blocks, ok) => Object.entries(blocks).filter(([, b]) => ok(b.trend)).map(([k]) => season(k));
  const cap = (t) => t[0].toUpperCase() + t.slice(1);
  const span = `${A.years[0]}–${last(A.years)}`;
  const forestItems = [{ label: 'Aasta', t: A.trend, strong: true }, ...Object.entries(T.seasonal).map(([k, b]) => ({ label: seasonNames[k].split(' ')[0], t: b.trend }))];

  const builders = {
    kpis(host) {
      const fd = d.extremes.FD;
      host.innerHTML = `<div class="kpis">
        <div class="kpi"><b>${sgn(A.trend.slope_per_decade, 2)} °C</b><span>on aasta keskmine temperatuur muutunud iga kümne aastaga, ${span}<br>${range(A.trend, 2)}</span></div>
        <div class="kpi"><b>${top.map((t) => t[0]).join(', ')}</b><span>kõige soojemad aastad: ${top.map((t) => sgn(t[1], 1)).join(', ')} °C võrreldes 1991.–2020. aasta keskmisega</span></div>
        <div class="kpi"><b>${nPos}/${stationTrends.length}</b><span>mõõtejaama, kus soojenemine on kindel</span></div>
        ${fd && fd.trend && fd.trend.slope_per_decade !== null ? `<div class="kpi"><b>${sgn(fd.trend.slope_per_decade, 1)} päeva</b><span>on iga kümne aastaga muutunud külmapäevade arv (öösel alla 0 °C)<br>${range(fd.trend, 1)}</span></div>` : ''}
      </div>`;
    },
    annual(host) {
      C.annualBars(host, A, { title: 'Aasta keskmine õhutemperatuur', subtitle: `Erinevus 1991.–2020. aasta keskmisest, °C; mõõtejaamade keskmine ${span}.`, unit: '°C', valueHead: 'Erinevus °C', dec: 1, posLabel: 'Soojem kui 1991–2020', negLabel: 'Külmem kui 1991–2020', note: `${T.n_stations_with_normal} mõõtejaama. Kriips tulbal näitab jaamade erinevust, mitte mõõtmisviga.` });
      C.punch(host, `Eestis on läinud ${A.trend.slope_per_decade > 0 ? 'soojemaks' : 'külmemaks'} ${fmt(Math.abs(A.trend.slope_per_decade), 1)} °C iga kümne aastaga. Kõige soojemad aastad olid ${list(top.map((t) => t[0]).sort())}.`);
    },
    forest(host) {
      C.forest(host, forestItems, { title: 'Soojenemine aastaaegade kaupa', subtitle: `Muutus kümne aasta kohta, °C, ${span}. Joon on 95% vahemik.`, unit: '°C / 10 a', dec: 2, note: 'Kui joon ulatub üle nulli, ei saa muutuses kindel olla. See ei tähenda, et muutust ei ole: aastad on lihtsalt väga erinevad, eriti talvel.' });
      const sure = seasonsWhere(T.seasonal, excl0), rest = seasonsWhere(T.seasonal, (t) => !excl0(t));
      C.punch(host, sure.length ? `Kindlalt on soojenenud ${list(sure)}.${rest.length ? ` ${cap(list(rest))} kõiguvad aastati nii palju, et kindlat muutust ei näe.` : ''}` : 'Ühegi aastaaja soojenemine ei ole kindel.');
    },
    grid(host) {
      C.heatGrid(host, T.monthly_grid, { title: 'Soojad ja külmad kuud', subtitle: 'Kuu keskmise temperatuuri erinevus sama kuu 1991.–2020. aasta keskmisest, °C.', limit: 5, note: 'Lahter on vähemalt viie mõõtejaama keskmine. Üle 5 °C erinevused on sama värvi kui 5 °C.' });
      const cells = T.monthly_grid.cells, y0 = T.monthly_grid.years[0];
      const y1 = last(T.monthly_grid.years.filter((y) => cells.filter((c) => c[0] === y && c[2] != null).length === 12)); // last full year
      const avg = (m, a, z) => { const v = cells.filter((c) => c[1] === m && c[0] >= a && c[0] <= z).map((c) => c[2]); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; };
      const diffs = MONTHS.map((nm, i) => ({ nm, v: avg(i + 1, y1 - 14, y1) - avg(i + 1, y0, y0 + 14) })).filter((x) => Number.isFinite(x.v)).sort((a, b) => b.v - a.v);
      if (diffs.length) C.punch(host, `Kõige rohkem on soojenenud ${diffs[0].nm} (${sgn(diffs[0].v, 1)} °C), kõige vähem on muutunud ${diffs.reduce((a, x) => (Math.abs(x.v) < Math.abs(a.v) ? x : a)).nm}: ${y0}–${y0 + 14} ja ${y1 - 14}–${y1} keskmiste võrdlus.`);
    },
    stations(host) {
      C.stationDots(host, stationTrends, A.trend, { title: 'Soojenemine mõõtejaamades', subtitle: `Aasta keskmise temperatuuri muutus kümne aasta kohta, °C, ${span}.`, note: 'Näidatud on jaamad, millel on aastatest 1991–2020 andmeid vähemalt 25 aasta kohta.' });
      const [slow, fast] = [stationTrends[0], last(stationTrends)], all = nPos === stationTrends.length;
      C.punch(host, `${all ? `Soojenenud on kogu Eestis: muutus on kindel kõigis ${nPos} mõõtejaamas` : `Soojenemine on kindel ${nPos} mõõtejaamas ${stationTrends.length}-st`}, ${fmt(slow.slope_per_decade, 1)}–${fmt(fast.slope_per_decade, 1)} °C kümne aastaga.`);
    },
    precip(host) {
      if (!P) return;
      C.annualBars(host, P.annual, { wet: true, title: 'Aasta sademed', subtitle: 'Protsendina 1991.–2020. aasta keskmisest; mõõtejaamade keskmine.', unit: '%', valueHead: '% keskmisest', dec: 0, baseline: 100, tipOffset: 0, posLabel: 'Sajusem kui 1991–2020', negLabel: 'Kuivem kui 1991–2020', height: 260, note: `Muutus kümne aasta kohta on ${sgn(P.annual.trend.slope_per_decade, 1)} protsendipunkti (${range(P.annual.trend, 1)}). Tuule ja lume tõttu jääb osa sademetest mõõtmata, seega on aastate võrdlus kindlam kui kogus ise.` });
      const sure = seasonsWhere(P.seasonal, excl0), y = excl0(P.annual.trend);
      C.punch(host, y ? `Aasta sademete hulk on ${span} ${P.annual.trend.slope_per_decade > 0 ? 'kasvanud' : 'vähenenud'}.`
        : `Sademete hulk kõigub aastati, kuid kindlat muutust ${span} ei ole${sure.length ? `; aastaaegadest on muutunud ${list(sure)}` : ', ka mitte ühelgi aastaajal'}.`);
    },
    extremes(host) {
      const E = d.extremes, defs = [
        ['FD', 'Külmapäevad', 'Külmapäevi', 'päeva', 1, 'Päevi aastas, mil temperatuur langes alla 0 °C.'],
        ['SU25', 'Suvepäevad', 'Suvepäevi', 'päeva', 1, 'Päevi aastas, mil sooja oli vähemalt 25 °C.'],
        ['HD30', 'Kuumapäevad', 'Kuumapäevi', 'päeva', 1, 'Päevi aastas, mil sooja oli vähemalt 30 °C.'],
        ['Rx1day', 'Aasta suurim ööpäevane sadu', '', 'mm', 0, 'Kõige sajusema ööpäeva sademed, mm.'],
      ];
      host.innerHTML = '<div class="panels"></div>';
      const grid = host.firstChild;
      for (const [k, title, many, unit, dec, subtitle] of defs) {
        if (!E[k] || !E[k].aasta) continue;
        const div = document.createElement('div'), t = E[k].trend, recent = E[k].mean.slice(-10), avg = recent.reduce((a, v) => a + v, 0) / recent.length;
        grid.appendChild(div);
        const known = t && t.slope_per_decade !== null;
        C.indexPanel(div, E[k], { title, unit, dec, subtitle: `${subtitle} Joon on mõõtejaamade keskmine.`, note: known ? `Muutus kümne aasta kohta: ${sgn(t.slope_per_decade, k === 'HD30' ? 2 : 1)} ${unit} (${range(t, k === 'HD30' ? 2 : 1)}).` : undefined });
        const amount = many ? `${many} on viimasel kümnel aastal olnud keskmiselt ${fmt(avg, 0)} aastas` : `Aasta tugevaim sadu on viimasel kümnel aastal olnud keskmiselt ${fmt(avg, 0)} mm ööpäevas`;
        C.punch(div, known && excl0(t) && many
          ? `${many} jääb iga kümne aastaga umbes ${fmt(Math.abs(t.slope_per_decade), 0)} võrra ${t.slope_per_decade < 0 ? 'vähemaks' : 'rohkemaks'}.`
          : `${amount}; kindlat muutust ei ole.`);
      }
    },
    findings(host) {
      const li = [], fd = d.extremes.FD, sure = seasonsWhere(T.seasonal, excl0);
      li.push(`<li><b>Temperatuur:</b> aasta keskmine on ${span} ${A.trend.slope_per_decade > 0 ? 'tõusnud' : 'langenud'} ${fmt(Math.abs(A.trend.slope_per_decade), 2)} °C iga kümne aastaga (${range(A.trend, 2)}).${sure.length ? ` Aastaaegadest on kindlalt soojenenud ${list(sure)}.` : ''}</li>`);
      if (fd && fd.trend && excl0(fd.trend)) li.push(`<li><b>Külmapäevad:</b> neid on iga kümne aastaga umbes ${fmt(Math.abs(fd.trend.slope_per_decade), 0)} võrra ${fd.trend.slope_per_decade < 0 ? 'vähem' : 'rohkem'}.</li>`);
      if (P) li.push(`<li><b>Sademed:</b> ${excl0(P.annual.trend) ? 'aasta sademete hulk on muutunud' : 'kindlat muutust ei ole'}.</li>`);
      li.push('<li><b>Mida tähendab „kindel“:</b> muutuse 95% vahemik ei ulatu üle nulli. Kõik arvud on mõõtmised, mitte tuleviku prognoos.</li>');
      host.innerHTML = `<ul class="findings">${li.join('')}</ul>`;
    },
    methods(host) {
      const start = {};
      for (const [code, yr] of d.completeness.cells) start[code] = Math.min(start[code] ?? 9999, yr);
      const late = Object.values(start).filter((y) => y > d.completeness.years[0]).length, l20 = T.robustness && T.robustness.last_20_years;
      host.innerHTML = `<div class="methods"><b>Andmed ja meetod</b> <span class="review-flag">valdkonnaeksperdi ülevaatuseta</span>
        <p><b>Andmed:</b> Keskkonnaagentuuri avaandmed, ilmajaamade mõõtmiste kuu- ja päevakoondid. Kuud ja päevad on UTC aja järgi.</p>
        <p><b>Võrdlusalus:</b> 1991.–2020. aasta keskmine igas jaamas eraldi. Eesti arv on jaamade lihtne keskmine, arvestamata, kui suurt ala jaam esindab.</p>
        <p><b>Muutuse arvutus:</b> aastapaaride muutuste mediaan (Theili–Seni meetod). 95% vahemik on saadud korduva valikuga kolme aasta plokkidest.</p>
        <p><b>Mõõtejaamad:</b> ${late} jaama ${Object.keys(start).length}-st alustas pärast ${d.completeness.years[0]}. aastat. Et see tulemust ei moonutaks, võrdleme iga jaama tema enda keskmisega.</p>
        <p><b>Piirangud:</b> andmed algavad 1991. aastast, seega saja aasta muutust siit ei näe. Jaamade kolimist ja seadmete vahetust ei ole arvestatud.${l20 && l20.slope_per_decade !== null ? ' Viimase 20 aasta põhjal ei saa öelda, kas soojenemine on kiirenenud.' : ''} Andmed on koondatud ${d.meta.generated_utc.slice(0, 10)}.</p></div>`;
    },
  };
  return builders;
});
