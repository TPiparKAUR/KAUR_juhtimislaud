# Seis ja järgmised sammud (uuendatud 2026-12-22)

Selle faili eesmärk on lasta jätkata ilma varasemat vestlust lugemata. Kõik analüüsid jooksevad GitHub
Actionsis (sandbox ei pääse Eesti hostidele); tulemused loetakse harudest `git fetch origin <haru>` +
`git show origin/<haru>:<fail>`.

## Valmis analüüsilehed (saidil)

Töövood, sisendid ja nende järjekord on failis `data/andmevood.toml` (kontrollitud testiga).

| Leht | Analüüsid (plokkide järjekorras) |
|---|---|
| ilm-ja-kliima | kliima |
| energeetika | energiabilanss, elekter, soojus ja KHG (energy); käitiste soojus ja elekter (airenergy) |
| valisohk | õhuseire (monitoring); käitiste õhuheited (airenergy) |
| mets | SMI metsainventuur (forest); puude võrad (monitoring) |
| liigid | Natura ja võõrliigid (nature); suurkiskjad, linnud, seire ulatus (monitoring) |
| okosusteemid | kaitsealad, elupaigad, vääriselupaigad (nature) |
| vesi | veekogumite seisund (water); veekvaliteet (monitoring); jõed (hydro); veekasutus (wateruse) |
| muld-ja-maahoive | mullaseire (monitoring) |
| jaatmed | riigi jäätmestatistika (waste); ringmajandus (circular) |

`pages.yml` ehitab lehe tulemusharudest ja peatub, kui mõni tulemus või plokk puudub. Andmed on seisuga
05.–28.10.2026, energeetika 22.12.2026.

**Andmete uuendamine:** ainult kasutaja käsul. `uv run python refresh.py all` näitab plaani, `--run` käivitab selle;
GitHubis on sama nupp „Refresh analyses (on command)“. Kõik analüüsid kestavad hinnanguliselt neli tundi. Ajastus on ainult
varasemal roomajal `crawl.yml` (kord kuus); see ei muuda lehe andmeid. Töövood avaldavad tulemuse skriptiga
`publish_result.py`. Esimene päris uuendus oli 22.12.2026 (`energy`, 2 minutit): õnnestus.

**Järgmised sammud (kood valmis, käivitatakse kasutaja käsul, pärast liitmist `main`-i):**

1. `uv run python refresh.py energy --run` (2–3 minutit): toob elektri impordi ja ekspordi (KE0240, E7000) ning taastuvenergia
   ametliku osakaalu (Eurostat `nrg_ind_ren`). Kaks graafikut ilmuvad energeetika lehele alles siis. Seejärel lisa
   `electricity_trade` ja `shares.years` kohustuslike plokkide hulka (`data/andmevood.toml`).
2. Töövoog „Air station probe“: kas seirejaamade registris on õhujaamade tüüp (linn, liiklus, taust). Lehte see ei muuda. Kui
   tüüpi ei ole, tuleb see küsida õhuseire andmete haldajalt; alles siis tasub graafikut teha.

**Ekspertide ülevaatus:** `uv run python review_sheet.py --site _site` teeb iga teema kohta CSV kõigi põhisõnumitega.

Plokk „Küsimused ja vastused“ (`derived_analysis.py`, `site_src/derived-page.js`) arvutatakse lehe ehitamisel avaldatud
tulemustest: 14 graafikut kuuel lehel. Litsentsid on failis `docs/litsentsid.md`.

## Uurimisdokumendid

- `docs/projekti_ulevaatus_2026-12.md`: vaatenurgad, kümme uut uurimisküsimust, prioriteetide tabel.
- `docs/head-tavad.md`: reeglid ja arendusvoorude logi (täiendada iga vooru lõpus).
- `docs/aastaraamatute_oppetunnid.md`: aastaraamatute ülesehitus, kümme põhimõtet (tõend/üldpraktika).
- `docs/aastaraamatute_graafikud.md`: jooniste ülevaade ja analüüs pealkirjade põhjal, soovitused.
- `docs/keskkonnaulevaated_analuus.md` + `docs/ulevaated_kaetus.md`: Tableau vaated, kasutus ja katvus.
- `docs/personad_ja_graafikute_ulevaade.md`: personad, graafikute kontroll, päris andmete leiud.

## Põhireeglid (kehtivad jätkuvalt)

