# Head tavad ja arendusvoorude logi

Täienda seda faili iga arendusvooru lõpus: lisa logisse uus kirje ja vajaduse korral reegel. Reegel jääb siia ainult siis,
kui sellel on põhjendus.

## Head tavad

### Väited ja graafikud
- **Põhisõnum arvutatakse andmetest, mitte ei kirjutata käsitsi.** Käsitsi arv või „kümme suurimat“ jääb andmete muutudes valeks.
- **Ära võrdle ainult esimest ja viimast aastat.** Rea ots on sageli erandlik; nimeta miinimum või võrdle kolme aasta keskmisi.
- **Põhjust väida ainult siis, kui andmed seda näitavad.** Muidu kirjuta, et põhjus ei ole andmetest näha.
- **Enne kui kirjutad „põhjus teadmata“, vaata, kas teine tabel selgitab.** Veevõtu kasv oli kaevandusvesi ja see oli juba JSON-is.
- **Kontrolli, kas ridade koosseis, meetod või ühik muutus.** Ühe seirekoha aasta või vahetunud meetod näeb välja nagu trend.
- **Hüpe viimasel aastal on andmete küsimus, kuni omanik kinnitab.** Näita seda, kuid põhisõnum võta eelmisest aastast.
- **Pooleli aasta ei lähe võrdlusse.** Puuduvad kuud nihutavad keskmist.
- **Telg katab kogu andmestiku ja puuduv aasta katkestab joone.** Muidu läbib joon pealkirja või leiutab väärtuse.
- **Kaks arvu ei tohi olla kõrvuti ilma sõnata („498 711-st“).** Tühik on eesti keeles tuhandete eraldaja.
- **Igal lehel on nähtaval allikas, päritolu, andmeseis ja ülevaatuse staatus.** Lugeja ei otsi neid meetodiplokist.
- **Seose kohta väida ainult seda, mida vahemik lubab.** Kui 95% vahemik sisaldab nulli, ütleb põhisõnum, et seos ei ole eristatav.
- **Baasaasta on kolme aasta keskmine või näidatakse, kui palju valik tulemust muudab.** Üks erandlik aasta muudab languse suurust mitu korda.
- **Andmepunkti värv ja kuju on samad mis legendis, ja sarja eristab ka kuju.** Värvipime lugeja ja mustvalge trükk ei näe ainult värvi.
- **Teljel olev arv ei ole ümardatud.** Samm 2,5 ilma kümnendkohata näitas 3, 5, 8.
- **Eeldus on märgitud sõnaga „kinnitamata“.** Seda ei eemaldata ilma eksperdi või andmeomaniku kinnituseta.

### Lehe ülesehitus
- **Ametlik ja riiki kirjeldav plokk on ees, deklareeritud ja tehniline taga.** Lugeja tsiteerib esimest arvu.
- **Uus pealkiri saab id ja läheb sisukorda ise** (`site_pages.py`); graafiku peidetud osa joonistatakse avamisel, sest peidus on laius 0.
- **Puänt, leid ja märkus on erinevad asjad.** Üks lause põhisõnumiks, piirangud märkusesse.

### Andmed ja avaldamine
- **Tulemusharudesse lähevad ainult koondid.** Ei nimesid, koordinaate, vabateksti ega käitisi; lisa failid ükshaaval (`git add -- fail`).
- **Iga analüüsi täpsed sisendid on failis `data/andmevood.toml`.** Actionsi logid ja artefaktid aeguvad.
- **Puuduv tulemus peatab avaldamise** (`build_site.py --published`). Poolik leht on halvem kui eilne leht.
- **Kontrolli tabeli tegelikku skeemi enne koodi kirjutamist.** Oletatud veerg või nähtamatu tühik nimes murrab päringu alles Actionsis.
- **Andmeid uuendatakse ainult käsu peale ja sammhaaval** (`refresh.py`). GitHub hoiab ootel ühe käivituse grupi kohta ja tühistab varasema.
- **Vigane uus tulemus asendatakse eelmisega.** Muidu peatab üks poolik analüüs kogu lehe avaldamise.
- **`main` on avalik leht. Push `main`-i avaldab; tee töö harus ja küsi enne luba.

