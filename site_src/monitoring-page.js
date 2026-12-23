/* Renders tree-crown, bird, predator, soil, air and water monitoring from data/monitoring.json. */
window.KaurCharts.mount('monitoring', (d) => {
  'use strict';
  const C = window.KaurCharts, { fmt, SLOTS } = C;
  const cr = d.crown;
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

  const builders = {
    mcrown(host) {
      const keys = Object.keys(NAMES).filter((k) => sp(k).length), series = keys.map((k) => ({ label: NAMES[k], color: COLS[Object.keys(NAMES).indexOf(k)], data: dmg(sp(k)) }));
      const recent = (k) => { const r = sp(k).slice(-3); return { from: r[0].year, to: last(r).year, share: mean(r, (x) => x.share_damaged) }; };
      const few = sp('arukask').length ? ` Arukaski hinnati ${last(sp('arukask')).year}. aastal ainult ${fmt(last(sp('arukask')).plots, 0)} proovialal, seega on kase tulemus ebakindel.` : '';
      lines(host, { title: 'Kahjustunud võraga puud', subtitle: 'Puud, mille võrast puudub üle 25% okastest või lehtedest, % hinnatud puudest.', series,
        note: `Proovialad ei ole kõigil aastatel samad.${few}` });
      if (!keys.length) return;
      const r = keys.map((k) => ({ k, ...recent(k) })).sort((a, b) => b.share - a.share), of = { 'harilik mänd': 'mändidest', 'harilik kuusk': 'kuuskedest', arukask: 'arukaskedest' };
      C.punch(host, `Kahjustunud võraga on ${r.map((x) => `${pctv(x.share)} ${of[x.k]}`).join(', ')} (${r[0].from}–${r[0].to} keskmine).`);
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
    bindex(host) {
      const b = d.birds; if (!b) return;
      const c = b.composite.filter((r) => r.year <= maxY), f = first(c), l = last(c);
      C.bandLine(host, { title: 'Haudelindude koondindeks (esialgne)', subtitle: `${fmt(b.species_used, 0)} linnuliigi keskmine arvukus loenduspunktides; ${f.year} = 100.`, label: 'Koondindeks', nHead: 'Loenduspunkte', unit: '', dec: 0, from: 50, ref: 100,
        years: c.map((r) => ({ year: r.year, pct: r.index, lo: r.lo, hi: r.hi, n: b.checks.points_per_year[b.years.indexOf(r.year)] })),
        note: `See ei ole ametlik linnuindeks: arvutus on lihtsustatud ja loenduspunktid ei esinda kogu Eestit. ${fmt(b.species_extreme, 0)} liiki jäi välja, sest nende arv muutus üle kümne korra, mis viitab loenduse muutusele. Koos nendega oleks indeks ${fmt(last(b.composite_all_chain_species).index, 0)}. Telg ei alga nullist.` });
      C.punch(host, l.lo > 100 || l.hi < 100
        ? `Haudelinde on loenduspunktides ${fmt(Math.abs(l.index - 100), 0)}% ${l.index > 100 ? 'rohkem' : 'vähem'} kui ${f.year}. aastal (95% vahemik ${fmt(l.lo, 0)}–${fmt(l.hi, 0)}).`
        : `Haudelindude arvukuses kindlat muutust ei ole: ${l.year}. aasta indeks on ${fmt(l.index, 0)}, kuid 95% vahemik on ${fmt(l.lo, 0)}–${fmt(l.hi, 0)} (${f.year} = 100).`);
    },
    predators(host) {
      const p = d.predators; if (!p) { host.innerHTML = '<p class="viz-note">Suurkiskjate vaatluste andmeid ei ole.</p>'; return; }
      const drops = Object.values(p.species).map((s) => { const e = s.effort.filter((r) => r.year <= maxY); return { name: s.label.toLowerCase(), now: last(e), top: e.reduce((a, r) => (r.districts > a.districts ? r : a), e[0]) }; })
        .filter((s) => s.now.districts < s.top.districts / 10).map((s) => `${s.name}: ${fmt(s.top.districts, 0)} (${s.top.year}) ja ${fmt(s.now.districts, 0)} (${s.now.year})`);
      host.innerHTML = `<p>Selle andmestiku põhjal <b>ei saa öelda, kui palju hunte, karusid või ilveseid Eestis on</b> ega kas neid on rohkem või vähem. Tegu on jahipiirkondade vaatlustega, mitte loendusega.${drops.length ? ` Aruande esitanud piirkondade arv muutub liiga palju (${drops.join('; ')}).` : ''}</p>`;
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
    wqmethods(host) {
      const w = d.water_quality; if (!w) return;
      host.innerHTML = `<div class="methods"><b>Andmed ja meetod</b> <span class="review-flag">valdkonnaekspert ülevaatamata</span>
        <p><b>Allikas:</b> Keskkonnaagentuuri avaandmed, keskkonnaseire tabel (KESE). Analüüsitud ${d.meta.generated_utc.slice(0, 10).split('-').reverse().join('.')}.</p>
        <p><b>Arvutus:</b> kõik väärtused on teisendatud ühikusse mg/l; tundmatu ühikuga read on välja jäetud. Nitraatlämmastik on teisendatud nitraadiks (× 4,427). Pooleli olevat aastat ei näidata.</p>
        <p><b>Piirangud:</b> tulemused kirjeldavad seirekohti, mitte kogu Eestit. Sisaldus ei ole sama mis merre või järve jõudev kogus. Veekogu ametlikku seisundit need arvud ei näita.</p></div>`;
    },
    mmethods(host) {
      host.innerHTML = `<div class="methods"><b>Võrade seisundi andmed</b> <span class="review-flag">valdkonnaeksperdi ülevaatuseta</span>
        <p><b>Andmed:</b> Keskkonnaagentuuri avaandmed, riikliku keskkonnaseire metsaseire: ${fmt(cr.checks.rows, 0)} hinnangut ${first(cr.all).year}–${last(cr.all).year}.</p>
        <p><b>Meetod:</b> hindaja määrab puu okka- või lehekao silma järgi. Kahjustunuks loeme puu, millel on kadu üle 25%; piir on üleeuroopalise metsaseire (ICP Forests) tava, selle kasutus Eestis on kinnitamata.</p>
        <p><b>Piirangud:</b> hindajate erinevust andmed ei näita. Andmed on koondatud ${d.meta.generated_utc.slice(0, 10)}.</p></div>`;
    },
  };
  return builders;
});
