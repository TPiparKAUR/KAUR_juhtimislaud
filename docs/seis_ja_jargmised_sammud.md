# Seis ja järgmised sammud (uuendatud 2026-12-25)

Selle faili eesmärk on lasta jätkata ilma varasemat vestlust lugemata. Kõik analüüsid jooksevad GitHub
Actionsis (sandbox ei pääse Eesti hostidele); tulemused loetakse harudest `git fetch origin <haru>` +
`git show origin/<haru>:<fail>`.

## Valmis analüüsilehed (saidil)

Töövood, sisendid ja nende järjekord on failis `data/andmevood.toml` (kontrollitud testiga).

| Leht | Analüüsid (plokkide järjekorras) |
|---|---|
| ilm-ja-kliima | kliima |
| energeetika | energiabilanss, elekter, soojus ja KHG (energy) |
| valisohk | õhuseire (monitoring); käitiste õhuheited (airenergy) |
| mets | SMI metsainventuur (forest); puude võrad (monitoring) |
| liigid | kaitsealused liigid (nature); linnud, suurkiskjate andmete piirangud (monitoring) |
| okosusteemid | kaitsealad, elupaigad, vääriselupaigad (nature) |
| vesi | veekogumite seisund (water); veekvaliteet (monitoring); jõed (hydro); veekasutus (wateruse) |
| muld-ja-maahoive | mullaseire (monitoring) |
| jaatmed | riigi jäätmestatistika (waste); ringmajandus (circular) |

Iga lehe alguses on plokk „Probleem lühidalt“ (`site_problems.py`): miks, kui suur, siht ja mida me ei tea. Suurus
arvutatakse andmetest, siht viitab õigusaktile. Taastuvenergia siht (65%, 2030) on ka failis `derived_analysis.py`:
kui seadust muudetakse, paranda mõlemad.

`pages.yml` ehitab lehe tulemusharudest ja peatub, kui mõni tulemus või plokk puudub. Andmed on seisuga
05.–28.10.2026, energeetika 22.12.2026, loodus 23.12.2026 ja vesi 28.12.2026.

**Andmete uuendamine:** ainult kasutaja käsul. `uv run python refresh.py all` näitab plaani, `--run` käivitab selle;
GitHubis on sama nupp „Refresh analyses (on command)“. Kõik analüüsid kestavad hinnanguliselt neli tundi. Ajastus on ainult
varasemal roomajal `crawl.yml` (kord kuus); see ei muuda lehe andmeid. Töövood avaldavad tulemuse skriptiga
`publish_result.py`. Esimene päris uuendus oli 22.12.2026 (`energy`, 2 minutit): õnnestus.

**Kontrollitud 22.12.2026:** energeetika teine uuendus tõi elektri impordi ja ekspordi ning taastuvenergia ametliku osakaalu.
Töövoog „Air station probe“ näitas, et kõik 13 õhuseirejaama on seirejaamade registris (`f_seirejaamad`), kuid tüübi väljad on
tühjad. Jaama tüüp (linn, liiklus, taust) tuleb küsida õhuseire andmete haldajalt; enne seda graafikut ei tee.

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
- Vee leht (2026-12-22): 34 graafikust 23. Veekasutuse „jaotamata“ osa on tabeli enda veekadu (`veekadu`). Eksperdilt: miks
  hilisem hinnang on järvedel nii palju halvem ja kas põhjaveekogumite koodid 2014 ja 2020 saab omavahel siduda.
- Põhjaveebilanss: varu (`varu_t1_olme`) ühik m³/ööpäevas kinnitamata; varu kehtib veemaardlatele; ekspert peab kinnitama, kas suhe võtt/varu on kasutatav näitaja.
- Jäätmetabeli märked (`biojaatmed_lipp` jt) hõlmavad kirjeid, mille liik pole selle voo jäätmed (nt segaolmejäätmed ja sõnnik biojäätmete märkega).
- Jäätmebilanss klapib (laoseis + teke + import = käitlus + eksport + laoseis, vahe kuni 36 t aastas), seega käitlusviise võib liita.
  Eksperdilt: kas taaskasutuse toimingute rühmad jäätmete lehel on sobivad ja miks 2014. aasta laoseis ei klapi (4,5 korda).
- Jäätmetabeli negatiivsed read.
- Natura SDF säilimishinnangu seos EL aruandluse seisundiga.
- Mullaseire: pH meetodi märge muutus 2018 (kas KCl-lahus jäi samaks?), vase ja teiste metallide labori meetod vahetus. Mediaan 2002–2006 → 2022–2026 pH 6,6 → 6,3 ja Corg 1,86% → 2,60% ei ole paarisvõrdlus (proovikohad erinevad); ekspert peab kinnitama.
- Välisõhu leht (2026-12-22): 16 graafikust 7. Eksperdilt: miks on käitiste aruannetes sama allika, aine ja kütuse kohta
  mitu rida (CO 2022: 68% kogusest); kas tegevusalade lühinimed sobivad (1A1c „Kütuste tootmine“, 3Dc „Muu põllumajandus“);
  kas 2024. aasta 25 tolmust päeva olid looduslikku päritolu. NO₂ ja PM2,5 samade jaamade võrdlus tekib järgmise
  seireandmete uuendusega (`air_analysis.paired` jätab nüüd ühe jaamaga aastad välja).