### Kood ja kontroll
- **Üks muudatus, üks commit, sõnumis mõõdetud mõju.** Nii saab iga muudatust eraldi üle vaadata ja tagasi võtta.
- **Ruff, format, MyPy ja pytest on eraldi kontrollid.** Ühes ahelas jäi MyPy viga kord märkamata.
- **Kontrollskript peab vea korral ise peatuma** (`set -eo pipefail`). Toru lõpus olev `tail` peitis Ruffi vead ja need jõudsid commit'i.
- **Kui muudad märgendit või rolli, otsi üles kõik valijad, mis sellest sõltuvad** (CSS, JS, testid, mõõteskriptid). Vaikselt mitteleidev valija näeb välja nagu korras tulemus.
- **Ühine komponent ei eelda ühe teema sisu.** Metsa joonte graafik kirjutas energia andmepunktidele „0 puud“.
- **Test peab vana vea peal kukkuma.** Muidu ei tõesta see midagi.
- **Vaata graafikut päris andmetega 1280 ja 375 px laiuses.** Sünteetilised andmed ei näita kattuvaid silte.
- **Skriptiga tehtud asendus peab kontrollima, et vaste leiti täpselt üks kord.** Vaikne möödalask jättis varem vea alles.
- **Dokumendis olev arv on mõõdetud samas voorus.** Kokku lugemata arvu ei kirjutata.

- **Sama koodi teine koopia on ühise mooduli koht.** Lehe laadimine on `KaurCharts.mount`, avaldamine `publish_result.py`,
  lehe koostis `site_pages.py`. Põhjus: koopiatest seitsmes peatas üks vigane graafik kõik järgmised ja ühes avaldati toorfailid.
- **Ümberkorraldus tõendatakse võrdlusega.** Joonistatud lehed enne ja pärast peavad olema samad; testid üksi seda ei näita.
- **Andmeaasta on üks arv ja seda tõstab inimene** (`data_years.py`). Põhjus: pooleli aasta näeks lehel välja nagu langus.

- **Suunasõna tuleb andmetest.** „Tõusis“ ja „langes“ arvutatakse, sest uuendus võib suuna muuta (`moved` energeetika lehel).
- **Pärast uuendust vaata viimase aasta hüppeid.** Põhjus: 2025. aastal kasvas primaarenergia tootmine 23%, kuid 31 PJ läks
  varudesse; ilma selgituseta näeks see välja nagu tarbimise kasv.

- **Kontrolli „teadmata“ väiteid andmetest.** Põhjus: jäätmete leht ütles, et voogude kattuvus on teadmata, kuigi
  bilanss klapib kõigil 22 aastal 36 tonni täpsusega. Liitmise kontroll võttis ühe päringu.
- **Üks graafik iga küsimuse, mitte iga andmerühma kohta.** Põhjus: 51 voograafikul oli sama põhisõnum ja olulist ei leidnud.

- **Jääk ei ole „jaotamata“ enne, kui tabeli teised veerud on läbi vaadatud.** Põhjus: veekasutuse jääk oli kuupmeetri
  täpsusega sama tabeli veerg `veekadu`, mida meie enda tulemusfail juba sisaldas.

- **Aruannetest liidetud koguse muutust ära nimeta enne, kui on näha, mitmes aruandes aine kirjas on.** Põhjus: käitiste
  PM2,5 „+401%“ tuli sellest, et ainet hakati esitama 75 aruande asemel 605-s. LOÜ muutus oli +19% või −12% sõltuvalt
  korduvate ridade käsitlusest.
- **Esimese ja viimase aasta asemel võrdle kolme aasta keskmisi.** Põhjus: NO₂ „6,5 → 5,1“ oli kahe üksiku aasta vahe,
  kolme aasta keskmised on 6,0 ja 6,1.

- **Võrdle registri summat ühe ametliku arvuga enne avaldamist.** Põhjus: leht näitas 262 rahvusparki, kuigi neid on kuus;
  register hoiab ala ja selle vööndeid eraldi ridadena ning summa luges sama maa mitu korda.
