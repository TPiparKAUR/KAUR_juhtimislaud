/* Renders the air-emission and energy analysis from data/airenergy.json into [data-airenergy] hosts. */
window.KaurCharts.mount('airenergy', (d) => {
  'use strict';
  const C = window.KaurCharts, { fmt } = C;
  const years = d.meta.years, first = years[0], last = years[years.length - 1];
  const tot = (rows, grp, y) => rows.filter((r) => r.aine_stat_grupp === grp && r.aruanne_aasta === y).reduce((a, r) => a + r.tonnes, 0);
  const reports = (y) => (d.coverage.find((r) => r.aruanne_aasta === y) || {}).reports;
  /* A change between the first and last year is stated only when a similar number of reports name the
     substance and the result holds without rows that repeat the same key. */
  const change = (g) => {
    const row = (rows, y) => rows.find((r) => r.aine_stat_grupp === g && r.aruanne_aasta === y);
    const [a, b] = [first, last].map((y) => row(d.pollutants, y)), [s, t] = [first, last].map((y) => row(d.sensitivity, y));
    if (!a || !b || !s || !t) return null;
    const all = b.tonnes / a.tonnes - 1, once = t.first_t / s.first_t - 1, n = [a.reports, b.reports];
    return { a, b, all, once, n, sameReports: Math.max(...n) < 1.5 * Math.min(...n), robust: Math.abs(all - once) < 0.15 };
  };
  const signed = (v) => `${C.sgn(100 * v, 0)}%`;
  const share = (v) => `${fmt(100 * v, 0)}%`;
  const fossil = () => {
    const a = tot(d.co2, 'CO2', first), b = tot(d.co2, 'CO2', last), later = years.slice(1).map((y) => [y, tot(d.co2, 'CO2', y)]).sort((x, y) => y[1] - x[1])[0];
    const back = later && later[0] !== last && later[1] > 0.9 * a ? ` Langus ei olnud ühtlane: ${later[0]}. aastal oli heide ${fmt(later[1] / 1e6, 1)} Mt.` : '';
    return `Käitiste fossiilne CO₂ heide ${C.moved(a, b)} ${fmt(a / 1e6, 1)} miljonilt tonnilt (${first}) ${fmt(b / 1e6, 1)} miljonile (${last}).${back}`;
  };

  const builders = {
    findings(host) {
      const li = [`<li><b>Mida see on:</b> käitajate aastaaruanded (${first}–${last}), mitte riigi koguheide. Siin on ainult käitised, kes peavad õhuheidet aruandes esitama. Aruandeid oli ${fmt(reports(first), 0)} (${first}) ja ${fmt(reports(last), 0)} (${last}).</li>`,
        `<li><b>Fossiilne CO₂:</b> ${fossil()}</li>`];
      const k = d.concentration.CO2.find((r) => r.aruanne_aasta === last);
      if (k && k.reports > 10) li.push(`<li><b>Vähesed otsustavad:</b> kümme suurimat aruannet ${fmt(k.reports, 0)}-st andsid ${last}. aastal ${share(k.top10_share)} fossiilsest CO₂-st. Muutused sõltuvad seega üksikutest suurkäitistest.</li>`);
      const known = [['SO2', 'vääveldioksiid'], ['NO2', 'lämmastikoksiidid'], ['NH3', 'ammoniaak'], ['CO', 'vingugaas'], ['LOÜ', 'lenduvad orgaanilised ühendid'], ['PM10', 'PM10'], ['PM2,5', 'PM2,5']].map(([g, name]) => [name, change(g)]).filter(([, c]) => c);
      const good = known.filter(([, c]) => c.sameReports && c.robust), bad = known.filter((x) => !good.includes(x));
      if (good.length) li.push(`<li><b>Teised ained, ${first} → ${last}:</b> ${good.map(([name, c]) => `${name} ${signed(c.all)}`).join(', ')}.</li>`);
      if (bad.length) li.push(`<li><b>Muutust ei saa hinnata:</b> ${bad.map(([name]) => name).join(', ')}. Põhjus on aruannetes, vaata graafikut ja selle selgitust.</li>`);
      host.innerHTML = `<ul class="findings">${li.join('')}</ul>`;
    },
    co2(host) {
      C.aeCo2(host, d);
      const a = tot(d.co2, 'CO2 bio', first), b = tot(d.co2, 'CO2 bio', last);
      C.punch(host, `${fossil()}${a && b ? ` Biomassi CO₂ ${Math.abs(b / a - 1) < 0.1 ? 'püsis umbes samal tasemel' : C.moved(a, b)}.` : ''}`);
    },
    sectors(host) {
      const label = { CO2: 'fossiilsest CO₂-st', NO2: 'lämmastikoksiididest', NH3: 'ammoniaagist' };
      C.aeSectors(host, d, (g, series, ys) => {
        const at = (s, y) => s.values.get(y) || 0, sum = (y) => series.reduce((a, s) => a + at(s, y), 0), [y0, y1] = [ys[0], ys[ys.length - 1]];
        const [top, next] = series.filter((s) => s.key !== 'Muu').sort((a, b) => at(b, y1) - at(a, y1));
        if (!top || !sum(y1)) return '';
        const fall = sum(y0) - sum(y1), part = (at(top, y0) - at(top, y1)) / fall;
        return `${top.label} andis ${y1}. aastal ${share(at(top, y1) / sum(y1))} aruannete ${label[g]}${next ? `, järgmine oli ${next.label.toLowerCase()} (${share(at(next, y1) / sum(y1))})` : ''}.${fall > 0.1 * sum(y0) && part > 0.5 && part <= 1 ? ` ${top.label} andis ka ${share(part)} kogu langusest alates ${y0}. aastast.` : ''}`;
      });
    },
    pollutants(host) {
      C.aePollutants(host, d, (g, label) => {
        const c = change(g);
        if (!c) return `${label}: esimese ja viimase aasta võrdlust ei ole.`;
        if (!c.sameReports) return `${label}: heite muutust ei saa hinnata. ${first}. aastal oli aine kirjas ${fmt(c.n[0], 0)} aruandes, ${last}. aastal ${fmt(c.n[1], 0)} aruandes.`;
        if (!c.robust) return `${label}: heite muutus sõltub arvutusviisist. Kõigi ridadega on see ${signed(c.all)}, korduvate ridadeta ${signed(c.once)}.`;
        return `${label}: heide ${C.moved(c.a.tonnes, c.b.tonnes)} ${fmt(c.a.tonnes / 1e3, 1)} tuhandelt tonnilt (${first}) ${fmt(c.b.tonnes / 1e3, 1)} tuhandele (${last}), ${signed(c.all)}.`;
      });
    },
    counties(host) {
      C.aeCounties(host, d, (g) => {
        const rows = d.counties[g].filter((r) => r.aruanne_aasta === last && r.county !== 'teadmata'), all = rows.reduce((a, r) => a + r.tonnes, 0);
        const top = rows.slice().sort((a, b) => b.tonnes - a.tonnes)[0];
        return top ? `${top.county.replace(/ maakond$/, '')} maakonna käitised andsid ${last}. aastal ${share(top.tonnes / all)} aruannete ${g === 'CO2' ? 'fossiilsest CO₂-st' : 'lämmastikoksiididest'}.` : '';
      });
    },
    airmethods(host) {
      const gaps = d.sensitivity.filter((r) => r.aine_stat_grupp === 'CO2').map((r) => r.gap_share ?? 0);
      host.innerHTML = `<div class="methods"><b>Andmed ja meetod</b> <span class="review-flag">valdkonnaeksperdi ülevaatuseta</span>
        <p><b>Allikas:</b> Keskkonnaagentuuri avaandmed, käitajate õhuaruanded (KOTKAS). Kogused on käitajate esitatud: osa on mõõdetud, osa arvutatud. Analüüsitud ${d.meta.generated_utc.slice(0, 10)}.</p>
        <p><b>Arvutus:</b> kogused on teisendatud tonnideks ja liidetud. Käitisi ega ettevõtteid ei nimetata.</p>
        <p><b>Korduvad read:</b> samas aruandes võib sama allika, aine ja kütuse kohta olla mitu rida. Me ei tea, kas need on kordused või eri heited, seega on kõik alles. CO₂ summat vähendaks nende eemaldamine ${fmt(100 * Math.min(...gaps), 0)}–${fmt(100 * Math.max(...gaps), 0)}%.</p>
        <p><b>Millal muutust ei hinnata:</b> kui aine on ühel aastal kirjas vähemalt 1,5 korda rohkemates aruannetes kui teisel või kui korduvate ridade eemaldamine muudab tulemust vähemalt 15 protsendipunkti.</p>
        <p><b>Piirangud:</b> aruandjate hulk muutub ja andmeid on ainult aastatest ${first}–${last}. Heitkogustega kauplemise jaotust ei näidata, sest varasematel aastatel on see enamasti märkimata.</p></div>`;
    },
  };
  return builders;
});
