/* Renders the energy balance, electricity and capacity charts from data/energy.json. */
window.KaurCharts.mount('energy', (d) => {
  'use strict';
  const C = window.KaurCharts, { fmt, SLOTS, GREY } = C;
  const first = (a) => a[0], last = (a) => a[a.length - 1];
  const sgn = (v, n = 0) => `${v >= 0 ? '+' : '−'}${fmt(Math.abs(v), n)}`;
  /* The verb follows the data: a refresh can turn a rise into a fall. */
  const moved = (a, b) => (b > a ? 'tõusis' : b < a ? 'langes' : 'püsis');
  const MONTHS = ['jaan', 'veebr', 'märts', 'apr', 'mai', 'juuni', 'juuli', 'aug', 'sept', 'okt', 'nov', 'dets'];
  /* Production of the last year that went into stocks, when it is more than a tenth of it. */
  const stockNote = () => {
    const l = last(B), stored = l.production + l.net_imports - l.gae;
    return stored > 0.1 * l.production ? ` ${l.year}. aastal läks ${pj(stored)} toodetust ja imporditust varudesse, seega ei tähenda suurem tootmine suuremat tarbimist.` : '';
  };
  const jumpNote = (rows, keys) => {
    const a = rows[rows.length - 2], b = last(rows);
    const big = a ? keys.filter((k) => a[k] > 0 && Math.abs(b[k] / a[k] - 1) > 0.1) : [];
    return big.length ? ` Suur muutus aastaga (${a.year}–${b.year}): ${big.map((k) => `${k.toLowerCase()} ${sgn(100 * (b[k] / a[k] - 1))}%`).join(', ')}; viimase aasta andmed võivad olla esialgsed.` : '';
  };
  const pj = (tj) => `${fmt(tj / 1000, 0)} PJ`;
  const B = d.balance.filter((r) => r.gae), P = d.production, R = d.renewable_gae, F = d.final, E = d.electricity, CAP = d.capacity;
  const at = (rows, y) => rows.find((r) => r.year === y);
  const yrs = (rows) => rows.map((r) => String(r.year));
  const PCOL = { 'Põlevkivi': SLOTS[3], Turvas: GREY, 'Biomass ja biogaas': SLOTS[1], 'Tuul, päike, hüdro': SLOTS[0], Muu: C.PAL.GREY_LO };

  /* A group that is nowhere more than 0.1% of the bar cannot be seen; leave it out of the legend too. */
  const seen = (rows, keys) => keys.filter((k) => rows.some((row) => row[k] > 0.001 * keys.reduce((a, x) => a + (row[x] || 0), 0)));
  const stack = (host, rows, all, o) => { const keys = seen(rows, all); C.stackedBars(host, { years: yrs(rows), scale: o.scale, unit: o.unit, dec: o.dec ?? 0, height: o.height || 300, noLabels: true,
    series: keys.map((k, i) => ({ key: k, label: k, color: (o.colors && o.colors[k]) || SLOTS[i % SLOTS.length], values: new Map(rows.map((r) => [String(r.year), r[k] || 0])) })), title: o.title, subtitle: o.subtitle, note: o.note }); };

  const builders = {
    enfindings(host) {
      const li = [], l = last(B), f = first(B), r = last(R), lp = last(P), fe = last(E), dep = B.filter((x) => x.year >= l.year - 9).map((x) => x.dependency_pct);
      li.push(`<li><b>Mida see on:</b> Statistikaameti energiabilanss ${f.year}–${l.year} ning elektrijaamade toodang ja võimsused. Osakaalud on siin <b>bilansist arvutatud</b> ega ole ELi eesmärkide ametlikud näitajad.</li>`);
      li.push(`<li><b>Taastuvad allikad:</b> ${fmt(r.share_pct, 0)}% kogu energiaressursist (${r.year}; ${fmt(first(R).share_pct, 0)}% aastal ${first(R).year}) ja ${fmt(100 * lp.renewable / lp.total, 0)}% Eestis toodetud primaarenergiast (${lp.year}).</li>`);
      li.push(`<li><b>Energiasõltuvus:</b> netoimport on ${fmt(l.dependency_pct, 1)}% kogu energiaressursist (${l.year}); viimasel kümnel aastal ${fmt(Math.min(...dep), 1)}–${fmt(Math.max(...dep), 1)}%.</li>`);
      li.push(`<li><b>Elektritootmine (${fe.year}):</b> ${fmt(fe.total / 1000, 1)} TWh, sellest taastuvatest allikatest ${fmt(fe.renewable_share_pct, 0)}% ja põlevkivist ${fmt(100 * fe['Põlevkivi ja põlevkiviproduktid'] / fe.total, 0)}%. Viimane aasta võib olla esialgne.</li>`);
      host.innerHTML = `<ul class="findings">${li.join('')}</ul>`;
    },
    enprod(host) {
      const keys = ['Põlevkivi', 'Turvas', 'Biomass ja biogaas', 'Tuul, päike, hüdro', 'Muu'];
      stack(host, P, keys, { scale: 1000, unit: 'PJ', colors: PCOL, title: 'Primaarenergia tootmine Eestis', subtitle: 'Energiabilansi primaarenergia tootmine toodete rühmade kaupa, PJ aastas (1 PJ = 1000 TJ).', note: 'Primaarenergia on energia enne elektriks või soojaks muundamist, seega ei ole see sama mis tarbimine. Biomassi hulgas on ka vedelad biokütused ja olmejäätmete taastuv osa; „Muu“ on jääk kogu tootmisest.' + stockNote() });
      const a = first(P), b = last(P), pk = (r) => 100 * r['Põlevkivi'] / r.total;
      C.punch(host, `Põlevkivi osa Eestis toodetud primaarenergias ${moved(pk(a), pk(b))} ${fmt(pk(a), 0)}%-lt (${a.year}) ${fmt(pk(b), 0)}%-ni (${b.year}). Biomass ja biogaas annavad ${fmt(100 * b['Biomass ja biogaas'] / b.total, 0)}%, tuul, päike ja hüdro ${fmt(100 * b['Tuul, päike, hüdro'] / b.total, 0)}%.`);
    },
    endep(host) {
      const dep = { label: 'Energiasõltuvus', color: SLOTS[2], data: B.filter((r) => r.dependency_pct != null).map((r) => ({ year: r.year, value: r.dependency_pct, n: r.gae / 1000, extra: `netoimport ${pj(r.net_imports)}, kogu ressurss ${pj(r.gae)}` })) };
      const ren = { label: 'Taastuvate osakaal', color: SLOTS[1], data: R.map((r) => ({ year: r.year, value: r.share_pct, n: r.total_tj / 1000, extra: `taastuvad ${pj(r.renewable_tj)}, kogu ressurss ${pj(r.total_tj)}` })) };
      C.lines(host, { title: 'Energiasõltuvus ja taastuvate osakaal', subtitle: '% kogu energiaressursist, arvutatud energiabilansist.', unit: '%', dec: 1, axisDec: 0, nName: 'kogu energiaressurss, PJ', series: [dep, ren],
        note: 'Kogu energiaressurss = tootmine Eestis + import − eksport ± varude muutus. Energiasõltuvus = (import − eksport) / kogu energiaressurss; negatiivne väärtus tähendab netoeksporti. Taastuvate osakaal ei ole ELi eesmärgi ametlik näitaja (SHARES).' });
      const l = last(B), r = last(R), a = first(R), dep10 = B.filter((x) => x.year >= l.year - 9).map((x) => x.dependency_pct);
      C.punch(host, `Taastuvate osakaal kogu energiaressursis ${moved(a.share_pct, r.share_pct)} ${fmt(a.share_pct, 0)}%-lt (${a.year}) ${fmt(r.share_pct, 0)}%-ni (${r.year}). Energiasõltuvus ${moved(first(B).dependency_pct, l.dependency_pct)} ${fmt(first(B).dependency_pct, 0)}%-lt ${fmt(l.dependency_pct, 1)}%-ni ja on viimasel kümnel aastal olnud ${fmt(Math.min(...dep10), 1)}–${fmt(Math.max(...dep10), 1)}%.`);
    },
    enfinal(host) {
      const named = ['Tööstus', 'Transport', 'Kodumajapidamised', 'Äri- ja avalik sektor'], OTHER = 'Muud sektorid';
      const rows = F.map((r) => ({ ...r, [OTHER]: Math.max(0, r.total - named.reduce((a, k) => a + (r[k] || 0), 0)) }));
      const colors = { 'Tööstus': GREY, Transport: SLOTS[0], Kodumajapidamised: SLOTS[1], 'Äri- ja avalik sektor': SLOTS[2], [OTHER]: C.PAL.GREY_LO };
      stack(host, rows, [...named, OTHER], { scale: 1000, unit: 'PJ', colors, title: 'Energia lõpptarbimine sektorite kaupa', subtitle: 'Tarbijateni jõudnud energia, PJ aastas.', note: '„Muud sektorid“ on kogu lõpptarbimise ja nelja nimetatud sektori vahe (põllumajandus, kalandus ja liigitamata tarbimine). Tooraineks kasutatud energiat siin ei ole.' + jumpNote(F, named) });
      const a = first(F), b = last(F), sh = (r, k) => fmt(100 * r[k] / r.total, 0);
      C.punch(host, `Energia lõpptarbimine ${moved(a.total, b.total)} ${pj(a.total).replace(' PJ', '')} PJ-lt (${a.year}) ${pj(b.total).replace(' PJ', '')} PJ-ni (${b.year}). Transpordi osa on nüüd ${sh(b, 'Transport')}% (oli ${sh(a, 'Transport')}%) ja kodumajapidamiste osa ${sh(b, 'Kodumajapidamised')}% (oli ${sh(a, 'Kodumajapidamised')}%).`);
    },
    enelec(host) {
      const keys = ['Põlevkivi ja põlevkiviproduktid', 'Maagaas', 'Biomass, biogaas, muu taastuv', 'Hüdro', 'Tuul', 'Päike', 'Muu'];
      const colors = { 'Põlevkivi ja põlevkiviproduktid': SLOTS[3], Maagaas: GREY, 'Biomass, biogaas, muu taastuv': SLOTS[1], 'Hüdro': SLOTS[4], Tuul: SLOTS[0], 'Päike': SLOTS[2], Muu: C.PAL.GREY_LO };
      stack(host, E, keys, { scale: 1000, unit: 'TWh', dec: 1, colors, title: 'Elektritootmine kütuse ja allika järgi', subtitle: 'Kõikide elektrijaamade toodetud elektrienergia, TWh aastas (Statistikaamet, KE033).', note: 'Elektri tootmine, mitte tarbimine: import ja eksport ei ole sees. Jäätmekütus ei ole taastuvaks arvatud (taastuv osa pole tabelis eraldatud) ja kuulub „Muu“ alla; viimane aasta võib olla esialgne.' });
      const a = at(E, 2010) || first(E), b = last(E);
      const os = (row) => 100 * row['Põlevkivi ja põlevkiviproduktid'] / row.total;
      C.punch(host, `Taastuvate osakaal elektritootmises ${moved(a.renewable_share_pct, b.renewable_share_pct)} ${fmt(a.renewable_share_pct, 0)}%-lt (${a.year}) ${fmt(b.renewable_share_pct, 0)}%-ni (${b.year}) ja põlevkivi osa ${moved(os(a), os(b))} ${fmt(os(a), 0)}%-lt ${fmt(os(b), 0)}%-ni. Samal ajal ${moved(a.total, b.total)} kogutoodang ${fmt(a.total / 1000, 1)} TWh-lt ${fmt(b.total / 1000, 1)} TWh-ni.`);
    },
    entrade(host) {
      const T = d.electricity_trade; if (!T || !T.length) return;
      const twh = (v) => fmt(v / 1000, 1), use = (r) => r.production + r.imports - r.exports;
      C.lines(host, { title: 'Elektri toodang ja vajadus', subtitle: 'TWh aastas; vajadus = toodang + import − eksport.', unit: 'TWh', dec: 1, axisDec: 0, nName: '–',
        series: [{ label: 'Toodang', color: SLOTS[0], data: T.map((r) => ({ year: r.year, value: r.production / 1000, extra: `import ${twh(r.imports)}, eksport ${twh(r.exports)} TWh` })) }, { label: 'Vajadus', color: SLOTS[1], data: T.map((r) => ({ year: r.year, value: use(r) / 1000, extra: `import ${twh(r.imports)}, eksport ${twh(r.exports)} TWh` })) }],
        note: 'Vajaduse sees on ka elektrijaamade omatarve ja võrgukadu. Kui toodang on vajadusest väiksem, tuli puudujääk impordist. Import ja eksport hõlmavad ka Eestit läbivat elektrit. Viimane aasta võib olla esialgne.' });
      const l = last(T), net = l.imports - l.exports, exporter = T.filter((r) => r.exports > r.imports);
      C.punch(host, `${l.year}. aastal ${net > 0 ? `kattis netoimport ${fmt(100 * net / use(l), 0)}% Eesti elektrivajadusest` : `müüs Eesti elektrit rohkem, kui ostis: ${twh(-net)} TWh`}.${net > 0 && exporter.length ? ` Viimati oli eksport impordist suurem ${last(exporter).year}. aastal.` : ''}`);
    },
    enshares(host) {
      const S = d.shares && d.shares.years; if (!S || !S.length) return;
      const mk = (key, label, color) => ({ label, color, data: S.filter((r) => r[key] != null).map((r) => ({ year: r.year, value: r[key] })) });
      C.lines(host, { title: 'Taastuvenergia ametlik osakaal', subtitle: '% energia lõpptarbimisest, elektril ja küttel vastava valdkonna tarbimisest; ELi eesmärkide näitaja (SHARES).', unit: '%', dec: 1, axisDec: 0, nName: '–',
        series: [mk('total', 'Eesti kokku', SLOTS[0]), mk('eu_total', 'EL27 kokku', GREY), mk('electricity', 'Eesti elekter', SLOTS[2]), mk('heating', 'Eesti küte ja jahutus', SLOTS[1])],
        note: 'Eurostati avaldatud arvud, siin ümber arvutamata. Näitaja erineb energiabilansist arvutatud osakaalust, sest nimetaja on lõpptarbimine, tuule- ja hüdroenergia on ühtlustatud ning arvesse lähevad ka soojuspumbad. Viimane aasta võib olla esialgne.' });
      const a = first(S), b = last(S);
      C.punch(host, `Taastuvenergia ametlik osakaal Eestis ${moved(a.total, b.total)} ${fmt(a.total, 0)}%-lt (${a.year}) ${fmt(b.total, 0)}%-ni (${b.year})${b.eu_total != null ? `; ELis oli see ${fmt(b.eu_total, 0)}%` : ''}.`);
    },
    encap(host) {
      const mk = (code, label, color) => ({ label, color, data: CAP.filter((r) => r[code] != null).map((r) => ({ year: r.year, value: r[code], n: 0, extra: '' })) });
      C.lines(host, { title: 'Elektrijaamade paigaldatud võimsus', subtitle: 'Paigaldatud elektrivõimsus, MW; kõik elektrijaamad peale päikeseelektrijaamade.', unit: 'MW', dec: 0, axisDec: 0, nName: '–', series: [mk('ELCAP_I_THRM', 'Soojuselektrijaamad', SLOTS[1]), mk('CAP_I_WIND', 'Tuuleelektrijaamad', SLOTS[0]), mk('CAP_I_HYDR', 'Hüdroelektrijaamad', SLOTS[2])],
        note: 'Päikeseelektrijaamu Statistikaameti tabelis KE032 ei ole. Võimsus näitab suurimat võimalikku, mitte tegelikku toodangut.' });
      const w = CAP.filter((r) => r.CAP_I_WIND > 0), a = first(w), b = last(w);
      C.punch(host, `Tuuleelektrijaamade võimsus ${moved(a.CAP_I_WIND, b.CAP_I_WIND)} ${fmt(a.CAP_I_WIND, 0)} MW-lt (${a.year}) ${fmt(b.CAP_I_WIND, 0)} MW-ni (${b.year}); soojuselektrijaamade elektrivõimsus on ${fmt(last(CAP).ELCAP_I_THRM, 0)} MW.`);
    },
    ghgsec(host) {
      const G = d.ghg; if (!G) return;
      const keys = ['Energia', 'Tööstusprotsessid ja tootekasutus', 'Põllumajandus', 'Jäätmed', 'Muu'];
      stack(host, G.sectors, keys, { scale: 1, unit: 'Mt CO₂e', dec: 1, colors: { Energia: SLOTS[3], 'Tööstusprotsessid ja tootekasutus': GREY, 'Põllumajandus': SLOTS[1], 'Jäätmed': SLOTS[2], Muu: C.PAL.GREY_LO }, title: 'Kasvuhoonegaaside heide sektoriti', subtitle: 'Eesti heide ilma maakasutuse ja metsanduseta (LULUCF), Mt CO₂ ekvivalenti aastas.', note: 'Riiklik inventuur (mitte Keskkonnaagentuuri mõõtmine); viimane aasta võib olla esialgne. Rahvusvaheline lennundus ja laevandus ei ole kogusummas.' });
      const a = first(G.sectors), b = last(G.sectors), L = G.lulucf.filter((r) => r.lulucf != null), lb = last(L);
      C.punch(host, `Eesti kasvuhoonegaaside heide ${moved(a.total, b.total)} ${fmt(a.total, 1)} miljonilt tonnilt (${a.year}) ${fmt(b.total, 1)} miljoni tonnini (${b.year}) ehk ${sgn(100 * (b.total / a.total - 1), 0)}%; energiasektor annab sellest ${fmt(100 * b.Energia / b.total, 0)}%. Lisaks oli maakasutus ja metsandus ${lb.year}. aastal ${lb.lulucf < 0 ? 'netosiduja' : 'netoallikas'} (${fmt(Math.abs(lb.lulucf), 1)} mln t).`);
    },
    ghgen(host) {
      const G = d.ghg; if (!G) return;
      const keys = ['Energiatööstus (elekter, soojus, rafineerimine)', 'Töötlev tööstus ja ehitus', 'Transport', 'Kodumajapidamised, teenindus, põllumajandus', 'Fugitiivsed heited', 'Muu'];
      const colors = { [keys[0]]: SLOTS[3], [keys[1]]: GREY, Transport: SLOTS[0], [keys[3]]: SLOTS[1], [keys[4]]: SLOTS[2], Muu: C.PAL.GREY_LO };
      stack(host, G.energy, keys, { scale: 1, unit: 'Mt CO₂e', dec: 1, colors, title: 'Energiasektori kasvuhoonegaaside heide', subtitle: 'Energiasektori (CRF 1) heide alamsektorite kaupa, Mt CO₂ ekvivalenti aastas.', note: 'Energiatööstus on elektri ja sooja tootmine, rafineerimine ning tahkete kütuste tootmine. Fugitiivsed heited on lekked kütuste kaevandamisel, hoidmisel ja transpordil. Heide on arvestatud seal, kus kütus põletati, mitte seal, kus energia tarbiti.' });
      const a = first(G.energy), b = last(G.energy);
      const top = keys.slice(0, 5).map((k) => [k, b[k]]).sort((x, y) => y[1] - x[1])[0];
      C.punch(host, `Energiasektori heide ${moved(a.energy, b.energy)} ${fmt(a.energy, 1)} miljonilt tonnilt (${a.year}) ${fmt(b.energy, 1)} miljoni tonnini (${b.year}). Suurim osa on ${top[0].split(' (')[0].toLowerCase()} (${fmt(100 * top[1] / b.energy, 0)}%).`);
    },
    ghgidx(host) {
      const G = d.ghg; if (!G) return;
      const mk = (key, label, color) => ({ label, color, data: G.comparison.filter((r) => r[key] != null).map((r) => ({ year: r.year, value: r[key], n: 0, extra: '' })) });
      C.lines(host, { title: 'Kasvuhoonegaaside heide võrreldes 1990. aastaga', subtitle: 'Indeks, 1990 = 100; ilma maakasutuse ja metsanduseta (LULUCF).', unit: '', dec: 0, axisDec: 0, nName: '–', series: [mk('ee_total', 'Eesti kokku', SLOTS[0]), mk('ee_energy', 'Eesti energiasektor', SLOTS[1]), mk('eu_total', 'EL27 kokku', GREY)], ref: { value: 100, label: '1990 = 100' },
        note: 'Indeks näitab muutust, mitte heite suurust ega põhjust.' });
      const b = last(G.comparison);
      const d90 = (v) => `${sgn(v - 100, 0)}%`, e93 = G.comparison.find((r) => r.year === 1993);
      C.punch(host, `Eesti heide on 1990. aastaga võrreldes muutunud ${d90(b.ee_total)} ja EL27 oma ${d90(b.eu_total)} (${b.year}).${e93 ? ` Eestis oli muutus juba 1993. aastaks ${d90(e93.ee_total)}.` : ''}`);
    },
    hchp(host) {
      const H = d.heat; if (!H) return;
      const mk = (code, label, color) => ({ label, color, data: H.chp.filter((r) => r[code] != null).map((r) => ({ year: r.year, value: r[code], n: 0, extra: '' })) });
      C.lines(host, { title: 'Koostootmisjaamade toodang', subtitle: 'Koostootmisjaamade toodetud soojus- ja elektrienergia, GWh aastas (Statistikaamet, KE034).', unit: 'GWh', dec: 0, axisDec: 0, nName: '–', series: [mk('PROD_H_CHP', 'Soojusenergia', SLOTS[1]), mk('PROD_E_CHP', 'Elektrienergia', SLOTS[0])],
        note: 'Koostootmisjaam toodab korraga soojust ja elektrit. 2003. aasta andmed tabelis puuduvad. Viimane aasta võib olla esialgne.' });
      const h = H.chp.filter((r) => r.PROD_H_CHP != null), a = at(h, 2010) || first(h), b = last(h);
      C.punch(host, `Koostootmisjaamade soojatoodang ${moved(a.PROD_H_CHP, b.PROD_H_CHP)} ${fmt(a.PROD_H_CHP, 0)} GWh-lt (${a.year}) ${fmt(b.PROD_H_CHP, 0)} GWh-ni (${b.year}) ja elektritoodang ${moved(a.PROD_E_CHP, b.PROD_E_CHP)} ${fmt(a.PROD_E_CHP, 0)} GWh-lt ${fmt(b.PROD_E_CHP, 0)} GWh-ni.`);
    },
    hfuel(host) {
      const H = d.heat; if (!H) return;
      const keys = ['Põlevkivi ja põlevkiviproduktid', 'Maagaas', 'Biomass ja biogaas', 'Kivisüsi ja turvas', 'Jäätmekütus', 'Muud taastuvad'];
      const colors = { 'Põlevkivi ja põlevkiviproduktid': SLOTS[3], Maagaas: GREY, 'Biomass ja biogaas': SLOTS[1], 'Kivisüsi ja turvas': C.PAL.GREY_HI, 'Jäätmekütus': SLOTS[2], 'Muud taastuvad': SLOTS[0] };
      const FU = H.fuels.filter((r) => r.output_to_fuel == null || r.output_to_fuel <= 1.2);
      if (!FU.length) { host.innerHTML = '<p class="viz-note">Koostootmisjaamade kütuse andmed on kõigil aastatel puudulikud.</p>'; return; }
      stack(host, FU, keys, { scale: 1000, unit: 'PJ', dec: 1, colors, title: 'Koostootmisjaamade kütus', subtitle: 'Koostootmisjaamades tarbitud kütuse energia kütuseliigi järgi, PJ aastas (Statistikaamet, KE035).', note: 'Taastuvaks on loetud biomass, biogaas ja muud taastuvad allikad; jäätmekütust ei loeta taastuvaks (taastuv osa ei ole tabelis eraldatud). Aastad, mil koostootmise kasulik toodang ületab kütuse energia (puudulikud kütuseandmed, nt enne 2011), on välja jäetud. Viimane aasta võib olla esialgne.' });
      /* One fuel growing tenfold in the last year is a break in the data until its owner says otherwise. */
      const l0 = FU[FU.length - 2], l1 = last(FU), jump = l0 && l0.Maagaas > 0 && l1.Maagaas > 10 * l0.Maagaas;
      const a = first(FU), b = jump ? l0 : l1;
      const os = (row) => 100 * row['Põlevkivi ja põlevkiviproduktid'] / row.total_tj;
      const warn = jump ? ` ${l1.year}. aasta andmed vajavad kontrolli: maagaasi kulu on ${fmt(l0.Maagaas / 1000, 1)} PJ asemel ${fmt(l1.Maagaas / 1000, 1)} PJ.` : '';
      C.punch(host, `Taastuvate osa koostootmisjaamade kütuses ${moved(a.renewable_share_pct, b.renewable_share_pct)} ${fmt(a.renewable_share_pct, 0)}%-lt (${a.year}) ${fmt(b.renewable_share_pct, 0)}%-ni (${b.year}) ja põlevkivi osa ${moved(os(a), os(b))} ${fmt(os(a), 0)}%-lt ${fmt(os(b), 0)}%-ni.${warn}`);
    },
    hyear(host) {
      const H = d.heat; if (!H) return;
      const A = H.monthly.annual;
      const mk = (key, label, color) => ({ label, color, data: A.filter((r) => r[key] != null).map((r) => ({ year: r.year, value: r[key], n: 0, extra: '' })) });
      C.lines(host, { title: 'Soojus- ja elektrienergia toodang', subtitle: 'Kuise toodangu aastasumma (ainult täisaastad), GWh (Statistikaamet, KE20).', unit: 'GWh', dec: 0, axisDec: 0, nName: '–', series: [mk('heat_gwh', 'Soojusenergia', SLOTS[1]), mk('electricity_gwh', 'Elektrienergia', SLOTS[0])],
        note: 'Soojatoodang muutus 2003. ja 2018. aastal hüppeliselt ilma vastava ilmamuutuseta; tõenäoliselt muutus statistika koostamine (kinnitamata), seega ei ole aastad enne ja pärast hüpet võrreldavad. Soojatoodang sõltub ka talve külmusest.' });
      /* From the last break in the heat series on; see HEAT_BREAKS in derived_analysis.py. */
      const h = A.filter((r) => r.year >= 2018 && r.heat_gwh != null), b = last(h), all = h.map((r) => r.heat_gwh);
      if (b) C.punch(host, `Soojust toodeti ${b.year}. aastal ${fmt(b.heat_gwh, 0)} GWh; ${first(h).year}–${b.year} on aastane toodang olnud ${fmt(Math.min(...all), 0)}–${fmt(Math.max(...all), 0)} GWh. Elektritoodang ${moved(first(h).electricity_gwh, b.electricity_gwh)} samal ajal ${fmt(first(h).electricity_gwh, 0)} GWh-lt ${fmt(b.electricity_gwh, 0)} GWh-ni.`);
    },
    hmonth(host) {
      const H = d.heat; if (!H || !H.monthly.profile.length) return;
      const cols = [SLOTS[2], SLOTS[1], SLOTS[0]];
      const series = H.monthly.profile.map((p, i) => ({ label: String(p.year), color: cols[i % cols.length], data: p.months.map((v, m) => ({ year: m + 1, value: v, n: 0, extra: '' })) }));
      C.lines(host, { title: 'Soojatoodang kuude kaupa', subtitle: 'Kuine soojatoodang, GWh kuus; kolm viimast täisaastat.', xHead: 'Kuu', xName: (m) => MONTHS[m - 1], unit: 'GWh', dec: 0, axisDec: 0, nName: '–', series,
        note: 'Suurem osa soojusest toodetakse kütteperioodil.' });
      const p = last(H.monthly.profile), mx = Math.max(...p.months), mn = Math.min(...p.months);
      const name = (v) => `${MONTHS[p.months.indexOf(v)]}, ${fmt(v, 0)} GWh`;
      C.punch(host, `Kõige rohkem soojust kuus (${name(mx)}) toodeti ${p.year}. aastal ${fmt(mx / mn, 1)} korda rohkem kui kõige vähem (${name(mn)}).`);
    },
    enmethods(host) {
      const day = d.meta.generated_utc.slice(0, 10).split('-').reverse().join('.');
      host.innerHTML = `<div class="methods"><b>Andmed ja meetod</b> <span class="review-flag">valdkonnaekspert ülevaatamata</span>
        <p><b>Allikas:</b> Statistikaamet (tabelid KE0240, KE033, KE032, KE034, KE035, KE20) ja Eurostat (env_air_gge, riiklik kasvuhoonegaaside inventuur${d.shares ? '; nrg_ind_ren, taastuvenergia ametlik osakaal' : ''}). Need on ametlik statistika, mitte Keskkonnaagentuuri mõõtmised. Analüüsitud ${day}.</p>
        <p><b>Taastuvad allikad:</b> hüdro, tuul, päike, biomass, biogaas, vedelad biokütused ja olmejäätmete taastuv osa. Elektri ja koostootmise tabelites ei ole jäätmekütuse taastuv osa eraldi, seepärast seal jäätmeid taastuvaks ei loeta. Ametlik ELi näitaja (SHARES) arvestab lisaks soojuspumpasid ning normaliseerib tuule- ja hüdroenergiat.</p>
        <p><b>Energiabilanss:</b> ekspordi ja varude märk on tuletatud bilansi enda summast (jääk ${fmt(100 * d.signs.residual_share, 3)}%). Elekter ja soojus on kaubanduse saldona.</p>
        <p><b>Soojus:</b> kuutabel hõlmab kõiki tootjaid ja aastasumma on arvutatud ainult 12 kuu olemasolul. Koostootmise kütuse graafikult on välja jäetud aastad, mil toodang ületas kütuse energiat rohkem kui 1,2 korda.</p>
        <p><b>Kasvuhoonegaasid:</b> kõik gaasid CO₂ ekvivalendina; rahvusvaheline lennundus ja laevandus ei ole sees.</p></div>`;
    },
  };
  return builders;
});