- **Kui kaks graafikut räägivad teineteisele vastu, ütle seda lehel.** Põhjus: raie oli 72% juurdekasvust, kuid tagavara
  vähenes; ilma selgituseta loeb lugeja sellest, et metsa tuleb juurde.
- **Põhjendus, miks muutust ei hinnata, peab samuti andmetest tulema.** Põhjus: mulla süsiniku juures süüdistasime meetodit,
  kuid meetod oli sama ja vahetusid proovikohad.

- **Enne kui küsid eksperdilt, otsi vastust Keskkonnaportaali dokumentidest.** Põhjus: jäätmete ühik ja metsa vastuolu olid seal
  juba selgitatud, kuid seisid meil „kinnitamata“.
- **Kontrolli, kas näitaja on bruto või neto.** Põhjus: „72% juurdekasvust raiuti“ jättis välja puud, mis ise surevad.

## Arendusvoorude logi

### 2026-12-28 (2): järvede seisundi osad eelvaates

- **Mis tehti:** `lake_elements.py` võrdles samade järvede seisundi osi; tulemus läks harusse `water-preview`, mida leht ei kasuta.
- **Reegel:** enne kui öelda, et seisund halvenes, vaata, kas hinnati sama palju osi. Põhjus: koondklassi määrab halvim osa, seega
  langetab klassi ka see, kui hinnatakse rohkem.
- **Mis toimis:** töövoog oma harust ja eelvaate haru: arve nägi enne avaldamist, avalik leht ei muutunud.
- **Mis ei toiminud:** 2015. aasta reas on osade klassid enamasti tühjad, seega tuli kasutada ka varasemaid aastaid.
- **Järgmisel korral teisiti:** kontrolli täidetust kohe, kui koondnäitaja muutub järsult.

### 2026-12-28: oletus kontrolliti andmetega ja lükati ümber

- **Mis tehti:** vee andmed uuendati; järvede halvenemise oletatud põhjus (elavhõbe) eemaldati lehelt ja asendati andmetega.
- **Reegel:** oletatud põhjust ei panda avalikule lehele, ka mitte märkega „kinnitamata“, kui selle saab enne andmetest kontrollida.
  Põhjus: elavhõbeda lause oli lehel, kuigi vajalikud veerud olid tabelis olemas.
- **Mis ei toiminud:** graafiku lause kirjutati oodatud tulemuse järgi enne päris andmeid ja see tuli ümber teha. Toorfaili ei saa siit
  alla laadida (server on võrgureeglitega suletud), seega ei saanud arve enne avaldamist üle vaadata.
- **Järgmisel korral teisiti:** kirjuta põhisõnum pärast päris arvude nägemist.

### 2026-12-27: miks veekogud ei ole heas seisundis

- **Mis tehti:** probleemiplokid avaldati; vee analüüsi lisati põhjuse eristamine (ökoloogiline, keemiline, mõlemad) ja graafik.
- **Mis toimis:** graafik jääb peidetuks, kuni andmed on olemas, seega saab koodi avaldada enne andmeid.
- **Mis ei toiminud:** toorandmete artefakt oli 30 päeva järel kustunud, seega päris arvudega kontrollida ei saanud.
- **Järgmisel korral teisiti:** kui analüüsile võib tekkida lisaküsimus, tee see enne toorfaili kustumist.

### 2026-12-25: probleemi kirjeldus ja võrdlus sihiga

- **Mis tehti:** kõigi graafikute põhisõnumid vaadati üle küsimusega „kas see on probleem ja kui suur?“. Lisati plokk
  „Probleem lühidalt“ üheksale lehele ja neli graafikut (taastuvenergia siht, transpordi heide, jäätmerühmade muutus,
  veekogude hea seisund). Eemaldati käitiste soojuse ja elektri graafikud (vastuolu ametliku statistikaga samal lehel) ning
  laoseisu järjepidevuse graafik (andmete kvaliteet, mitte keskkond; lause on nüüd meetodis).
- **Reegel:** põhisõnum ütleb, kas olukord on probleem: võrdle sihi, piirväärtuse või varasema ajaga. Kui sihti ei ole, ütle seda.
  Põhjus: „mis muutus“ ei ütle lugejale, kas see on hea või halb.