- Eestikeelne tekst saidil, inglise keel koodis ja commit'ides; tõlgendused märgitud «kinnitamata»;
  ühikud, päritolu ja võrreldavus nähtavad; ei mingeid koordinaate, nimesid ega isikuandmeid.
- Iga graafik saab puänti (andmetest tuletatud ühe lause põhisõnum), mis ei väida rohkem kui andmed.
- Enne push'i: `uv run ruff check . && uv run ruff format --check . && uv run mypy . && uv run pytest -q`
  (iga käsk eraldi gate; varem lasti MyPy viga läbi).
- API: ≤20 000 rida päringu kohta, järjestatud lehitsemine, ühine `kaur-api` concurrency-grupp.

## Järgmised valdkonnad (prioriteedi järjekorras; põhjendus `keskkonnaulevaated_analuus.md`)

1. **Vesi (tehtud 2026-10-12)**: veekasutus, veevõtt, heitvesi, reoveekogumisalad, põhjaveebilanss. Avatud:
   eutrofeerumine (FÜKE N/P, ühik kinnitamata),
   reostuskoormus merre (merre jõudev osa).
2. **Jäätmed (tehtud 2026-10-06)**: olmejäätmed (ch 20), pakend (15 01), biojäätmete märge. Avatud:
   biojäätmete täpne definitsioon, olmejäätmete
   ametlik määratlus (võib erineda peatükist 20), märgete (sete, metall, probleemtooted) tähendus.
3. **Liigid / seire (osaliselt tehtud 2026-10-06)**: allikas leitud: `f_keskkonnaseire` (~10 mln rida, KESE
   keskkonnaseire pikk tabel: 2,9 mln liigiga ridu, 8,1 mln arvväärtust, 0,2 mln mõõtemääramatusega; ridu
   perioodil 1995–2025 ~9,7 mln). Samas tabelis on ka metsaseire, mulla-, vee-, põhjavee- ja välisõhuseire, mis
   katab mitu Tableau vaadet (metsaseire okka-/lehekadu, nitraat põhjavees, jõgede TN/TP, mullaseire).
   Samm 1: `monitoring_data.yml` (matriks aastate kaupa, kataloog näitaja × aasta × liik) →
   `monitoring-agg` artefakt + `monitoring-data-log` haru. Samm 2: kataloogi põhjal sihitud analüüsid.
   Lisaks: `f_rongastused` (1,3 mln rõngastust, 1995–2025; pingutuse näitaja, mitte arvukus).
4. **Mets**: üraskid, kaitstav mets.
5. Energeetika, muld ja maahõive, seire: välised allikad ja litsentsid.

## Avatud küsimused / ekspertide kinnitus

