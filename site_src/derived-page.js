/* Renders the question charts from data/derived.json (derived_analysis.py). */
window.KaurCharts.mount('derived', (data) => {
  'use strict';
  const d = data.sections;
  const C = window.KaurCharts, { fmt, PAL, signed } = C, { SLOTS } = PAL;
  const last = (a) => a[a.length - 1];
  const abs = (v, dec) => fmt(Math.abs(v), dec);
  const between = (r, dec, f = fmt) => `95% vahemik ${f(r.lo, dec)} … ${f(r.hi, dec)}`;
  const rho = (s) => `ρ = ${fmt(s.rho, 2)}, ${between(s, 2)}, ${s.n} aastat`;
  const cap = (t) => `Spearmani järgkorrelatsioon ${t}`;
  const clear = (s) => s.lo > 0 || s.hi < 0;
  const line = (rows, key, label, color, dec, unit) => ({ label, color, data: rows.map((r) => ({ year: r.year, value: r[key], n: 0, extra: ' ' })) });
  const short = (name) => name.replace(/PM (?=\d)/, 'PM');
  const SECTOR = { 'Energiatööstus (elekter, soojus, rafineerimine)': 'Energiatööstus', 'Kodumajapidamised, teenindus, põllumajandus': 'Kodud, teenindus, põllumajanduse kütus', 'Tööstusprotsessid ja tootekasutus': 'Tööstusprotsessid ja tooted' };

  const builders = {
    intro(host) {
      host.innerHTML = `<p class="viz-note">Iga graafik vastab ühele küsimusele. Vastused on arvutatud sellel veebilehel juba avaldatud tulemustest. Seos kahe näitaja vahel ei tõenda põhjust. <span class="review-flag">valdkonnaeksperdi ülevaatuseta</span></p>`;
    },
    replacement(host) {
      const s = d.replacement, fall = s.sources[0].change_twh;
      C.changeBars(host, { title: `Elektritootmise muutus ${s.from}–${s.to}`, subtitle: 'Toodetud elektri muutus allika järgi, TWh aastas.', unit: 'TWh', dec: 2, axisDec: 0, nameHead: 'Allikas', axisLabel: 'Muutus, TWh aastas',
        rows: [...s.sources.map((r) => ({ name: r.name, value: r.change_twh })), { name: 'Kogutoodang', value: s.total_change_twh, strong: true }],
        note: `Osakaal sõltub aastate valikust: algusaastatega 2013–2018 ja kolme viimase aastaga on see ${fmt(s.replaced_range_pct[0], 0)}–${fmt(s.replaced_range_pct[1], 0)}%. Andmed näitavad ainult Eesti tootmist, mitte importi, eksporti ega tarbimist. Viimase aasta andmed võivad muutuda.` });
      C.punch(host, `Põlevkivielektrit toodeti ${s.to}. aastal ${abs(fall, 1)} TWh vähem kui ${s.from}. aastal. Taastuvelektri toodang ${s.renewable_change_twh > 0 ? 'kasvas' : 'vähenes'} ${abs(s.renewable_change_twh, 1)} TWh${s.renewable_change_twh > 0 ? ` ehk ${fmt(s.replaced_pct, 0)}% sellest langusest` : ''}.`);
    },
    crossover(host) {
      const s = d.crossover, l = last(s.years), ahead = l.wind_solar_twh > l.shale_twh;
      C.lines(host, { title: 'Elekter põlevkivist ning tuulest ja päikesest', subtitle: 'Eestis toodetud elekter, TWh aastas.', unit: 'TWh', dec: 2, axisDec: 0, plain: true,
        series: [line(s.years, 'shale_twh', 'Põlevkivi', SLOTS[1]), line(s.years, 'wind_solar_twh', 'Tuul ja päike', SLOTS[0])],
        note: 'Põlevkivi hulgas on ka põlevkiviõli ja -gaas. Biomassi, hüdroenergiat ja maagaasi siin ei ole. Viimase aasta andmed võivad muutuda.' });
      C.punch(host, ahead
        ? `${l.year}. aastal andsid tuul ja päike ${s.first_ahead === l.year ? 'esimest korda ' : ''}rohkem elektrit kui põlevkivi: ${fmt(l.wind_solar_twh, 1)} ja ${fmt(l.shale_twh, 1)} TWh.`
        : `${l.year}. aastal andis põlevkivi ${fmt(l.shale_twh, 1)} TWh ning tuul ja päike ${fmt(l.wind_solar_twh, 1)} TWh elektrit.`);
    },
    ghgfall(host) {
      const s = d.ghgfall, tr = s.sectors.find((r) => r.name === 'Transport');
      C.changeBars(host, { title: `Kasvuhoonegaaside heite muutus ${s.from}–${s.to}`, subtitle: 'Muutus sektori järgi, Mt CO₂ ekvivalenti aastas; ilma maakasutuseta (LULUCF).', unit: 'Mt CO₂e', dec: 2, axisDec: 0, nameHead: 'Sektor', axisLabel: 'Muutus, Mt CO₂e aastas',
        rows: [...s.sectors.filter((r) => r.name !== 'Muu').map((r) => ({ name: SECTOR[r.name] || r.name, value: r.change_mt })), { name: 'Kokku', value: s.total_change_mt, strong: true }],
        note: `Energiatööstus on elektri ja soojuse tootmine ning kütuste rafineerimine. Selle osa langusest on ${fmt(s.industry_range_pct[0], 0)}–${fmt(s.industry_range_pct[1], 0)}%, kui algusaasta on 2013–2018 ja lõpuaasta üks kolmest viimasest. Andmed ei näita, milline meede või hind muutuse tõi.` });
      C.punch(host, `Eesti heide vähenes ${s.from}–${s.to} ${abs(s.total_change_mt, 1)} Mt CO₂e ja ${fmt(s.industry_share_pct, 0)}% sellest tuli energiatööstusest.${tr ? ` Transpordi heide muutus ${signed(tr.change_mt, 2)} Mt.` : ''}`);
    },
    energygdp(host) {
      const s = d.energygdp, l = last(s.years), way = (v) => `${abs(v - 100, 0)}% ${v >= 100 ? 'suurem' : 'väiksem'}`;
      C.lines(host, { title: 'Majandus ja energiakasutus', subtitle: `Indeks, ${s.base[0]}–${s.base[1]} keskmine = 100.`, unit: '', dec: 0, axisDec: 0, plain: true, ref: { value: 100, label: '' },
        series: [line(s.years, 'gdp', 'SKP püsihindades', SLOTS[0]), line(s.years, 'final', 'Energia lõpptarbimine', SLOTS[1]), line(s.years, 'gae', 'Kogu energiaressurss', SLOTS[2])],
        note: `Kogu energiaressurss sisaldab ka kadusid elektri ja õli tootmisel, seega väheneb see koos põlevkivi kasutusega. Ühe algusaastaga 2008–2014 oleks energiaressursi muutus ${signed(s.gae_change_range_pct[0], 0)} kuni ${signed(s.gae_change_range_pct[1], 0)}%.` });
      C.punch(host, `${l.year}. aastal oli majandus ${way(l.gdp)} kui ${s.base[0]}–${s.base[1]} keskmiselt, kogu energiaressurss ${way(l.gae)} ja energia lõpptarbimine ${way(l.final)}.`);
    },
    heatweather(host) {
      const s = d.heatweather, f = s.fit;
      C.yearScatter(host, { title: 'Soojatoodang ja kütteperioodi temperatuur', subtitle: 'Muutus eelmise aastaga võrreldes. Kütteperiood: jaanuar–aprill ja oktoober–detsember.', points: s.points, fit: f, xRef: 0, yRef: 0,
        xHead: 'Temperatuuri muutus (°C)', yHead: 'Soojatoodangu muutus (TWh)', xLabel: 'Temperatuuri muutus, °C', yLabel: 'Soojatoodangu muutus, TWh', xDec: 1, yDec: 2, xAxisDec: 0, yAxisDec: 1,
        note: `${s.left_out.join('. ja ')}. aasta hüpe on ilmaga seletamatult suur ja sirge neid ei arvesta; tõenäoliselt muutus statistika koostamine (kinnitamata).` });
      C.punch(host, clear(f)
        ? `Kui kütteperiood oli eelmisest 1 °C soojem, toodeti soojust keskmiselt ${abs(f.slope, 2)} TWh ${f.slope < 0 ? 'vähem' : 'rohkem'} ehk umbes ${fmt((100 * Math.abs(f.slope)) / s.mean_heat_twh, 0)}% aasta toodangust (${between(f, 2, signed)} TWh).`
        : `Kütteperioodi temperatuuri mõju soojatoodangule ei ole nendes andmetes eristatav (${between(f, 2, signed)} TWh/°C).`);
    },
    shalewaste(host) {
      const s = d.shalewaste, r = s.spearman;
      C.yearScatter(host, { title: 'Põlevkivi tootmine ja suurte tööstusjäätmete teke', subtitle: `Iga punkt on aasta. Jäätmed: mäetööstus ja termilised protsessid (jäätmenimistu peatükid 01 ja 10). ${cap(rho(r))}.`, points: s.points, fit: s.fit,
        xHead: 'Põlevkivi tootmine (PJ)', yHead: 'Jäätmed (Mt)', xLabel: 'Põlevkivi tootmine, PJ aastas', yLabel: 'Jäätmed, Mt', xDec: 0, yDec: 1, yAxisDec: 0,
        note: `Peatükkides 01 ja 10 on ka muu kaevandamise ja põletamise jäätmed. Aastast aastasse muutuste seos on ${clear(s.change_spearman) ? 'samuti eristatav' : 'ebakindel'} (${rho(s.change_spearman)}).` });
      C.punch(host, clear(r)
        ? `${r.rho > 0 ? 'Mida rohkem põlevkivi toodetakse, seda rohkem' : 'Mida rohkem põlevkivi toodetakse, seda vähem'} tekib mäetööstuse ja põletamise jäätmeid.`
        : `Põlevkivi tootmise ja jäätmetekke seos ei ole eristatav (${rho(r)}).`);
    },
    countystock(host) {
      const s = d.countystock, n = s.counties.length, near = s.counties.filter((r) => r.hi < 0 && r.hi > -1).map((r) => r.name);
      const row = (name, r, strong) => ({ name, value: r.change, lo: r.lo, hi: r.hi, strong, note: `${fmt(r.from, 0)} → ${fmt(r.to, 0)} m³/ha` });
      C.intervals(host, { title: `Hektaritagavara muutus ${s.from}–${s.to}`, subtitle: 'Kasvavate puude maht hektari kohta, m³/ha; joon on valimiviga.', unit: 'm³/ha', dec: 1, nameHead: 'Maakond', axisLabel: 'Muutus, m³/ha',
        rows: [row('Eesti', s.national, true), ...s.counties.map((r) => row(r.name, r))],
        note: `Valimiviga on tõlgendatud 95% vahemikuna (kinnitamata) ja arvutus eeldab, et kahe aasta valimid on sõltumatud.${near.length ? ` Veapiiril: ${near.join(', ')}.` : ''} Andmed ei näita vähenemise põhjust.` });
      C.punch(host, `Puidutagavara hektari kohta vähenes ${s.from}–${s.to} ${s.clear_fall === n ? `kõigis ${n} maakonnas` : `${s.clear_fall} maakonnas ${n}-st`} rohkem kui valimiviga; Eestis keskmiselt ${abs(s.national.change, 0)} m³/ha.`);
    },
    pinecrown(host) {
      const s = d.pinecrown, up = s.change_pp > s.change_err_pp, w = (x) => `${x.from}–${x.to}`;
      C.bandLine(host, { title: 'Kahjustunud mändide osakaal', subtitle: 'Männid, mille võrast puudub üle 25% okastest, % hinnatud puudest.', label: 'Kahjustunud männid', nHead: 'Prooviala', years: s.years.map((r) => ({ ...r, n: r.plots })),
        note: `Vahemik eeldab, et ühe prooviala puud ei ole sõltumatud, seega on valimi suurus proovialade arv. Võrdluseks on valitud rea madalaim kolme aasta keskmine, mis suurendab muutust. Aastaid ${w(s.high)} oli kahjustunuid ${fmt(s.high.pct, 0)}%.` });
      C.punch(host, up
        ? `Kahjustunud mände on taas rohkem: ${fmt(s.low.pct, 0)}% (${w(s.low)}) → ${fmt(s.last.pct, 0)}% (${w(s.last)}), kasv ${fmt(s.change_pp, 0)} ± ${fmt(s.change_err_pp, 0)} protsendipunkti.`
        : `Kahjustunud mände oli ${w(s.last)} keskmiselt ${fmt(s.last.pct, 0)}%; muutus madalaimast perioodist (${w(s.low)}) ei ületa valimiviga.`);
    },
    airlevels(host) {
      const R = d.airlevels.pollutants, y = last(R).year, over = (k) => R.filter((r) => r.max > r[k]);
      const list = (rows, k) => rows.map((r) => `${short(r.name).toLowerCase().replace('pm', 'PM')} (${fmt(r.max, 1)} ${r.unit}, tase ${fmt(r[k], 0)})`).join(', ');
      C.levels(host, { title: `Õhusaaste jaamades ${y}. aastal`, subtitle: 'Jaamade aastakeskmised protsendina EL-i 2030. aasta piirväärtusest.', rows: R.map((r) => ({ ...r, name: short(r.name), limit: r.limit2030, guide: r.who })), limitLabel: 'EL-i piirväärtus 2030', guideLabel: 'WHO soovitus 2021', axisLabel: '% EL-i 2030. aasta piirväärtusest',
        note: 'Tasemed: direktiiv (EL) 2024/2881 ja WHO õhukvaliteedi suunised 2021. See ei ole vastavushinnang: arvestatud ei ole jaama tüüpi, andmete katvust ega lühiajalisi piirväärtusi.' });
      const a = over('limit2030'), b = over('who');
      C.punch(host, `${a.length ? `EL-i 2030. aasta piirväärtust ületas ${y}. aastal vähemalt üks jaam: ${list(a, 'limit2030')}.` : `Kõigi jaamade ${y}. aasta keskmised olid väiksemad kui EL-i 2030. aasta piirväärtus.`} ${b.length ? `Rangemat WHO soovitust ületas suurima tulemusega jaamas ${list(b, 'who')}.` : 'Ka WHO soovitus oli täidetud.'}`);
    },
    nitratesites(host) {
      const R = d.nitratesites.years, l = last(R), a = R.find((r) => r.year === l.year - 10);
      const jumps = R.slice(1).map((r, i) => [R[i], r]).filter(([p, r]) => r.year > l.year - 10 && Math.abs(r.sites / p.sites - 1) > 0.2);
      C.bandLine(host, { title: 'Põhjavee seirekohad, kus nitraati on üle normi', subtitle: 'Osakaal aasta seirekohtadest, %; norm on 50 mg NO₃/l.', label: 'Üle normi', nHead: 'Seirekohti', years: R.map((r) => ({ ...r, n: r.sites })),
        note: `Seirekohad ei ole aastate vahel samad${jumps.length ? ` (${jumps.map(([p, r]) => `${r.year}: ${p.sites} → ${r.sites} seirekohta`).join('; ')})` : ''}, seega võib osakaal muutuda ka võrgu muutumise tõttu. Näidatud on aastad vähemalt 100 seirekohaga.` });
      C.punch(host, `Nitraati oli üle normi ${fmt(l.pct, 1)}% põhjavee seirekohtadest (${l.year}; ${between(l, 1)}%)${a ? `, kümme aastat varem ${fmt(a.pct, 1)}% (${fmt(a.lo, 1)} … ${fmt(a.hi, 1)}%)` : ''}.`);
    },
    nitrogenrunoff(host) {
      const s = d.nitrogenrunoff, r = s.spearman;
      C.yearScatter(host, { title: 'Jõgede lämmastik ja aasta veerikkus', subtitle: `Iga punkt on aasta: jõgede äravool ja seireproovide mediaan. ${cap(rho(r))}.`, points: s.points, xRef: 100,
        xHead: 'Äravool (% keskmisest)', yHead: 'Üldlämmastik (mg N/l)', xLabel: 'Äravool, % jaamade keskmisest', yLabel: 'Üldlämmastik, mg N/l', xDec: 0, yDec: 2, yAxisDec: 1,
        note: 'Proovikohad ei ole aastate vahel samad. Sisaldus ei ole koormus: lämmastiku koguse jaoks on vaja vooluhulka samal päeval. Aastate võrdlemisel tuleb arvestada veerikkust.' });
      C.punch(host, clear(r)
        ? `Veerikkal aastal on jõgede vees lämmastikku ${r.rho > 0 ? 'rohkem' : 'vähem'}.`
        : `Veerikkuse ja lämmastikusisalduse seos ei ole eristatav (${rho(r)}).`);
    },
    riverheat(host) {
      const s = d.riverheat, f = s.fit;
      C.yearScatter(host, { title: 'Suvine jõevee ja õhu temperatuur', subtitle: 'Iga punkt on suvi (juuni–august). Vesi: kõrvalekalle sama jaama keskmisest; õhk: kõrvalekalle 1991–2020 normist.', points: s.points, fit: f, xRef: 0, yRef: 0,
        xHead: 'Õhk (°C normist)', yHead: 'Jõevesi (°C keskmisest)', xLabel: 'Õhutemperatuur, °C normist', yLabel: 'Jõevesi, °C keskmisest', xDec: 1, yDec: 1, xAxisDec: 1, yAxisDec: 1,
        note: `${s.stations} jaama, millel on andmed igal aastal. Piusa jõe Korela jaam on välja jäetud, sest selle veetemperatuur nihkus 2017. aastal õhu suhtes; põhjus on kinnitamata.` });
      C.punch(host, clear(f)
        ? `Kui suvi on 1 °C soojem, on jõevesi keskmiselt ${fmt(f.slope, 1)} °C soojem (${between(f, 2)}, ${f.n} suve).`
        : `Õhu ja jõevee suvise temperatuuri seos ei ole eristatav (${between(f, 2)}).`);
    },
    lowflow(host) {
      const s = d.lowflow, r = s.spearman;
      C.yearScatter(host, { title: 'Jõgede madalvesi ja suve temperatuur', subtitle: `Iga punkt on aasta: aasta väikseim 7 päeva vooluhulk, jaamade mediaan. ${cap(rho(r))}.`, points: s.points, xRef: 0, yRef: 100,
        xHead: 'Suve temperatuur (°C normist)', yHead: 'Madalvesi (% jaama tavalisest)', xLabel: 'Suve õhutemperatuur, °C normist', yLabel: 'Madalvesi, % jaama tavalisest', xDec: 1, yDec: 0, xAxisDec: 1,
        note: `${s.stations} jaama; 100% on jaama enda mitme aasta mediaan. Aasta väikseim vooluhulk võib olla ka talvel. Soojad suved on sageli ka kuivad, seega ei saa temperatuuri mõju sademetest eraldada. Narva jõgi on välja jäetud, sest see on järve väljavool.` });
      C.punch(host, clear(r)
        ? `Soojema suvega aastal on jõgede madalvesi ${r.rho < 0 ? 'väiksem' : 'suurem'}.`
        : `Suve temperatuuri ja madalvee seos ei ole eristatav (${rho(r)}).`);
    },
    renewgoal(host) {
      const s = d.renewgoal, reached = s.gap_pp <= 0, times = s.needed_pp_per_year / s.pace_pp_per_year;
      const path = Array.from({ length: s.goal_year - s.last_year + 1 }, (_, i) => ({ year: s.last_year + i, pct: s.last_pct + i * s.needed_pp_per_year }));
      C.lines(host, { title: 'Taastuvenergia osa ja 2030. aasta siht', subtitle: 'Osakaal energia lõpptarbimises, % (Eurostati ametlik arvestus).', unit: '%', dec: 1, axisDec: 0, plain: true, ref: { value: s.goal_pct, label: `Siht ${s.goal_year}: ${fmt(s.goal_pct, 0)}%` },
        series: [line(s.years, 'pct', 'Tegelik osakaal', SLOTS[2]), ...(reached ? [] : [line(path, 'pct', 'Vajalik tee sihini', PAL.GREY)])],
        note: 'Siht: energiamajanduse korralduse seadus, § 32¹. Seaduse 18.03.2026 tekstis oli siht 65%; Riigikogus on olnud eelnõu, mis langetaks selle 42%-ni. Vajalik tee on ühtlane kasv, mitte prognoos. Viimase aasta andmed võivad olla esialgsed.' });
      C.punch(host, reached
        ? `Taastuvenergia osa oli ${s.last_year}. aastal ${fmt(s.last_pct, 0)}% ja ${s.goal_year}. aasta siht (${fmt(s.goal_pct, 0)}%) on täidetud.`
        : `Taastuvenergia osa peaks ${s.goal_year}. aasta sihi täitmiseks kasvama ${fmt(s.needed_pp_per_year, 1)} protsendipunkti aastas. ${s.pace_pp_per_year > 0 ? `Viimasel kümnel aastal kasvas see ${fmt(s.pace_pp_per_year, 1)}${times > 1.05 ? ` ehk ${fmt(times, 0)} korda aeglasemalt` : ''}.` : 'Viimasel kümnel aastal see ei kasvanud.'}`);
    },
    transportghg(host) {
      const R = d.transportghg.years, a = R[0], b = last(R), fell = b.transport_mt < 0.9 * a.transport_mt;
      C.lines(host, { title: 'Transpordi, energiatööstuse ja põllumajanduse heide', subtitle: 'Kasvuhoonegaaside heide, Mt CO₂ ekvivalenti aastas.', unit: 'Mt CO₂e', dec: 1, axisDec: 0, plain: true,
        series: [line(R, 'industry_mt', 'Energiatööstus', SLOTS[1]), line(R, 'transport_mt', 'Transport', SLOTS[0]), line(R, 'farming_mt', 'Põllumajandus', SLOTS[2])],
        note: 'Energiatööstus on elektri ja soojuse tootmine ning kütuste rafineerimine. Osakaal on arvutatud heitest ilma maakasutuseta. Põllumajanduse all ei ole masinate kütust.' });
      C.punch(host, `Transpordi heide ${fell ? 'on vähenenud' : `ei ole ${a.year}. aastast vähenenud`}: ${fmt(a.transport_mt, 1)} ja ${fmt(b.transport_mt, 1)} Mt (${b.year}). Selle osa kogu heites ${C.moved(a.transport_share_pct, b.transport_share_pct)} ${fmt(a.transport_share_pct, 0)}%-lt ${fmt(b.transport_share_pct, 0)}%-ni${b.industry_mt < a.industry_mt ? ', sest energiatööstuse heide vähenes' : ''}.`);
    },
    wastechange(host) {
      const s = d.wastechange, up = s.chapters[0], w = (p) => `${p[0]}–${p[1]}`;
      C.changeBars(host, { title: `Jäätmetekke muutus jäätmerühma järgi`, subtitle: `${w(s.from)} ja ${w(s.to)} aastakeskmise vahe, Mt aastas; kaheksa suurimat muutust.`, unit: 'Mt', dec: 2, axisDec: 0, nameHead: 'Jäätmerühm', axisLabel: 'Muutus, Mt aastas',
        rows: [...s.chapters.map((r) => ({ name: r.name, value: r.change_mt, note: `${fmt(r.from_mt, 2)} → ${fmt(r.to_mt, 2)} Mt aastas` })), { name: 'Kõik jäätmed', value: s.total_change_mt, strong: true }],
        note: 'Kolme aasta keskmine vähendab üksiku aasta mõju. Muutus võib tulla ka sellest, et jäätmeid liigitatakse või aruandeid esitatakse teisiti.' });
      C.punch(host, up.change_mt > 0
        ? `Kõige rohkem on kasvanud ${up.name.toLowerCase()}: ${fmt(up.from_mt, 1)} miljonilt tonnilt aastas ${fmt(up.to_mt, 1)} miljonile. Kõiki jäätmeid kokku tekib ${s.total_change_mt < 0 ? 'vähem' : 'rohkem'} kui ${w(s.from)}.`
        : `Ühegi jäätmerühma teke ei ole ${w(s.from)} keskmisega võrreldes kasvanud.`);
    },
    watergoal(host) {
      const s = d.watergoal, worst = [...s.groups].sort((a, b) => a.good_pct - b.good_pct)[0];
      C.shareBars(host, { title: `Hea seisundiga veekogumite osa ${s.year}. aastal`, subtitle: '% hinnatud veekogumitest; siht on 100%.', parts: [{ label: 'Hea või väga hea', color: PAL.CLS[2] }, { label: 'Ei ole heas seisundis', color: PAL.CLS[4] }], nameHead: 'Veekogu liik', countHead: 'Veekogumeid',
        rows: [...s.groups.map((r) => ({ name: r.name, pct: [r.good_pct, 100 - r.good_pct], n: r.n })), { name: 'Kokku', pct: [s.all.good_pct, 100 - s.all.good_pct], n: s.all.n }],
        note: `${s.year} on viimane aasta, mil hinnati peaaegu kõiki veekogumeid. Rannikumerel on veekogumeid vähe. Siht: EL-i veepoliitika raamdirektiiv, üldjuhul hiljemalt 2027. aastaks.` });
      C.punch(host, `${fmt(s.not_good_pct, 0)}% veekogumitest ei olnud ${s.year}. aastal heas seisundis. ${worst.good_pct < 0.5 ? `Kõige kaugemal sihist on ${worst.name.toLowerCase()}: heas seisundis ei olnud ükski ${fmt(worst.n, 0)} osast.` : `Kõige kaugemal sihist on ${worst.name.toLowerCase()}: heas seisundis oli ${fmt(worst.good_pct, 0)}%.`}`);
    },
    birddrivers(host) {
      const s = d.birddrivers;
      C.changeBars(host, { title: 'Linnuliigid, mis indeksit kõige rohkem muudavad', subtitle: `Mitu punkti tõstab või langetab liik ${s.to}. aasta koondindeksit; viis suurimat kummaski suunas.`, unit: 'indeksipunkti', dec: 1, axisDec: 0, nameHead: 'Liik', axisLabel: 'Panus, indeksipunkti', downLabel: 'Langetab indeksit', upLabel: 'Tõstab indeksit',
        rows: s.drivers.map((r) => ({ name: r.name, value: r.points, note: `liigi indeks ${fmt(r.index, 0)}` })),
        note: `${fmt(s.species, 0)} liigist on arvukus loenduspunktides ${s.from}. aastaga võrreldes kasvanud ${s.rising} ja vähenenud ${s.falling} liigil. Üksiku liigi muutus on ebakindel: selle viga ei ole arvutatud.` });
      C.punch(host, `Mõni liik mõjutab indeksit palju: ilma viie kõige rohkem kasvanud liigita oleks see ${fmt(s.index, 0)} asemel ${fmt(s.without_top5, 0)}.`);
    },
  };
  return builders;
});