- **Reegel:** siht võetakse kehtivast õigusaktist, mitte eelnõust, ja selle juures on link. Põhjus: eelnõude arvud muutuvad.
- **Mis toimis:** kõigi lausete lugemine ühest tabelist (`review_sheet.py`); suuruse arvutamine samadest andmetest, mis graafikul.
- **Mis ei toiminud:** Riigi Teatajat ja osa õigusaktide lehti siit avada ei saanud, seega on sihid otsingutulemuste põhjal.
- **Järgmisel korral teisiti:** küsi iga uue graafiku puhul enne joonistamist, millise probleemi suurust see näitab.

### 2026-12-24: vastused ekspertküsimustele

- **Mis tehti:** metsa, jäätmete ja järvede tekstid parandati ametlike allikate järgi; avalehelt eemaldati „72% juurdekasvust raiuti“.
- **Mis toimis:** oma arvu võrdlemine ametlikuga (jäätmeteke klapib kõigil võrreldud aastatel).
- **Mis ei toiminud:** ERR-i, ministeeriumi ja Keskkonnaagentuuri lehti ei saanud siit avada; osa väiteid põhineb otsingu kokkuvõttel.
- **Järgmisel korral teisiti:** arvuta läbi, kui suure osa vahest leitud põhjus seletab, enne kui nimetad vastust kindlaks.

### 2026-12-23: metsa, kliima, liikide, ökosüsteemide ja mulla lehe ülevaatus

- **Mis tehti:** 44 graafikust sai 26: mets 14 → 9, kliima 13 → 9, liigid 9 → 3, ökosüsteemid 5 → 2, muld 3 → 3. Iga leht on
  eraldi commit. Lühendid ja sõnad „eristatav“, „veapiir“ ja „paaritatud“ on asendatud tavaliste sõnadega.
- **Mis toimis:** tulemusfaili arvude lugemine enne tekstide muutmist leidis kaitsealade topeltloendamise, metsa arvude
  vastuolu ja vale põhjenduse mulla juures; testid leidsid avalehe katkise lingi.
- **Mis ei toiminud:** kaitsealade pindala viga oli lehel oktoobrist saadik, sest summat ei võrreldud ühegi ametliku arvuga.
- **Pärast loodusandmete uuendust (sama päev):** parkide arv klappis (6), pindala mitte (+19%). Põhjus oli vananenud
  võrdlusarv: Alutaguse ja Vilsandi olid vahepeal suuremaks saanud. Hoiatus jõudis lehele enne, kui parke ükshaaval võrreldi.
- **Järgmisel korral teisiti:** pane iga uue registrianalüüsi juurde üks ametlik võrdlusarv koos aastaga. Kui summa ei klapi, võrdle
  osi ükshaaval, enne kui lehele hoiatuse kirjutad.

### 2026-12-22: välisõhu lehe ülevaatus

- **Mis tehti:** 16 graafikust sai 7. Seitse aine graafikut on üks valikuga graafik, millel on iga aine kohta oma lause. Tegevusalal on
  iga aine puhul sama värv. ETS-jaotus, kontsentratsiooni ja tundlikkuse graafik eemaldati.
- **Mis toimis:** iga muutuse kontroll aruannete arvu ja korduvate ridade vastu; muutmisskript, mis kirjutab failid alles
  siis, kui kõik asendused on leitud.
- **Mis ei toiminud:** direktiivi ametlikku teksti ei saanud siit avada, päevapiir on kinnitatud teisestest allikatest.
- **Järgmisel korral teisiti:** alusta ülevaatust tabelist, kus on iga aegrea kõrval vaatluste arv.

### 2026-12-22: vee lehe ülevaatus

- **Mis tehti:** 34 graafikust sai 23. Kattuvad nitraadi-, veevõtu- ja veetemperatuuri graafikud koondati, heitvee viis graafikut on
  ühes valikuga graafikus, seisundi graafikul on ainult täielikult hinnatud aastad.
- **Mis toimis:** jäägi võrdlemine tabeli teiste veergudega; ühe lause otsimine mitme graafiku alt.
- **Mis ei toiminud:** pikk muutmisskript katkes poole peal ja osa faile jäi muutmata.
- **Järgmisel korral teisiti:** salvesta pikk muutmisskript faili ja kirjuta failid alles siis, kui kõik asendused on leitud.