- Välisõhu seire: jaama tüüp (linn/liiklus/taust) ja mõõtmise samm tabelis puuduvad; plii µg/m³ märgisega read on tõenäoliselt ng/m³ (ühiku märgistus tuleb andmeomanikul kinnitada); ppbv read on välja jäetud.
- Lindude indeks: lihtsustatud ahelindeks punktloendustest; ekspert peab kinnitama meetodi (TRIM vs ahelindeks), punktide valiku, liigivaliku ja äärmuslike liikide (nt piiritaja, aed-roolind) käsitluse.
- Suurkiskjad: jahipiirkondade vaatlustabelis muutub aruandluse struktuur (aruandvaid piirkondi sadadest üheni, indikaatorid ainult mõnel aastal); vaja meetodi kirjeldust ja struktuurimuutuste selgitust Keskkonnaagentuurilt.
- Metsa bilanss: tagavara muutus 2019–2024 on umbes 10 mln m³ aastas (±2,2) väiksem kui juurdekasv miinus raie. Kas juurdekasv on bruto ja kas looduslik suremus on eraldi? Eraldi bilansigraafikut enne vastust ei avaldata;
  juurdekasvu ja raie graafik ütleb alates 2026-12-23, et need arvud ei klapi (2015–2024: +49 ja −31 mln m³).
- Kaitsealade pindala (lahendatud 23.12.2026): kuus rahvusparki, 198 375 ha maad, 2 845 ha siseveekogusid ja 93 612 ha merd,
  kokku 294 832 ha. EUNIS-e 244 754 ha on vananenud: Alutaguse on nüüd 69 768 ha (ERR annab laienduse järel sama arvu) ja
  Vilsandi 48 595 ha (Protected Planet sama). Merelaiendus Vilsandil (18 259 ha) on kavandatav ja arvutusest väljas.
- Rangelt kaitstav mets kasvas 11% → 20% metsamaast (2014 → 2024). Eksperdilt: kui palju on sellest ümberliigitamine?
- Natura elupaikade hinnang on 2010 → 2026 90% juhtudest sama. Eksperdilt: kas hinnanguid on vahepeal uuendatud?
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

## Ekspertküsimuste vastused (2026-12-24, valdkonnaeksperdi kinnitus puudub)

- **Mets:** tabeli juurdekasv on ilma suremust maha arvamata (6,6 m³/ha; SMI 2025 ettekandes juurdekasv 6,3 ja netojuurdekasv
  umbes 4,5). Suremus (~4 mln m³ aastas, loetud graafikult) seletab umbes poole vahest. SMI 2025 arvutas tagavara ümber: 2024. aastal
  465, mitte 453 mln m³. Metsa andmed tuleb uuendada, kui uus arvutus on avaandmetes.
- **Järved:** varasem oletus (elavhõbe kalades) ei pidanud paika. Vee andmed uuendati 28.12.2026: 78 järvest ei olnud elustik või vee
  omadused korras 58-l (2015: 39), ainult ohtlike ainete tõttu jäi hea seisund saavutamata 6-l, põhjus on märkimata 7-l.
  Eelvaade (haru `water-preview`, `lake_elements.py`): ökoloogiline seisund oli hea 39 → 20 järvel, kuid samade järvede üksikud osad ei
  halvenenud: fütoplankton hea 52 → 55 (71 järve), põhjaloomad 47 → 54 (69), suurtaimed 49 → 45 (68), vee omadused 27 → 27 (44).
  Hinnatud osi on hiljem rohkem (vee omadused 27 → 78, kalad 2 → 54 järvel samas hinnangus). Tõenäoline tõlgendus: halvem klass tuleb suurel
  määral põhjalikumast hindamisest (kinnitamata). Eksperdilt: kas see on õige.
- **Põhjavesi:** lisandus 2026. aasta hinnang: hea 24/31 (2020: 13), halb 7 (2020: 8), klass „Ohustatud“ 0 (2020: 10). Eksperdilt: kas klassi
  „Ohustatud“ enam ei kasutata ja kas 2020. ja 2026. aasta kogumid on samad.
- **Transport 2025 (+15%):** selgitust ei leitud; tööstus ja äri vähenesid samal ajal 3,5 PJ. Küsida Statistikaametilt.
- **Jäätmed:** ühik on tonn (2024: 14,59 mln t; 2022: 65% / 32% / 1,4% klapib keskkonnaülevaatega). Lahtised: taaskasutuse viis rühma
  ja laoseisu hüpe 2014 → 2015.
- **Õhujaamad:** linn 6 (Liivalaia, Õismäe, Kopli, Tartu, Narva, Kohtla-Järve), taust 4 (Lahemaa, Vilsandi, Saarejärve, Tahkuse); kolm jaama
  13-st on tuvastamata.
