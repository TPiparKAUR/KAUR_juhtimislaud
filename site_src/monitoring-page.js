/* Renders monitoring coverage and tree-crown condition from data/monitoring.json. */
window.KaurCharts.mount('monitoring', (d) => {
  'use strict';
  const C = window.KaurCharts, { fmt, SLOTS } = C;
  const { el, frame, responsive, niceTicks, hover, axisY } = C.kit;
  const cr = d.crown, cov = d.coverage;
  const maxY = +d.meta.generated_utc.slice(0, 4) - 1; // the running year is incomplete
  const MINN = 30; // fewer samples per year are not shown
  const MINST = 3; // years with fewer stations are not shown (min and max would be single stations)
  const NAMES = { 'harilik mänd': 'Harilik mänd', 'harilik kuusk': 'Harilik kuusk', arukask: 'Arukask' };
  const COLS = [SLOTS[1], SLOTS[2], SLOTS[0]];
  const pctv = (v) => `${fmt(100 * v, 0)}%`;
  const sgn = (v, n = 0) => `${v >= 0 ? '+' : '−'}${fmt(Math.abs(v), n)}`;
  const first = (a) => a[0], last = (a) => a[a.length - 1];

  const lines = C.lines;
  /* Mehlich III extracts only the plant-available part; a median over it and total content has no meaning. */
  const mixedExtraction = (ind) => { const ms = (ind.methods || []).map((m) => m.analyys_meetod_nimi || ''); return ms.some((m) => m.includes('Mehlich')) && ms.some((m) => m && !m.includes('Mehlich')); };
  const mean = (rows, f) => rows.reduce((a, r) => a + f(r), 0) / rows.length;
  /* First three years against the last three: a single first or last year is often an outlier. */
  const MINSITES = 15; // yearly medians from fewer sites describe single water bodies
  /* Air: years with enough stations; levels are the EU rules for daily PM10 now and from 2030. */
  const DAYS_NOW = 35, DAYS_2030 = 18;
  const airYears = (I) => I.years.filter((r) => r.year <= maxY && r.stations >= MINST);
  const airName = (n) => n.replace(/PM (?=\d)/, 'PM');
  const levelText = (v) => fmt(v, Number.isInteger(v) ? 0 : 1);
  /* Same stations when the result has them for consecutive years, otherwise three-year means of the median. */
  const airChange = (I, rows) => {
    const p = I.paired, span = (y) => y[1] - y[0] < 3;
    if (p && p.median_change_pct != null && span(p.first_years) && span(p.last_years)) {
      const c = p.median_change_pct, when = `${p.last_years.join('–')} võrreldes aastatega ${p.first_years.join('–')}`;
      return Math.abs(c) < 10 ? `Samas ${p.stations} jaamas oli tase umbes sama (${when}).` : `Samas ${p.stations} jaamas oli tase tüüpiliselt ${fmt(Math.abs(c), 0)}% ${c < 0 ? 'madalam' : 'kõrgem'} (${when}).`;
    }
    if (rows.length < 6) return '';
    const f = rows.slice(0, 3), l = rows.slice(-3), x = mean(f, (r) => r.median), y = mean(l, (r) => r.median), dec = Math.max(x, y) < 1 ? 2 : 1;
    const nums = `${fmt(x, dec)} (${f[0].year}–${last(f).year}) ja ${fmt(y, dec)} ${I.unit} (${l[0].year}–${last(l).year})`;
    return `Jaamade mediaan ${Math.abs(y / x - 1) < 0.1 ? 'püsis umbes samal tasemel' : C.moved(x, y)}: ${nums}.`;
  };
  const airMessage = (I, rows) => {
    const limit = I.limit2030, l = last(rows);
    if (!limit) return airChange(I, rows);
    const over = rows.filter((r) => r.max > limit), level = `EL-i 2030. aasta tase (${levelText(limit)} ${I.unit})`;
    const state = !over.length ? `Kõigi jaamade aastakeskmised on olnud alla EL-i 2030. aasta taseme (${levelText(limit)} ${I.unit}).`
      : last(over).year === l.year ? `${l.year}. aastal ületati vähemalt ühes jaamas ${level}.`
        : `Pärast ${last(over).year}. aastat on kõik jaamad olnud alla EL-i 2030. aasta taseme (${levelText(limit)} ${I.unit}).`;
    return `${state} ${airChange(I, rows)}`.trim();
  };
  /* Rivers: mean of the first and last three yearly medians; under 10% is called unchanged. */
  const riverChange = (w, k) => {
    const r = w.surface[k].filter((x) => x.category === 'Vooluveekogu' && x.year <= maxY && x.sites >= MINSITES), dp = k === 'tp' ? 3 : 2;
    if (r.length < 6) return '';
    const a = r.slice(0, 3), b = r.slice(-3), va = mean(a, (x) => x.median), vb = mean(b, (x) => x.median), span = (x) => `${x[0].year}–${last(x).year}`;
    const values = [`${fmt(va, dp)} mg/l (${span(a)})`, `${fmt(vb, dp)} mg/l (${span(b)})`];
    return Math.abs(vb / va - 1) < 0.1 ? `püsis umbes samal tasemel: ${values.join(' ja ')}` : `${C.moved(va, vb)}: ${values.join(' → ')}`;
  };

  const sp = (k) => cr.species[k] || [];
  const dmg = (rows) => rows.map((r) => ({ year: r.year, value: 100 * r.share_damaged, n: r.trees, plots: r.plots }));
  const extremes = (rows) => {
    const hi = rows.reduce((a, r) => (r.share_damaged > a.share_damaged ? r : a), rows[0]);
    const lo = rows.reduce((a, r) => (r.share_damaged < a.share_damaged ? r : a), rows[0]);
    return { hi, lo };
  };

  const builders = {
    mcfindings(host) {
      const all = cr.all, l = last(all), f = first(all), ex = extremes(all);
      const li = [];
      li.push(`<li><b>Mida see on:</b> riikliku metsaseire (KESE) puude võra okka-/lehekao hinnangud ${f.year}–${l.year}: ${fmt(cr.checks.rows, 0)} hinnangut, ${fmt(l.plots, 0)} prooviala (${l.year}). Hinnang on tabelis <b>klassina</b> (nt „>20-25%“), mitte arvuna; klassi esindab ülempiir. Kahjustusklassid on ICP Forests tavapärased (kinnitamata rakendus).</li>`);
      li.push(`<li><b>Kahjustunud puud (>25% okka-/lehekadu):</b> ${pctv(f.share_damaged)} (${f.year}) → ${pctv(l.share_damaged)} (${l.year}); kõrgeim ${pctv(ex.hi.share_damaged)} (${ex.hi.year}), madalaim ${pctv(ex.lo.share_damaged)} (${ex.lo.year})${l.share_damaged > ex.lo.share_damaged * 1.2 ? '; pärast madalseisu on osakaal taas tõusnud' : ''}. Osakaal on puude, mitte proovialade lõikes.</li>`);
      for (const k of Object.keys(NAMES)) { const r = sp(k); if (r.length) li.push(`<li><b>${NAMES[k]}:</b> kahjustunud puid ${pctv(first(r).share_damaged)} → ${pctv(last(r).share_damaged)} (${first(r).year}–${last(r).year}), ${fmt(last(r).trees, 0)} puud ${last(r).year}.</li>`); }
      host.innerHTML = `<ul class="findings">${li.join('')}</ul>`;
    },
    mcrown(host) {
      const series = Object.keys(NAMES).map((k, i) => ({ label: NAMES[k], color: COLS[i], data: dmg(sp(k)) }));
      lines(host, { title: 'Kahjustunud puude osakaal (üle 25% okka-/lehekadu)', subtitle: 'Hinnatud puudest, % aastas; metsaseire proovialad (aastate lõikes ei pruugi proovialade koosseis olla sama).', series,
        note: 'Okka-/lehekadu on klassina; „kahjustunud“ = ülempiir üle 25%. Osakaal on puude lõikes; puude ja proovialade arv on tabelivaates. Esimeste aastate (1993–1996) kõrge mändide osakaal võib tuleneda hindamismeetodist või proovialade koosseisust (kinnitamata).' });
      const p = sp('harilik mänd'), k = sp('harilik kuusk');
      const al = last(cr.all);
      if (!(p.length && k.length)) C.punch(host, `Kahjustunud puude osakaal oli ${al.year}. aastal ${pctv(al.share_damaged)} (${fmt(al.trees, 0)} puud, ${al.plots} prooviala); liigipõhiseid võrdlusi ei ole piisavalt andmeid.`);
      else C.punch(host, `Kahjustunud puude osakaal ${last(p).year}. aastal: harilik mänd ${pctv(last(p).share_damaged)}, harilik kuusk ${pctv(last(k).share_damaged)}; aastate vaheline muutus võib kajastada ilmastikku, kuid ka proovialade koosseisu (puid ${fmt(last(p).trees, 0)} ja ${fmt(last(k).trees, 0)}).`);
    },
    mcrownclass(host) {
      C.selectable(host, Object.keys(NAMES).map((k) => ({ value: k, text: NAMES[k] })), 'harilik mänd', 'Puuliik:', (holder, key) => {
        const rows = sp(key);
        const series = ['none', 'slight', 'moderate', 'severe'].map((c, i) => ({ key: c, label: cr.meta.class_labels[c], color: [C.PAL.CONS[1], C.PAL.CONS[2], C.PAL.CONS[3], C.PAL.CLS[5]][i], values: new Map(rows.map((r) => [String(r.year), r.trees ? (100 * r.counts[c]) / r.trees : 0])) }));
        C.stackedBars(holder, { years: rows.map((r) => String(r.year)), scale: 1, unit: '%', dec: 0, height: 300, noLabels: true, series, coverage: new Map(rows.map((r) => [String(r.year), r.trees])), title: `${NAMES[key]}: okka-/lehekao klassid`, subtitle: 'Osakaal hinnatud puudest, %; n = hinnatud puude arv.', note: 'Hindamata puud on välja jäetud; klassipiirid on ICP Forests tavapärased (kinnitamata).' });
        if (rows.length) { const a = first(rows), b = last(rows); C.punch(holder, `${NAMES[key]}: tugevalt kahjustunud või surnud puid ${fmt(100 * b.counts.severe / b.trees, 1)}% (${b.year}), mõõdukalt kahjustunud ${fmt(100 * b.counts.moderate / b.trees, 0)}%; ${a.year}. aastal vastavalt ${fmt(100 * a.counts.severe / a.trees, 1)}% ja ${fmt(100 * a.counts.moderate / a.trees, 0)}%.`); }
      });
    },
    sfindings(host) {
      const so = d.soil; if (!so) { host.innerHTML = '<p class="viz-note">Mullaseire andmeid ei ole.</p>'; return; }
      const I = so.indicators, li = [];
      li.push(`<li><b>Mida see on:</b> riikliku mullaseire (KESE) mulla (A-horisont ja muud proovid) mõõtmised alates 2002: ${fmt(so.checks.rows, 0)} väärtust ${fmt(so.checks.plots, 0)} proovialalt. Perioodid on 5-aastased ja proovialad ei ole perioodide vahel samad, seega perioodide mediaane ei tõlgendata trendina; muutust hinnatakse ainult proovialadel, mida on mõõdetud nii esimeses kui viimases perioodis (paaritatud). Normide ja sihttasemetega võrdlust ei ole tehtud.</li>`);
      const pr = (n) => I[n] && I[n].paired;
      for (const [n, u, dec] of [['pH', '', 2], ['Orgaaniline süsinik', '% KA', 2]]) {
        const p = pr(n); if (p) li.push(`<li><b>${n}:</b> samal ${fmt(p.plots, 0)} proovialal ${p.from} → ${p.to}: mediaan ${fmt(p.median_first, dec)} → ${fmt(p.median_last, dec)} ${u}; mediaanmuutus ${sgn(p.median_change, dec)}, kasvas ${fmt(100 * p.share_increased, 0)}% proovialadest.</li>`);
      }
      const metals = ['Vask', 'Tsink', 'Plii', 'Kaadmium', 'Kroom', 'Nikkel', 'Elavhõbe', 'Arseen'].filter((m) => I[m] && !mixedExtraction(I[m]));
      if (metals.length) li.push(`<li><b>Metallid (mg/kg kuivaines):</b> ${metals.map((m) => `${m.toLowerCase()} mediaan ${fmt(last(I[m].periods).median, 2)} (${last(I[m].periods).period}, ${fmt(last(I[m].periods).samples, 0)} proovi)`).join('; ')}.${I.Tsink && mixedExtraction(I.Tsink) ? ' Tsinki ei esitata, sest osa proove on määratud Mehlich III meetodiga (omastatav osa), osa kogusisaldusena.' : ''}</li>`);
      const changed = Object.keys(I).filter((n) => (I[n].methods || []).filter((m) => m.rows >= 100).length > 1);
      if (changed.length) li.push(`<li><b>Meetodimuutus:</b> näitajate ${changed.map((n) => n.toLowerCase()).join(', ')} määramismeetod on perioodide vahel muutunud (nt pH KCl-meetod → ISO 10390 2018, fosfor Egner-Riehm → Mehlich III); perioodid ei ole seetõttu otse võrreldavad ja meetodid on iga graafiku märkuses.</li>`);
      host.innerHTML = `<ul class="findings">${li.join('')}</ul>`;
    },
    sph(host) {
      const so = d.soil; if (!so || !so.indicators.pH) return;
      const pl = so.indicators.pH.periods.filter((r) => r.plots >= 20);
      const mk = (label, color, f) => ({ label, color, data: pl.map((r) => ({ year: +r.period.slice(0, 4) + 2, value: f(r), n: r.samples, extra: `${r.period}: ${fmt(r.samples, 0)} proovi, ${fmt(r.plots, 0)} prooviala` })) });
      lines(host, { title: 'Mulla pH (mullaseire)', subtitle: 'Perioodi mediaan ning 10. ja 90. protsentiil (pH ühikuta); iga punkt on 5-aastane periood.', unit: '', dec: 2, axisDec: 1, nName: 'proove', series: [mk('Mediaan', SLOTS[0], (r) => r.median), mk('10. protsentiil', SLOTS[2], (r) => r.p10), mk('90. protsentiil', SLOTS[1], (r) => r.p90)], note: `Proovialad ei ole perioodide vahel samad; pH väärtused väljaspool 2-10 on välja jäetud (andmevead). Meetodid: ${so.indicators.pH.methods.map((m) => `${m.analyys_meetod_nimi || 'märkimata'} (${m.first_year}–${m.last_year})`).join('; ')}; meetod muutus perioodide vahel.` });
      const a = first(pl), b = last(pl), p = so.indicators.pH.paired;
      C.punch(host, `Mulla pH mediaan on ${fmt(a.median, 1)} (${a.period}) ja ${fmt(b.median, 1)} (${b.period}); ${p ? `samadel ${fmt(p.plots, 0)} proovialadel on mediaanmuutus ${sgn(p.median_change, 2)} ja ${fmt(100 * p.share_increased, 0)}% proovialadel pH kasvas` : 'paaritatud võrdlust ei saa teha'}; perioodide erinevus võib tuleneda proovialade koosseisust.`);
    },
    sorg(host) {
      const so = d.soil; if (!so || !so.indicators['Orgaaniline süsinik']) return;
      const I = so.indicators['Orgaaniline süsinik'], pl = I.periods.filter((r) => r.plots >= 20);
      const mk = (label, color, f) => ({ label, color, data: pl.map((r) => ({ year: +r.period.slice(0, 4) + 2, value: f(r), n: r.samples, extra: `${r.period}: ${fmt(r.samples, 0)} proovi, ${fmt(r.plots, 0)} prooviala` })) });
      lines(host, { title: 'Mulla orgaaniline süsinik (mullaseire)', subtitle: '% kuivaines; perioodi mediaan ning 10. ja 90. protsentiil.', unit: '%', dec: 2, axisDec: 1, nName: 'proove', series: [mk('Mediaan', SLOTS[0], (r) => r.median), mk('10. protsentiil', SLOTS[2], (r) => r.p10), mk('90. protsentiil', SLOTS[1], (r) => r.p90)], note: `Proovialad ei ole perioodide vahel samad; huumus ja orgaaniline süsinik on eri näitajad. Meetodid: ${I.methods.map((m) => `${m.analyys_meetod_nimi || 'märkimata'} (${m.first_year}–${m.last_year})`).join('; ')}; meetod muutus aastate vahel.` });
      const a = first(pl), b = last(pl), p = I.paired;
      C.punch(host, `Orgaanilise süsiniku mediaan on ${fmt(a.median, 2)}% (${a.period}) ja ${fmt(b.median, 2)}% (${b.period}); ${p ? `samadel ${fmt(p.plots, 0)} proovialadel on mediaanmuutus ${sgn(p.median_change, 2)} protsendipunkti` : 'paaritatud võrdlust ei saa teha'}; erinevus perioodide vahel võib tuleneda proovialade koosseisust.`);
    },
    smetals(host) {
      const so = d.soil; if (!so) return;
      const names = ['Vask', 'Tsink', 'Plii', 'Kaadmium', 'Kroom', 'Nikkel', 'Elavhõbe', 'Arseen'].filter((m) => so.indicators[m]);
      if (!names.length) return;
      C.selectable(host, names.map((n) => ({ value: n, text: n })), names[0], 'Element:', (holder, key) => {
        const I = so.indicators[key], pl = I.periods.filter((r) => r.plots >= 20);
        if (!pl.length) { holder.innerHTML = `<p class="viz-note">${key}: ühelgi perioodil ei ole vähemalt 20 prooviala.</p>`; return; }
        const mk = (label, color, f) => ({ label, color, data: pl.map((r) => ({ year: +r.period.slice(0, 4) + 2, value: f(r), n: r.samples, extra: `${r.period}: ${fmt(r.samples, 0)} proovi, ${fmt(r.plots, 0)} prooviala, alla määramispiiri ${r.below_loq_mark}` })) });
        lines(holder, { title: `${key} mullas (mullaseire)`, subtitle: 'mg/kg kuivaines; perioodi mediaan ja 90. protsentiil.', unit: 'mg/kg', dec: 2, axisDec: 1, nName: 'proove', series: [mk('Mediaan', SLOTS[0], (r) => r.median), mk('90. protsentiil', SLOTS[1], (r) => r.p90)], note: 'Ühikud on teisendatud mg/kg kuivaines (ppm = mg/kg; µg/kg ja ppb ÷ 1000). Väärtus võib olla kogusisaldus või taimedele kättesaadav osa (meetodid: ' + (I.methods.map((m) => `${m.analyys_meetod_nimi || 'meetod märkimata'} (${m.first_year}–${m.last_year})`).join('; ') || 'ei ole märgitud') + '); fraktsioon on kinnitamata ja elementide vahel võrreldamatu. Piirväärtustega võrdlust ei ole tehtud. Proovialad ei ole perioodide vahel samad.' });
        if (pl.length) { const a = first(pl), b = last(pl), p = I.paired; C.punch(holder, `${key}: mediaan ${fmt(a.median, 2)} mg/kg (${a.period}) ja ${fmt(b.median, 2)} (${b.period}); 90. protsentiil ${fmt(b.p90, 1)}; ${p ? `samadel ${fmt(p.plots, 0)} proovialadel on mediaanmuutus ${sgn(p.median_change, 2)} mg/kg` : 'paaritatud võrdlust ei saa teha'}; piirväärtustega ei ole võrreldud.`); }
      });
    },
    smethods(host) {
      const so = d.soil; if (!so) return;
      host.innerHTML = `<div class="methods"><b>Andmed ja meetod</b> <span class="review-flag">valdkonnaekspert ülevaatamata</span>
        <p><b>Allikas ja päritolu:</b> Keskkonnaagentuuri avaandmed (keskkonnaandmed.envir.ee), keskkonnaseire tabel (KESE), mullaseire programm; mõõdetud või laboris määratud väärtused (mitte hinnangud ega mudelid).</p>
        <p><b>Tõlgendus (kinnitamata):</b> ${so.meta.interpretation.join(' ')}</p>
        <p><b>Piirangud:</b> proovialad ei ole perioodide vahel samad, proovivõtusügavus ja horisont erinevad (andmeväljad on enamasti täitmata); põllumuld ja muud mullaseire alad pole siin eristatud; metaboolsed näitajad, normid ja tõlgendus vajavad pedoloogi kinnitust. Genereeritud ${d.meta.generated_utc.slice(0, 10)} (UTC).</p></div>`;
    },
    bfindings(host) {
      const b = d.birds; if (!b) { host.innerHTML = '<p class="viz-note">Linnuloenduste andmeid ei ole.</p>'; return; }
      const c = b.composite, f = first(c), l = last(c), li = [];
      const pts = b.checks.points_per_year;
      li.push(`<li><b>Mida see on:</b> haudelinnustiku punktloenduste (KESE) esialgne koondindeks ${f.year}–${l.year}: ${fmt(b.checks.rows, 0)} rida, ${fmt(b.checks.points, 0)} loenduspunkti, ${fmt(b.species_used, 0)} liiki ${fmt(b.species_total, 0)}-st (ainult liigid, mille ahel on igal aastal kehtiv). See on lihtsustatud ahelindeks, <b>mitte</b> ametlik lindude indeks ega TRIM; punktid ei ole juhuvalim.</li>`);
      li.push(`<li><b>Koondindeks:</b> ${fmt(f.index, 0)} (${f.year}) → ${fmt(l.index, 0)} (${l.year}), 95% bootstrap-vahemik ${fmt(l.lo, 0)}–${fmt(l.hi, 0)}; loendatud punkte aastas ${fmt(Math.min(...pts), 0)}–${fmt(Math.max(...pts), 0)}.</li>`);
      const sp = b.species.filter((s) => !s.extreme), down = sp.filter((s) => s.last < 100).length;
      li.push(`<li><b>Liigid:</b> ${fmt(down, 0)} liigi indeks on lõpuaastaks alla 100 ja ${fmt(sp.length - down, 0)} üle 100 (esimene aasta = 100); üksikliikide vahemikke ei ole näidatud. Välja on jäetud ${fmt(b.species_extreme, 0)} liiki, mille ahel läheb üle 10-kordse tõusu või languse (tõenäoline loendusmeetodi või punktide koosseisu artefakt); kõik kehtiva ahelaga liigid (${fmt(b.species_all_chain, 0)}) annaksid lõpuaastaks koondindeksi ${fmt(last(b.composite_all_chain_species).index, 0)}.</li>`);
      host.innerHTML = `<ul class="findings">${li.join('')}</ul>`;
    },
    bindex(host) {
      const b = d.birds; if (!b) return;
      const c = b.composite.filter((r) => r.year <= maxY);
      const mk = (label, color, f) => ({ label, color, data: c.map((r, i) => ({ year: r.year, value: f(r), n: b.points_per_link[Math.max(0, i - 1)] || 0, extra: `${fmt(b.checks.points_per_year[b.years.indexOf(r.year)], 0)} punkti` })) });
      lines(host, { title: 'Haudelinnustiku koondindeks (esialgne)', subtitle: 'Liikide geomeetriline keskmine, esimene aasta = 100; keskmine ning 95% bootstrap-vahemiku piirid.', unit: '', dec: 0, axisDec: 0, nName: 'punkti (lüli)', series: [mk('Koondindeks', SLOTS[0], (r) => r.index), mk('Alumine 95%', SLOTS[2], (r) => r.lo), mk('Ülemine 95%', SLOTS[1], (r) => r.hi)],
        ref: { value: 100, label: 'esimene aasta = 100' }, note: `Lihtsustatud ahelindeks (mitte TRIM): järjestikuste aastate paarisummad samades punktides; ${fmt(b.species_used, 0)} liiki (${fmt(b.species_extreme, 0)} äärmusliku ahelaga liiki on välja jäetud). Seirevõrgu punktid ei ole Eesti juhuvalim ega elupaikade kaupa kaalutud; meetodimuutused ja loendajate vahetused ei ole nähtavad. Vahemik arvestab ainult punktide valimit.` });
      const f = first(c), l = last(c);
      C.punch(host, `Haudelinnustiku punktloenduste koondindeks on ${fmt(l.index, 0)} (${l.year}; ${f.year} = 100), 95% bootstrap-vahemik ${fmt(l.lo, 0)}–${fmt(l.hi, 0)}; ${l.lo > 100 ? 'vahemik jääb üle 100, ' : l.hi < 100 ? 'vahemik jääb alla 100, ' : 'vahemik sisaldab 100, '}kuid punktid ei ole juhuvalim ja indeks on esialgne.`);
    },
    bspecies(host) {
      const b = d.birds; if (!b || !b.species.length) return;
      const sp = b.species.filter((s) => !s.extreme), pick = [...sp.slice(0, 8), ...sp.slice(-8)];
      C.natureBars(host, { rows: pick.map((s) => ({ name: s.name, value: s.last, note: `${fmt(s.pairs_total, 0)} paari kokku` })), unit: 'indeks', fmt: (v) => fmt(v, 0), title: `Liigid indeksi lõpuaastal (esimene aasta = 100): 8 madalaimat ja 8 kõrgeimat`, subtitle: `${fmt(sp.length, 0)} liigist, mille ahel on kehtiv; liigi indeks lõpuaastal.`, color: SLOTS[3],
        note: 'Üksikliigi indeksil ei ole usaldusvahemikku näidatud; väikese arvukusega liikide indeks kõigub tugevalt. Tulemus ei ole kaitsestaatuse ega Punase nimestiku hinnang.' });
      const up = sp.filter((s) => s.last > 100).length;
      C.punch(host, `${fmt(up, 0)} liiki ${fmt(sp.length, 0)}-st on lõpuaastaks üle algaasta taseme ja ${fmt(sp.length - up, 0)} sellel või madalamal; kõrgeim liik on ${sp[sp.length - 1].name} (${fmt(sp[sp.length - 1].last, 0)}), madalaim ${sp[0].name} (${fmt(sp[0].last, 0)}).`);
    },
    pfindings(host) {
      const p = d.predators; if (!p) { host.innerHTML = '<p class="viz-note">Suurkiskjate vaatluste andmeid ei ole.</p>'; return; }
      const li = [];
      li.push(`<li><b>Mida see on:</b> jahipiirkondade vaatlusaruanded ja piirkondlikud hinnangud hundi, pruunkaru ja ilvese kohta (KESE, ${fmt(p.checks.rows, 0)} rida, ${fmt(p.checks.districts, 0)} jahipiirkonda). Need on vaatlusaruanded, <b>mitte loendus</b>.</li>`);
      for (const k of Object.keys(p.species)) {
        const S = p.species[k], e = S.effort.filter((r) => r.year <= maxY), big = e.filter((r) => r.districts >= 20), l = last(e);
        li.push(`<li><b>${S.label}:</b> ${big.length ? `vähemalt 20 aruandvat piirkonda ${fmt(big.length, 0)} aastal (${first(big).year}–${last(big).year}); ` : 'ühelgi aastal ei ole vähemalt 20 aruandvat piirkonda; '}viimane aasta ${l.year}: ${fmt(l.districts, 0)} piirkonda, ${fmt(l.observations, 0)} vaatlust.</li>`);
      }
      li.push('<li><b>Järeldus:</b> aruandluse struktuur muutub aastate vahel nii tugevalt (aruandvate piirkondade arv kukub ühe liigi puhul sadadest üheni, samal ajal kui vaatluste arv kasvab), et selle andmestiku põhjal ei saa arvukust ega trendi hinnata; arvukuse hindamiseks on vaja ametlikku meetodit ja eksperdi kinnitust.</li>');
      host.innerHTML = `<ul class="findings">${li.join('')}</ul>`;
    },
    peffort(host) {
      const p = d.predators; if (!p) return;
      const ks = Object.keys(p.species);
      const series = ks.map((k, i) => ({ label: p.species[k].label, color: COLS[i % COLS.length], data: p.species[k].effort.filter((r) => r.year <= maxY).map((r) => ({ year: r.year, value: r.districts, n: r.observations, extra: `${fmt(r.districts, 0)} piirkonda, ${fmt(r.observations, 0)} vaatlust` })) }));
      lines(host, { title: 'Aruandvad jahipiirkonnad aastas', subtitle: 'Piirkondi, millest on vähemalt üks vaatlus („Liigi isendite arv“); tooltipis vaatluste arv.', unit: '', dec: 0, axisDec: 0, nName: 'vaatlust', series,
        note: 'Aruandluse struktuur (mitte arvukus): aruandvate piirkondade arv kõigub liigiti ja aastati suuresti ning vaatluste arv ei ole võrreldav. Põhjus (seire laienemine, aruandluse muutus, sisestuskorraldus) ei ole andmetest nähtav; seetõttu ei näidata vaatluste summat ega indeksit.' });
      const mx = ks.map((k) => ({ k, r: p.species[k].effort.filter((r) => r.year <= maxY).reduce((a, r) => (r.districts > a.districts ? r : a), { districts: 0 }) }));
      const k0 = ks.reduce((a, k) => { const e = p.species[k].effort.filter((r) => r.year <= maxY), l = last(e), m = Math.max(...e.map((r) => r.districts)); return l.districts < m / 10 ? k : a; }, ks[0]);
      const e0 = p.species[k0].effort.filter((r) => r.year <= maxY), l0 = last(e0), m0 = e0.reduce((a, r) => (r.districts > a.districts ? r : a), e0[0]);
      C.punch(host, `${p.species[k0].label}: aruandvaid piirkondi oli ${fmt(m0.districts, 0)} (${m0.year}) ja ${fmt(l0.districts, 0)} (${l0.year}), samal ajal vaatlusi ${fmt(m0.observations, 0)} ja ${fmt(l0.observations, 0)}; aruandluse struktuur muutub nii, et vaatluste summa ei näita arvukust (suurim piirkondade arv: ${mx.map((x) => `${p.species[x.k].label.toLowerCase()} ${fmt(x.r.districts, 0)}`).join(', ')}).`);
    },
    pmethods(host) {
      const p = d.predators; if (!p) return;
      host.innerHTML = `<div class="methods"><b>Andmed ja meetod</b> <span class="review-flag">valdkonnaekspert ülevaatamata</span>
        <p><b>Allikas ja päritolu:</b> Keskkonnaagentuuri avaandmed (keskkonnaandmed.envir.ee), keskkonnaseire tabel (KESE), hundi-, karu- ja ilvesevaatlused jahipiirkondades; vaatlusaruanded ja piirkondlikud hinnangud (mitte mudelid).</p>
        <p><b>Tõlgendus (kinnitamata):</b> ${p.meta.interpretation.join(' ')}</p>
        <p><b>Piirangud:</b> arvukuse hinnangut ega trendi ei ole arvutatud; selleks on vaja ametlikku meetodit ja eksperdi kinnitust. Genereeritud ${d.meta.generated_utc.slice(0, 10)} (UTC).</p></div>`;
    },
    afindings(host) {
      const a = d.air; if (!a) { host.innerHTML = '<p class="viz-note">Välisõhu seire andmeid ei ole.</p>'; return; }
      const li = [`<li><b>Mida see on:</b> riikliku õhuseire mõõtmised ${fmt(a.checks.stations, 0)} jaamas. Need näitavad õhku jaama juures, mitte seda, millist õhku inimesed keskmiselt hingavad.</li>`];
      for (const n of ['Lämmastikdioksiid', 'Peened osakesed (PM 10)', 'Eriti peened osakesed (PM 2,5)', 'Benso(a)püreen', 'Osoon']) {
        const I = a.indicators[n], rows = I ? airYears(I) : [];
        if (rows.length) li.push(`<li><b>${airName(n)}:</b> ${airMessage(I, rows)}</li>`);
      }
      const pb = a.indicators.Plii, pbYears = pb ? airYears(pb) : [];
      if (pb && pb.left_out.other_unit) li.push(`<li><b>Plii viimased aastad puuduvad:</b> ${fmt(100 * pb.left_out.other_unit / pb.left_out.rows, 0)}% mõõtmistest on tõenäoliselt vale ühikuga ja jäeti välja.${pbYears.length ? ` Graafik lõpeb ${last(pbYears).year}. aastaga.` : ''}</li>`);
      host.innerHTML = `<ul class="findings">${li.join('')}</ul>`;
    },
    anorm(host) {
      const a = d.air; if (!a) return;
      const names = Object.keys(a.indicators).filter((n) => airYears(a.indicators[n]).length);
      if (!names.length) return;
      C.selectable(host, names.map((n) => ({ value: n, text: airName(n) })), names.includes('Lämmastikdioksiid') ? 'Lämmastikdioksiid' : names[0], 'Aine:', (holder, key) => {
        const I = a.indicators[key], rows = airYears(I), limit = I.limit2030;
        const mk = (label, color, k) => ({ label, color, data: rows.map((r) => ({ year: r.year, value: r[k], n: r.stations, extra: `${fmt(r.stations, 0)} jaama` })) });
        // A level far above every value would flatten the lines; it is then only named in the note.
        const near = limit && Math.max(...rows.map((r) => r.max)) > 0.15 * limit;
        lines(holder, { title: `${airName(key)} õhus`, subtitle: `Jaamade aastakeskmised, ${I.unit}.`, unit: I.unit, dec: 2, axisDec: rows.some((r) => r.max > 5) ? 0 : 1, nName: 'jaamu',
          series: [mk('Mediaan', SLOTS[0], 'median'), mk('Vähim jaam', SLOTS[2], 'min'), mk('Suurim jaam', SLOTS[1], 'max')], ref: near ? { value: limit, label: `EL-i tase 2030: ${levelText(limit)}` } : null,
          note: `Näidatud on aastad, mil mõõdeti vähemalt ${MINST} jaamas; jaamade arv on eri aastatel erinev.${limit && !near ? ` EL-i 2030. aasta tase on ${levelText(limit)} ${I.unit}, graafikust palju kõrgemal.` : ''}${I.who ? ` WHO soovitus on ${levelText(I.who)} ${I.unit}.` : ''}` });
        C.punch(holder, airMessage(I, rows));
      });
    },
    apm10(host) {
      const I = d.air && d.air.indicators['Peened osakesed (PM 10)']; if (!I) return;
      const rows = airYears(I).filter((r) => r.over50_max != null);
      if (!rows.length) return;
      lines(host, { title: 'Päevad, mil PM10 oli üle 50 µg/m³', subtitle: 'Kõige rohkem päevi ühes jaamas aastas.', unit: 'päeva', dec: 0, axisDec: 0, nName: 'jaamu',
        series: [{ label: 'Suurima tulemusega jaam', color: SLOTS[1], data: rows.map((r) => ({ year: r.year, value: r.over50_max, n: r.stations, extra: `${fmt(r.stations, 0)} jaama` })) }],
        ref: { value: DAYS_NOW, label: `praegu lubatud ${DAYS_NOW} päeva` }, note: `Alates 2030. aastast lubab EL kuni ${DAYS_2030} päeva üle 45 µg/m³. Päevi üle 45 on alati vähemalt sama palju kui päevi üle 50. Osa tolmust võib olla looduslik või kaugelt kohale kandunud, seda andmed ei erista.` });
      const l = last(rows), over = rows.filter((r) => r.over50_max > DAYS_NOW), strict = rows.slice(-5).filter((r) => r.over50_max > DAYS_2030);
      const now = !over.length ? `Ükski jaam ei ole ületanud lubatud ${DAYS_NOW} päeva.` : last(over).year === l.year ? `${l.year}. aastal ületas vähemalt üks jaam lubatud ${DAYS_NOW} päeva (${fmt(l.over50_max, 0)} päeva).` : `Pärast ${last(over).year}. aastat ei ole ükski jaam ületanud lubatud ${DAYS_NOW} päeva.`;
      C.punch(host, `${now} ${strict.length ? `2030. aastast kehtivast piirist (${DAYS_2030} päeva) oli tolmuseid päevi rohkem ${strict.map((r) => `${r.year}. aastal (${fmt(r.over50_max, 0)})`).join(' ja ')}.` : `${l.year}. aastal oli selliseid päevi kõige rohkem ${fmt(l.over50_max, 0)}.`}`);
    },
    amethods(host) {
      const a = d.air; if (!a) return;
      host.innerHTML = `<div class="methods"><b>Andmed ja meetod</b> <span class="review-flag">valdkonnaeksperdi ülevaatuseta</span>
        <p><b>Allikas:</b> Keskkonnaagentuuri avaandmed, keskkonnaseire tabel (KESE). Väärtused on mõõdetud, mitte modelleeritud. Analüüsitud ${d.meta.generated_utc.slice(0, 10)}.</p>
        <p><b>Aastakeskmine:</b> arvutatakse, kui jaamas on mõõdetud vähemalt 75% aasta päevadest. Benseeni, benso(a)püreeni ja metallide puhul piisab 52 päevast, sest neid mõõdetakse harvem.</p>
        <p><b>Võrdlus aastate vahel:</b> võimaluse korral samad jaamad, kolme esimese ja kolme viimase aasta keskmine. Alla 10% suurust muutust nimetame samaks tasemeks.</p>
        <p><b>Eeldused (kinnitamata):</b> üks rida on ühe päeva keskmine; valesti märgitud ühikuga read jäeti välja, neid ei teisendatud.</p>
        <p><b>Võrdlustasemed:</b> direktiiv (EL) 2024/2881 ja WHO 2021. aasta suunised, käsitsi sisestatud. See ei ole ametlik vastavushinnang: jaama tüüp (linn, liiklus, taust) ja mõõtmiste kvaliteedimärked andmetes puuduvad.</p></div>`;
    },
    wqfindings(host) {
      const w = d.water_quality;
      if (!w) { host.innerHTML = '<p class="viz-note">Veekvaliteedi andmeid ei ole.</p>'; return; }
      const g = w.groundwater_nitrate.years.filter((r) => r.samples >= MINN && r.year <= maxY), gl = last(g), li = [];
      li.push('<li><b>Mida see on:</b> riikliku keskkonnaseire veeproovid: põhjavee nitraat ning jõgede, järvede ja rannikumere lämmastik ja fosfor.</li>');
      if (gl) li.push(`<li><b>Nitraat põhjavees:</b> üle normi (${w.groundwater_nitrate.limit_mg_no3_l} mg/l) oli ${fmt(100 * gl.site_share_over_limit, 1)}% seirekohtadest (${gl.year}). Vaata graafikut plokis „Küsimused ja vastused“.</li>`);
      for (const [k, name] of [['tn', 'Lämmastik'], ['tp', 'Fosfor']]) {
        const t = riverChange(w, k);
        if (t) li.push(`<li><b>${name} jõgedes:</b> ${t}.</li>`);
      }
      host.innerHTML = `<ul class="findings">${li.join('')}</ul>`;
    },
    wqnutrients(host) {
      const w = d.water_quality; if (!w) return;
      C.selectable(host, [{ value: 'tn', text: 'Üldlämmastik (mg N/l)' }, { value: 'tp', text: 'Üldfosfor (mg P/l)' }], 'tn', 'Näitaja:', (holder, key) => {
        const rows = w.surface[key].filter((r) => r.year <= maxY && r.sites >= MINSITES), dp = key === 'tp' ? 3 : 2, cats = [...new Set(rows.map((r) => r.category))];
        const unit = key === 'tn' ? 'mg N/l' : 'mg P/l', name = key === 'tn' ? 'Üldlämmastik' : 'Üldfosfor';
        const LABEL = { Vooluveekogu: 'Jõed', Seisuveekogu: 'Järved', Rannikuvesi: 'Rannikumeri' };
        const series = cats.map((c, i) => ({ label: LABEL[c] || c, color: [SLOTS[0], SLOTS[2], SLOTS[1]][i % 3], data: rows.filter((r) => r.category === c).map((r) => ({ year: r.year, value: r.median, n: r.samples, extra: `${fmt(r.samples, 0)} proovi, ${fmt(r.sites, 0)} seirekohta` })) }));
        lines(holder, { title: `${name} pinna- ja rannikuvees`, subtitle: `Aasta proovide mediaan (keskmine väärtus järjestuses), ${unit}.`, unit, dec: dp, axisDec: 2, nName: 'proove', series, note: `Seirekohad ei ole aastate vahel samad ja veerikkal aastal on jõgedes rohkem lämmastikku, seega ei näita üksik aasta seisundi muutust. Näidatud on aastad vähemalt ${MINSITES} seirekohaga.` });
        const t = riverChange(w, key);
        C.punch(holder, t ? `${name} jõgedes ${t}.` : `${name}: jõgede kohta ei ole piisavalt andmeid.`);
      });
    },
    mspecies(host) {
      const rows = cov.species_per_year, ys = rows.map((r) => String(r.year));
      C.stackedBars(host, { years: ys, scale: 1, unit: 'liiki', dec: 0, height: 280, noLabels: true, series: [{ key: 's', label: 'Registreeritud liike', color: SLOTS[2], values: new Map(rows.map((r) => [String(r.year), r.species])) }], coverage: new Map(rows.map((r) => [String(r.year), r.rows])), title: 'Seires registreeritud liikide arv aastas', subtitle: 'Liigid, mille kohta on aastas vähemalt üks seirerida; n = seireridade arv (liigiga read).',
        note: 'See on seire ulatuse, mitte liigirikkuse näitaja: liikide arv sõltub seirekavadest, rühmadest (nt metsaseire, linnud, selgrootud) ja määramisest.' });
      const a = rows.find((r) => r.year >= 1994), b = last(rows);
      C.punch(host, `Seires registreeritud liikide arv kasvas ${a.species} liigilt (${a.year}) ${b.species} liigini (${b.year}); see peegeldab seire laienemist (ridu ${fmt(a.rows, 0)} → ${fmt(b.rows, 0)}), mitte liigirikkuse muutust.`);
    },
    mgroups(host) {
      const rows = cov.groups.slice(0, 14).map((g) => ({ name: `${g.name} (${g.first_year}–${g.last_year})`, value: g.rows }));
      C.natureBars(host, { rows, unit: 'rida', title: 'Seireandmete maht näitajate rühma järgi', subtitle: 'Seiretabeli ridade arv rühmati; sulgudes esimene ja viimane aasta.', color: SLOTS[0],
        note: `Kokku ${fmt(cov.rows, 0)} rida. Rida on üks mõõdetud väärtus või vaatlus; maht ei näita keskkonnaseisundit.` });
      C.punch(host, `Suurimad rühmad on ${cov.groups[0].name.toLowerCase()} (${fmt(cov.groups[0].rows / 1e6, 1)} mln rida) ja ${cov.groups[1].name.toLowerCase()} (${fmt(cov.groups[1].rows / 1e6, 1)} mln); ${cov.groups.length} rühmast ainult ${cov.groups.filter((g) => g.last_year >= 2024).length} on andmeid aastast 2024 või hilisemast.`);
    },
    wqmethods(host) {
      const w = d.water_quality; if (!w) return;
      host.innerHTML = `<div class="methods"><b>Andmed ja meetod</b> <span class="review-flag">valdkonnaekspert ülevaatamata</span>
        <p><b>Allikas:</b> Keskkonnaagentuuri avaandmed, keskkonnaseire tabel (KESE). Analüüsitud ${d.meta.generated_utc.slice(0, 10).split('-').reverse().join('.')}.</p>
        <p><b>Arvutus:</b> kõik väärtused on teisendatud ühikusse mg/l; tundmatu ühikuga read on välja jäetud. Nitraatlämmastik on teisendatud nitraadiks (× 4,427). Pooleli olevat aastat ei näidata.</p>
        <p><b>Piirangud:</b> tulemused kirjeldavad seirekohti, mitte kogu Eestit. Sisaldus ei ole sama mis merre või järve jõudev kogus. Veekogu ametlikku seisundit need arvud ei näita.</p></div>`;
    },
    mmethods(host) {
      host.innerHTML = `<div class="methods"><b>Andmed ja meetod</b> <span class="review-flag">valdkonnaekspert ülevaatamata</span>
        <p><b>Allikas ja päritolu:</b> Keskkonnaagentuuri avaandmed (keskkonnaandmed.envir.ee), keskkonnaseire tabel (KESE), ${fmt(cov.rows, 0)} rida; metsaseire okka-/lehekadu ${fmt(cr.checks.rows, 0)} hinnangut. Tegu on seireandmetega, mitte arvukuse hinnangutega.</p>
        <p><b>Tõlgendus (kinnitamata):</b> ${d.meta.interpretation.join(' ')} ${cr.meta.interpretation.join(' ')}</p>
        <p><b>Piirangud:</b> okka-/lehekadu on visuaalne klassihinnang (hindajate erinevus ei ole andmetes); proovialade koosseis ei ole aastati tingimata sama; arvukuse ja asurkonna indekseid (nt lindude indeks, suurkiskjad) ei ole siin arvutatud, sest see nõuab seire kavaga arvestavat meetodit. Genereeritud ${d.meta.generated_utc.slice(0, 10)} (UTC).</p></div>`;
    },
  };
  return builders;
});