### 2026-12-22: jäätmete lehe ülevaatus

- **Mis tehti:** 70 graafikust sai 20; 51 voograafiku asemel „Kuhu jäätmed läksid“ ja „Kuidas jäätmeid taaskasutati“; põhisõnumid,
  värvid ja metoodika ümber kirjutatud.
- **Mis toimis:** põhisõnumite järjest lugemine ja arvude omavaheline liitmine.
- **Mis ei toiminud:** lühendades kadus olmejäätmete 2013. aasta madalseis, mille varasem voor oli teadlikult lisanud; taastasin.
- **Järgmisel korral teisiti:** enne lause lühendamist vaata logist ja testidest, miks iga osa seal on, ning kaitse see testiga.

### 2026-12-22: energeetika uuendus ja lehe ülevaatus

- **Mis tehti:** esimene päris uuendus käsu peale; energeetika lehe tekstid, värvid, kuude telg, lõpptarbimise puuduv osa ja
  metoodikaplokk; avaldamise käivitusloend.
- **Mis toimis:** vana ja uue JSON-i võrdlus näitas kohe, et ajalugu ei muutunud ja lisandus üks aasta.
- **Mis ei toiminud:** uus moodul `site_pages.py` ei olnud avaldamise käivitusloendis, seega ei oleks selle muutmine lehte
  uuendanud; nüüd on selle kohta test. Tulpade summa ja lause summa erinesid, ilma et ükski test seda märkaks.
- **Lisaks ette valmistatud:** elektri import ja eksport, taastuvenergia ametlik osakaal ning õhujaamade tüübi kontroll. Teine
  uuendus tõi päris andmed ja mõlemad graafikud lehele. Jaama tüüpi registris ei ole; päring näitas seda enne graafiku tegemist.
  Uus töövoog ei olnud kohe pärast liitmist käivitatav (404), hiljem korrates õnnestus. Elektrikaubandus oli juba loetavas tabelis: enne uue
  päringu tegemist kontrolli, kas vajalik rida on olemas.
- **Eemaldatud:** graafik „Külm talv ja soojatoodang“ (7 punkti), sest samale küsimusele vastab lehel pikem rida.
- **Järgmisel korral teisiti:** loe iga lehe põhisõnumid ülevaatustabelist järjest läbi; nii paistavad žargoon ja vastuolud silma.

### 2026-12-22: kolmas voor – ühised moodulid, töökindlus ja ekspertide tabel

- **Mis tehti:** üks lehelaadija, lehtede koostis ühes failis, üks avaldamisskript koos käivituse numbriga, andmeaasta ühes
  kohas, roomaja kordused ja kontroll, ekspertide ülevaatustabel. Mõõdetud mõju: `docs/projekti_ulevaatus_2026-12.md`, 7. osa.
- **Mis toimis:**
  - Kõigi lehtede joonistatud sisu võrdlus enne ja pärast leidis kohe vea, mida Pythoni testid ei näinud.
  - Avaldamisskripti sai proovida päris git'iga ajutises kaustas, ilma GitHubita.
- **Mis ei toiminud:**
  - Esimene mehaaniline asendus tegi ühest lehest vigase JavaScripti; `node --check` leidis selle.
  - Ekspertide tabelist jäi esialgu välja 43 graafikut, mis joonistatakse alles ploki avamisel; vea näitas graafikute arv.
  - Võrdlusskript asendas pordinumbri ka koordinaatide sees ja näitas olematut erinevust.
  - Uus test läbis siin, kuid kukkus GitHubis: Tableau vaated ei jää seal vait. Brauseritest peab välised lehed blokeerima.
  - Muudetud töövooge ei saanud käivitada, sest see uuendaks andmeid.
- **Järgmisel korral teisiti:**
  - Pärast liitmist käivita kasutaja loal kõigepealt üks väike töövoog ja vaata, kas haru ja leht on õiged.
  - Kontrolli abiskripti tulemust sama versiooni peal, enne kui usud erinevust.

### 2026-12-21: teine voor – palett, ligipääsetavus, CSV, 14 uut graafikut, uuendus käsu peale