- Vee koondhinnangu koostis (ÖSE/KESE, ökoloogiline seisund vs potentsiaal); seisundiklassi muutus järvedes.
- SMI suhtelise vea tõlgendus (95% pool-laius) ja `periood` tähendus.
- ~~Veevõtu ja veekasutuse veeliikide erinevus~~ lahendatud 2026-10-12: registri veeliigi järgi on põhjaveevõtust enamus kaevandus- ja karjäärivesi.
- Põhjaveebilanss: varu (`varu_t1_olme`) ühik m³/ööpäevas kinnitamata; varu kehtib veemaardlatele; ekspert peab kinnitama, kas suhe võtt/varu on kasutatav näitaja.
- Jäätmetabeli märked (`biojaatmed_lipp` jt) hõlmavad kirjeid, mille liik pole selle voo jäätmed (nt segaolmejäätmed ja sõnnik biojäätmete märkega).
- Jäätmetabeli ühik (t), negatiivsed read, ohtlike jäätmete osakaalu hüpe 2019 → 2020.
- Natura SDF säilimishinnangu seos EL aruandluse seisundiga.
- Mullaseire meetodimuutused (pH, P, Cu, Corg): mediaan 2002–2006 → 2022–2026 pH 6,6 → 6,3 ja Corg 1,86% → 2,60% ei ole paarisvõrdlus (alad ja meetodid erinevad); ekspert peab kinnitama.
- Välisõhu seire: jaama tüüp (linn/liiklus/taust) ja mõõtmise samm tabelis puuduvad; plii µg/m³ märgisega read on tõenäoliselt ng/m³ (ühiku märgistus tuleb andmeomanikul kinnitada); ppbv read on välja jäetud.
- Lindude indeks: lihtsustatud ahelindeks punktloendustest; ekspert peab kinnitama meetodi (TRIM vs ahelindeks), punktide valiku, liigivaliku ja äärmuslike liikide (nt piiritaja, aed-roolind) käsitluse.
- Suurkiskjad: jahipiirkondade vaatlustabelis muutub aruandluse struktuur (aruandvaid piirkondi sadadest üheni, indikaatorid ainult mõnel aastal); vaja meetodi kirjeldust ja struktuurimuutuste selgitust Keskkonnaagentuurilt.
- Metsa bilanss: tagavara muutus 2019–2024 on umbes 10 mln m³ aastas (±2,2) väiksem kui juurdekasv miinus raie. Kas juurdekasv on bruto ja kas looduslik suremus on eraldi? Enne vastust graafikut ei avaldata.
- Korela jaama jõetemperatuur nihkub 2017 (jaam on jõgede soojenemise graafikust välja jäetud); põhjus vajab hüdroloogi selgitust.
- Soojatoodangu hüpped 2003 ja 2018 ei ole ilmaga seletatavad (sirgest välja jäetud); vajab Statistikaameti selgitust.
- Litsentsid: Statistikaameti ja Eurostati tingimused on loetud otsingutulemusest, mitte lehelt; KAUR-i litsents on „reeglina“ CC BY 4.0, andmestikuti kinnitamata.
- Üraskid: allikat avaandmetes ei leitud (otsitud API tabelite ja KESE kataloogi nimedest); vajab Metsaameti/Keskkonnaagentuuri metsakaitse seire andmeallikat.
- Energeetika: taastuvate osakaal ja energiasõltuvus on bilansist arvutatud (mitte SHARES / Eurostat); ekspert peab kinnitama definitsioonid ja Statistikaameti andmete litsentsi ja viitamise. Koostootmise maagaasi hüpe 2025 (275 → 7934 TJ) vajab Statistikaameti selgitust.
- Ringmajandus: jäätmete ühik (t) ja jäätmenimistu peatükkide 01/10 tõlgendus on eeldatud; ringleva materjali määr on Eurostatilt (ei ole Statistikaameti tabelist arvutatav). Soojatootmise kütuseandmed enne 2011 on puudulikud (Statistikaameti selgitus vajalik).
- KHG inventuur: viimase aasta (proxy) ja LULUCF-i (netoallikas 2024) tõlgendus vajab kliimaeksperdi kinnitust; EL27 võrdlus on indeksina.
- Aastaraamatute PDF-id ei ole repos (artefakt `yearbooks-raw`, 30 päeva); Soome, Island, Rootsi Skogsdata puuduvad.

## Seire (KESE) töövoog: kuidas jätkata

1. `monitoring_data.yml` (matriks, 32 aastatööd) → `monitoring-agg` artefakt (näitaja × aasta × liik, ridade arv,
   arvväärtuste summa/min/max) + haru `monitoring-data-log`. Täielik: 9 983 125 rida (27 tuhat rida ilma
   seireaja alguseta ei ole valitud).
2. `monitoring_catalog.yml` (input run_id) → haru `monitoring-catalog` (programmid, 29 rühma, näitajad, liigid).
3. `monitoring_extract.yml` (input: `naitaja_nimetus` väärtused eraldatud |-ga) → artefakt `monitoring-extract` ja
   kokkuvõte harul `monitoring-extract-summary`; väärtused võivad olla `vaartus_arv_moodetud` (arv) või
   `vaartus_muu` (klass/tekst), nt okka-/lehekadu.
4. `monitoring_analyse.yml` (input extract run_id) → `monitoring.json` harul `monitoring-analysis` (Mets ja Liigid).
Järgmised näitajad kataloogist: nitraat põhjavees, jõgede üldlämmastik/-fosfor (eutrofeerumine), mullaseire
raskmetallid (tehtud: Muld ja maahõive leht), välisõhu seire (tehtud: Välisõhk leht, jaamade aastakeskmised). Avatud küsimused: okka-/lehekao klassipiirid (ICP Forests?) ja hindajate kooskõla,
1993–1996 kõrge mändide kahjustusosakaal (meetod või proovialad), mis on „Liigi isendite arv“ hundil/karul
(vaatlused või jäljed?), lindude haudepaaride loenduse indeksi meetod.
