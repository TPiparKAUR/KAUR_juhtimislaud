/* Renders the water-body status analysis from data/water.json into [data-water] hosts. */
window.KaurCharts.mount('water', (d) => {
  'use strict';
  const C = window.KaurCharts, { fmt, moved } = C;
  const p = d.paired, base = d.meta.baseline_year, pr = d.pressures;
  const share = (a, b) => 100 * a / b;
  const big = Math.max(...d.by_year.map((r) => r.n)), full = d.by_year.filter((r) => r.n >= 0.7 * big), f0 = full[0], f1 = full[full.length - 1];
  const rng = p.later_years ? `${p.later_years.min}–${p.later_years.max}` : 'hilisem';
  const top = pr.by_sector[0], topImp = pr.by_impact[0];
  const gw = d.groundwater.years, gwLast = Object.keys(gw).pop();
  const pct = (v) => `${fmt(v, 0)}%`;
  const good = (y, part) => pct(share(gw[y][part][1], gw[y].n));
  const lakes = p.by_group['Järv'];
  // The register's impact names are too long for a chart label.
  const IMPACT = { 'Morfoloogiliste tingimuste tõttu muutunud elupaigad (sh tõkestamatus)': 'Muudetud säng, kaldad või tõkked', 'Hüdroloogiliste tingimuste tõttu muutunud elupaigad': 'Muudetud veerežiim' };
  const impacts = pr.by_impact.map((r) => ({ ...r, name: IMPACT[r.name] || r.name }));

  const builders = {
    findings(host) {
      const li = [`<li><b>Mida see on:</b> jõgede, järvede ja rannikumere seisundi hinnang viies klassis väga heast väga halvani. Hinnatav üksus on veekogum: terve järv või jõe lõik.</li>`];
      if (f0 && f1) li.push(`<li><b>Pinnavesi:</b> ${pct(100 * f1.share_good)} veekogumitest oli heas või väga heas seisundis (${f1.year}, viimane täielik hinnang).</li>`);
      if (p.all.n) li.push(`<li><b>Hiljem uuesti hinnatud ${fmt(p.all.n, 0)} veekogumit:</b> ${fmt(p.all.worsened, 0)} halvenes ja ${fmt(p.all.improved, 0)} paranes. Põhjust andmed ei näita: muutunud võib olla seisund või hindamise viis.</li>`);
      if (top) li.push(`<li><b>Surve veele:</b> kõige sagedamini on märgitud ${top.name.toLowerCase()} (${pct(share(top.bodies, pr.assessed_bodies))} veekogumitest).</li>`);
      if (gwLast) li.push(`<li><b>Põhjavesi:</b> ${good(gwLast, 'counts')} põhjaveekogumitest oli heas seisundis (${gwLast}).</li>`);
      host.innerHTML = `<ul class="findings">${li.join('')}</ul>`;
    },
    status(host) {
      C.waterStatus(host, d, full);
      C.punch(host, f0 && f1 && f0 !== f1 ? `Heas või väga heas seisundis veekogumite osa ${moved(f0.share_good, f1.share_good)} ${pct(100 * f0.share_good)}-lt (${f0.year}) ${pct(100 * f1.share_good)}-ni (${f1.year}).` : 'Kõiki veekogumeid on hinnatud liiga vähestel aastatel, et muutust näidata.');
    },
    paired(host) {
      if (!p.all.n) return;
      C.waterPaired(host, d);
      C.punch(host, `${p.all.worsened > p.all.improved ? 'Rohkem veekogumeid halvenes kui paranes' : 'Halvenes sama palju või vähem veekogumeid kui paranes'}: ${pct(share(p.all.worsened, p.all.n))} ja ${pct(share(p.all.improved, p.all.n))} uuesti hinnatud ${fmt(p.all.n, 0)}-st.${lakes && lakes.n ? ` Järvedest halvenes ${pct(share(lakes.worsened, lakes.n))}.` : ''}`);
    },
    causes(host) {
      const groups = d.causes.filter((g) => g.n >= 20); // shares of a few bodies would mislead
      if (!groups.length) return;
      const NAME = { Vooluveekogu: 'Jõed', Järv: 'Järved', Meri: 'Rannikumeri' }, KEYS = ['good', 'ecological', 'chemical', 'both', 'unknown'];
      const row = (g, part, when) => ({ name: `${NAME[g.group]}, ${when}`, n: g.n, pct: KEYS.map((k) => 100 * g[part][k] / g.n) });
      C.shareBars(host, { title: 'Miks veekogud ei ole heas seisundis', subtitle: `% samadest veekogumitest ${base}. aastal ja viimases hilisemas hinnangus.`, nameHead: 'Veekogu liik', countHead: 'Veekogumeid',
        parts: [['Heas seisundis', C.PAL.CLS[2]], ['Elustik või vee omadused', C.SLOTS[0]], ['Ohtlikud ained', C.SLOTS[1]], ['Mõlemad', C.SLOTS[3]], ['Põhjus märkimata', C.PAL.GREY_LO]].map(([label, color]) => ({ label, color })),
        rows: groups.flatMap((g) => [row(g, 'before', base), row(g, 'after', 'hiljem')]),
        note: `Elustik ja vee omadused = ökoloogiline seisund, ohtlikud ained = keemiline seisund. Koondhinnang võetakse neist halvema järgi. Ohtlikke aineid oli hinnatud: ${groups.map((g) => `${NAME[g.group].toLowerCase()} ${g.before.chemical_assessed} (${base}) ja ${g.after.chemical_assessed} (hiljem) ${g.n}-st`).join('; ')}.` });
      const g = groups.find((x) => x.group === 'Järv') || groups[0], name = NAME[g.group], eco = (part) => g[part].ecological + g[part].both;
      C.punch(host, `${name}: elustik või vee omadused ei olnud korras ${fmt(eco('after'), 0)} veekogumil ${fmt(g.n, 0)}-st (${base}: ${fmt(eco('before'), 0)}). Ainult ohtlike ainete tõttu jäi hea seisund saavutamata ${fmt(g.after.chemical, 0)} veekogumil.`);
    },
    sectors(host) {
      if (!top) return;
      C.waterBars(host, { rows: pr.by_sector, total: pr.assessed_bodies, title: 'Mis tegevused veekogumeid mõjutavad', subtitle: `% ${fmt(pr.assessed_bodies, 0)} hinnatud veekogumist, millel on märgitud selle tegevusala oluline surve.`, color: C.SLOTS[3],
        note: 'Ühel veekogumil võib olla mitu survet, seega osad kokku annavad üle 100%. „Teadmata“ tähendab, et tegevusala ei ole kirjas. Surve olulisust hindavad eksperdid; see ei näita, kui suur on mõju.' });
      C.punch(host, `Kõige rohkem veekogumeid mõjutab ${top.name.toLowerCase()}: oluline surve on märgitud ${pct(share(top.bodies, pr.assessed_bodies))} veekogumitest.`);
    },
    impacts(host) {
      if (!topImp) return;
      C.waterBars(host, { rows: impacts, total: pr.assessed_bodies, title: 'Kuidas surve veekogumeid mõjutab', subtitle: '% hinnatud veekogumitest.', color: C.SLOTS[1],
        note: 'Ühel veekogumil võib olla mitu mõju. Muudetud säng ja veerežiim mõjutavad kalade ja teiste veeloomade elupaiku. Mõjude nimetused on lühendatud.' });
      const nutr = pr.by_impact.find((x) => x.name === 'Saastus toitainetega');
      C.punch(host, `Kõige sagedasem mõju on ${topImp.name.toLowerCase()} (${pct(share(topImp.bodies, pr.assessed_bodies))} veekogumitest).${nutr && nutr !== topImp ? ` Toitainetega saastus mõjutab ${pct(share(nutr.bodies, pr.assessed_bodies))}.` : ''}`);
    },
    groundwater(host) {
      if (!Object.keys(gw).length) return;
      C.waterGroundwater(host, d);
      const now = gw[gwLast], prev = gw[Object.keys(gw).filter((y) => y < String(gwLast)).pop()], prevYear = Object.keys(gw).find((y) => gw[y] === prev);
      const before = prev && prev.n === now.n ? ` (${prevYear}: ${fmt(prev.counts[3], 0)})` : '';
      C.punch(host, `${gwLast}. aastal oli halvas seisundis ${fmt(now.counts[3], 0)} põhjaveekogumit ${fmt(now.n, 0)}-st${before}. Vee keemiline seisund oli halb ${fmt(now.chemical[3], 0)} ja vee kogus ${fmt(now.quantity[3], 0)} kogumil.`);
    },
    methods(host) {
      host.innerHTML = `<div class="methods"><b>Andmed ja meetod</b> <span class="review-flag">valdkonnaekspert ülevaatamata</span>
        <p><b>Allikas:</b> Keskkonnaagentuuri avaandmed: veekogumite register, seisundihinnangud, survetegurid ja põhjaveekogumite seisund. Need on hinnangud, mitte mõõtmised. Analüüsitud ${d.meta.generated_utc.slice(0, 10).split('-').reverse().join('.')}.</p>
        <p><b>Arvutus:</b> osakaal on arvutatud veekogumitest, millel on seisundiklass. Muutuse graafik võrdleb samu veekogumeid ${base}. aastal ja viimasel hilisemal hindamisel.</p>
        <p><b>Piirangud:</b> pärast ${base}. aastat hinnatakse aastas ainult osa veekogumeid ja need ei ole juhuslikult valitud. Hindamise viis ja piirväärtused võivad ajas muutuda. Koondhinnang on ökoloogilise ja keemilise seisundi halvem tulemus (<a href="https://keskkonnaportaal.ee/et/keskkonnaulevaade/keskkonnaulevaade-vesi">keskkonnaülevaade</a>).</p></div>`;
    },
  };
  return builders;
});