- **Mis tehti:** värvipimedale sobiv palett ja kujud, andmepunktide nimed, allikas, litsents ja CSV iga graafiku all,
  14 küsimusgraafikut olemasolevatest tulemustest, ühekordne andmeuuendus (`refresh.py`), printstiil. Mõõdetud mõju on
  failis `docs/projekti_ulevaatus_2026-12.md`, 6. osa.
- **Mis toimis:**
  - Värvide eristatavus arvutati (CIEDE2000 ja värvipimeduse simulatsioon), mitte ei hinnatud silmaga; test hoiab seda.
  - Uute graafikute arvud klapivad varasema sõltumatu arvutusega, välja arvatud üks viga dokumendis (ρ 0,67 → 0,62).
  - Kõigi andmepunktide nimede väljalugemine leidis vana avaliku vea, mida ekraanipildilt ei olnud näha.
  - Trükivaate vead leidis alles PDF-i vaatamine.
- **Mis ei toiminud:**
  - Rolli muutmine peitis klaviatuurivihje ja mõõteskript luges 184 graafiku asemel 9; mõlemad märgati alles hiljem.
  - Commit'i abiskript ei peatunud Ruffi vea peale.
  - Avalikku lehte ja litsentsilehti ei saanud selles keskkonnas avada.
- **Järgmisel korral teisiti:**
  - Mõõteskript peab kontrollima ka oodatavat arvu (nt graafikute arv), mitte ainult vigade arvu.
  - Uue ühise komponendi puhul loe läbi kõigi lehtede selgitused, mitte ainult selle lehe, mille jaoks see tehti.
  - Uuendaja esimene päris käivitus teha ühe väikese analüüsiga.

### 2026-12-21: kogu projekti ülevaatus ja viis parandust

- **Mis tehti:** kaheksa agenti hindasid projekti, tulemus on failis `docs/projekti_ulevaatus_2026-12.md`. Tehti viis muudatust:
  telgede ja siltide parandus, eksitavad väited, lehesisene navigeerimine, avalehe näitajad koos andmeseisuga ning
  avaldamise kontroll koos andmevoogude retseptiga.
- **Mis toimis:**
  - Iga agent sai ühe rolli ja sama ehitatud lehe; kaks rolli leidsid telje vea üksteisest sõltumatult.
  - Lähtetaseme skriptid (kõrgus, kattuvused, tekst) tegid enne-pärast võrdluse odavaks.
  - Lehe teksti võrdlus enne ja pärast näitas iga muutunud lauset koos päris arvudega.
  - Testid, mis muudavad sisendandmeid brauseris, kontrollivad lauset, mitte koodi.
- **Mis ei toiminud:**
  - Suur osa parandatud vigadest pärines varasematest voorudest, kus lauseid ei loetud päris andmetega kriitiliselt üle.
  - Kolm eksperdi leidu jäid esimesest parandusest välja ja leiti alles dokumenti kirjutades.
  - Sünteetilises testandmestikus ei olnud veekvaliteeti, seega ei olnud see plokk kunagi testitud.
  - Osa tekste on JSON-is; ilma analüüsi uuesti käivitamata neid parandada ei saa.
- **Järgmisel korral teisiti:**
  - Tee agentide leidudest kohe nummerdatud nimekiri ja märgi iga rida tehtuks.
  - Lase uue lehe põhisõnumid enne avaldamist üle lugeda kellelgi, kes koodi ei kirjutanud.
  - Hoia lugejale mõeldud lauseid lehe koodis, mitte analüüsi JSON-is.

### Varasemad voorud (oktoober 2026, koondatud tagantjärele)

- **Mis tehti:** 11 analüüsi, 9 teemalehte, ligipääsetavuse ja paigutuse automaatkontrollid.
- **Mis toimis:** andmete pärimine Actionsis ja ainult koondite avaldamine; kordustega päring; üks puänt graafiku kohta.
- **Mis ei toiminud:** toorfailid jõudsid korra tulemusharule (`git add -- .`); oletatud veerunimed; põhjuseid väideti ilma
  tõendita; töövoogude sisendid jäid ainult logidesse.
- **Järgmisel korral teisiti:** vastavad reeglid on eespool.
