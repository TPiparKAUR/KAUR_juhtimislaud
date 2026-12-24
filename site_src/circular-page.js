/* Renders material flow, waste vs GDP and circular material use charts from data/circular.json. */
window.KaurCharts.mount('circular', (d) => {
  'use strict';
  const C = window.KaurCharts, { fmt, moved, SLOTS, GREY } = C;
  const first = (a) => a[0], last = (a) => a[a.length - 1];
  const Mt = (t) => `${fmt(t / 1e6, 1)} Mt`;
  const W = d.waste, DC = d.decoupling.years, MAT = d.materials.filter((r) => r.dmc != null), CMU = d.cmu.filter((r) => r.ee != null);
  const share = (a, b) => (b ? (100 * a) / b : null);

  const sgnp = (v) => `${v >= 0 ? '+' : '−'}${fmt(Math.abs(v), 0)}`;
  const than = (v) => `${fmt(Math.abs(v), 0)}% ${v >= 0 ? 'suurem' : 'väiksem'}`;
  const builders = {
    cfindings(host) {
      const li = [], c = last(CMU), x = last(DC), m = last(MAT);
      li.push(`<li><b>Mida see on:</b> Statistikaameti materjalikasutuse, jäätmete ja majanduse näitajad ning Eurostati ringleva materjali määr. Materjalitarbimine on Eestis kasutatud materjalide kogus (kodumaine kaevandamine ja kogumine + import − eksport).</li>`);
      li.push(`<li><b>Ringlev materjal:</b> ${fmt(c.ee, 1)}% Eesti materjalikasutusest (${c.year})${c.eu != null ? `, ELis ${fmt(c.eu, 1)}%` : ''}.</li>`);
      li.push(`<li><b>Ressursitootlikkus:</b> ${fmt(m.resource_productivity, 2)} eurot SKPd materjalikilogrammi kohta (${m.year}; ${first(MAT).year}: ${fmt(first(MAT).resource_productivity, 2)}).</li>`);
      li.push(`<li><b>Majandus ja materjal:</b> ${DC[0].year}–${x.year} muutus reaalne SKP ${sgnp(x.gdp - 100)}% ja materjalitarbimine ${sgnp(x.dmc - 100)}%.</li>`);
      host.innerHTML = `<ul class="findings">${li.join('')}</ul>`;
    },
    cdecouple(host) {
      const mk = (label, color, key) => ({ label, color, data: DC.filter((r) => r[key] != null).map((r) => ({ year: r.year, value: r[key], n: 0, extra: '' })) });
      C.lines(host, { title: 'Majandus, materjalitarbimine ja jäätmeteke', subtitle: `Indeks, ${d.decoupling.base_year} = 100.`, unit: '', dec: 0, axisDec: 0, nName: '–',
        series: [mk('Reaalne SKP', SLOTS[0], 'gdp'), mk('Materjalitarbimine', SLOTS[2], 'dmc'), mk('Jäätmeteke kokku', GREY, 'waste'), mk('Jäätmeteke ilma kaevandamise ja põletamiseta', SLOTS[1], 'waste_other')], ref: { value: 100, label: `${d.decoupling.base_year} = 100` },
        note: 'Võrdlus näitab, kas näitajad kasvavad koos, mitte põhjust. Kaevandamise ja põletamise jäätmed (peatükid 01 ja 10) sõltuvad põlevkivi mahust.' });
      const x = last(DC);
      /* The waste series starts at its own minimum, so growth since the base year overstates the trend. */
      const wo = DC.filter((r) => r.waste_other != null), wv = wo.map((r) => r.waste_other), alt = wo.find((r) => r.year === d.decoupling.base_year + 2);
      const gr = (k) => sgnp(100 * (x[k] / alt[k] - 1));
      const wasteTxt = `Muu jäätmeteke on kõikunud ${fmt(Math.min(...wv), 0)}–${fmt(Math.max(...wv), 0)} vahel${alt ? ` ja võrdlus sõltub algusaastast (${alt.year}. aastast: SKP ${gr('gdp')}%, need jäätmed ${gr('waste_other')}%)` : ''}`;
      C.punch(host, `${x.year}. aastal oli reaalne SKP ${d.decoupling.base_year}. aastaga võrreldes ${than(x.gdp - 100)} ja materjalitarbimine ${than(x.dmc - 100)}. ${wasteTxt}.`);
    },
    crecovery(host) {
      // Years whose treated total is far from recovery + disposal are not internally consistent.
      const okYear = (r) => !(r.treated > 0) || Math.abs(r.treated / (r.recovery + r.disposal) - 1) < 0.1;
      const skipped = W.filter((r) => !okYear(r)).map((r) => r.year);
      const pts = (f) => W.filter(okYear).map((r) => { const o = f(r); return o ? { year: r.year, value: o[0], n: 0, extra: o[1] } : null; }).filter(Boolean);
      const out = (r, o) => r.treated - o.treated + r.landfilled - o.landfilled; // outflow: treated in company + landfilled
      const other = pts((r) => { const m = { treated: r.treated_mining_energy, landfilled: r.landfilled_mining_energy }, t = out(r, m); return t > 0 ? [(100 * (r.recovery - r.recovery_mining_energy)) / t, `ilma 01 ja 10: taaskasutatud ${Mt(r.recovery - r.recovery_mining_energy)}, väljaminek ${Mt(t)}`] : null; });
      const lf = pts((r) => { const m = { treated: r.treated_mining_energy, landfilled: r.landfilled_mining_energy }, t = out(r, m); return t > 0 ? [(100 * (r.landfilled - r.landfilled_mining_energy)) / t, `ilma 01 ja 10: ladestatud ${Mt(r.landfilled - r.landfilled_mining_energy)}, väljaminek ${Mt(t)}`] : null; });
      C.lines(host, { title: 'Taaskasutus ja ladestamine ilma kaevandamise ja põletamiseta', subtitle: '% töödeldud ja prügilasse ladestatud jäätmetest, ilma peatükkideta 01 ja 10.', unit: '%', dec: 0, axisDec: 0, nName: '–',
        series: [{ label: 'Taaskasutatud', color: SLOTS[2], data: other }, { label: 'Prügilasse ladestatud', color: SLOTS[1], data: lf }],
        note: 'Taaskasutamine hõlmab ka energiaks põletamist ja varasemate aastate jäätmeid, seega ei ole see ELi ringlussevõtu määr. Eksporditud jäätmed ei ole arvutuses sees.' + (skipped.length ? ` Välja on jäetud ${skipped.join(', ')}: töödeldud kogus ei võrdu taaskasutuse ja kõrvaldamise summaga.` : '') });
      const o = last(other), p0 = first(other), l = last(lf);
      C.punch(host, `Kui kaevandamine ja põletamine välja jätta, ${moved(p0.value, o.value)} taaskasutatud jäätmete osa ${fmt(p0.value, 0)}%-lt (${p0.year}) ${fmt(o.value, 0)}%-ni (${o.year}). Prügilasse ladestatud osa ${moved(first(lf).value, l.value)} ${fmt(first(lf).value, 0)}%-lt ${fmt(l.value, 0)}%-ni.`);
    },
    cmat(host) {
      const rp = MAT.filter((r) => r.resource_productivity != null).map((r) => ({ year: r.year, value: r.resource_productivity, n: r.dmc / 1000, extra: `materjalitarbimine ${fmt(r.dmc / 1000, 1)} Mt` }));
      if (!rp.length) return;
      C.lines(host, { title: 'Ressursitootlikkus', subtitle: 'SKP eurodes ühe kasutatud materjalikilogrammi kohta.', unit: '€/kg', dec: 2, axisDec: 1, nName: 'materjalitarbimine, Mt', series: [{ label: 'Ressursitootlikkus', color: SLOTS[0], data: rp }],
        note: 'Suurem arv on parem: sama materjalikogusega luuakse rohkem väärtust. Tulemust mõjutavad tugevalt põlevkivi ja ehitusmaterjalide kogused. SKP hinnabaas on tabelis nimetamata (kinnitamata).' });
      const a = first(rp), b = last(rp);
      C.punch(host, `Ressursitootlikkus ${moved(a.value, b.value)} ${fmt(a.value, 2)} eurolt (${a.year}) ${fmt(b.value, 2)} euroni kilogrammi kohta (${b.year}). Materjalitarbimine ${moved(a.n, b.n)} samal ajal ${fmt(a.n, 1)} miljonilt tonnilt ${fmt(b.n, 1)} miljoni tonnini.`);
    },
    ccmu(host) {
      const ee = CMU.map((r) => ({ year: r.year, value: r.ee, n: 0, extra: '' })), eu = d.cmu.filter((r) => r.eu != null).map((r) => ({ year: r.year, value: r.eu, n: 0, extra: '' }));
      C.lines(host, { title: 'Ringleva materjali määr', subtitle: 'Ringleva materjali osakaal kogu materjalikasutusest, % (Eurostat, cei_srm030).', unit: '%', dec: 1, axisDec: 0, nName: '–', series: [{ label: 'Eesti', color: SLOTS[1], data: ee }, { label: 'EL27', color: GREY, data: eu }],
        note: 'Eurostati arvutatud näitaja: ringlusse võetud materjali osa kogu materjalikasutusest. See ei ole sama mis jäätmete taaskasutuse osakaal.' });
      const l = last(CMU), el = last(d.cmu.filter((r) => r.eu != null));
      C.punch(host, `Ringlusse võetud materjali osa Eesti materjalikasutuses ${moved(first(CMU).ee, l.ee)} ${fmt(first(CMU).ee, 1)}%-lt (${first(CMU).year}) ${fmt(l.ee, 1)}%-ni (${l.year}). ELis oli see ${fmt(el.eu, 1)}% (${el.year}).`);
    },
    cactivity(host) {
      const a = last(d.activity), rows = [...a.activities].sort((x, y) => y.value - x.value).slice(0, 9).map((r) => ({ name: r.name.replace(/^\.+/, ''), value: r.value / 1e6, note: `${fmt(share(r.value, a.total), 0)}% jäätmetekkest` }));
      C.natureBars(host, { rows, unit: 'Mt', fmt: (v) => fmt(v, 2), title: `Jäätmeteke tegevusala järgi (${a.year})`, subtitle: 'Üheksa suurimat tegevusala, Mt.', color: SLOTS[2],
        note: 'Andmed avaldatakse üle aasta. Jäätmekäitluse all on ka jäätmete töötlemisel tekkinud uued jäätmed.' });
      const t = rows[0];
      C.punch(host, `${a.year}. aastal tekkis kõige rohkem jäätmeid tegevusalal „${t.name.toLowerCase()}“: ${fmt(t.value, 1)} Mt ehk ${t.note}.`);
    },
    cmethods(host) {
      host.innerHTML = `<div class="methods"><b>Andmed ja meetod</b> <span class="review-flag">valdkonnaekspert ülevaatamata</span>
        <p><b>Allikas:</b> Statistikaamet (tabelid KK99, KK610, KK068, RAA0012) ja Eurostat (cei_srm030). Need on ametlik statistika, mitte Keskkonnaagentuuri mõõtmised. Analüüsitud ${d.meta.generated_utc.slice(0, 10).split('-').reverse().join('.')}.</p>
        <p><b>Arvutus:</b> SKP on püsivhindades (2020). Ringleva materjali määra on arvutanud Eurostat. Taaskasutuse ja ladestamise osakaal on arvutatud siin Statistikaameti tabelist.</p>
        <p><b>Piirangud:</b> jäätmete tabelis ühikut ei ole. Tonn on kontrollitud: jäätmeteke on sama mis Keskkonnaagentuuri keskkonnaülevaates (2024: 14,59 mln t). Majanduse ja jäätmete võrdlus ei näita põhjust.</p></div>`;
    },
  };
  return builders;
});
