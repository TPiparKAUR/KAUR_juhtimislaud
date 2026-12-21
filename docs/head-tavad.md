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
- **Eeldus on märgitud sõnaga „kinnitamata“.** Seda ei eemaldata ilma eksperdi või andmeomaniku kinnituseta.

### Lehe ülesehitus
- **Ametlik ja riiki kirjeldav plokk on ees, deklareeritud ja tehniline taga.** Lugeja tsiteerib esimest arvu.
- **Uus pealkiri saab id ja läheb sisukorda ise** (`ANALYSES`); graafiku peidetud osa joonistatakse avamisel, sest peidus on laius 0.
- **Puänt, leid ja märkus on erinevad asjad.** Üks lause põhisõnumiks, piirangud märkusesse.

### Andmed ja avaldamine
- **Tulemusharudesse lähevad ainult koondid.** Ei nimesid, koordinaate, vabateksti ega käitisi; lisa failid ükshaaval (`git add -- fail`).
- **Iga analüüsi täpsed sisendid on failis `data/andmevood.toml`.** Actionsi logid ja artefaktid aeguvad.
- **Puuduv tulemus peatab avaldamise** (`build_site.py --published`). Poolik leht on halvem kui eilne leht.
- **Kontrolli tabeli tegelikku skeemi enne koodi kirjutamist.** Oletatud veerg või nähtamatu tühik nimes murrab päringu alles Actionsis.
- **`main` on avalik leht.** Push `main`-i avaldab; tee töö harus ja küsi enne luba.

### Kood ja kontroll
- **Üks muudatus, üks commit, sõnumis mõõdetud mõju.** Nii saab iga muudatust eraldi üle vaadata ja tagasi võtta.
- **Ruff, format, MyPy ja pytest on eraldi kontrollid.** Ühes ahelas jäi MyPy viga kord märkamata.
- **Test peab vana vea peal kukkuma.** Muidu ei tõesta see midagi.
- **Vaata graafikut päris andmetega 1280 ja 375 px laiuses.** Sünteetilised andmed ei näita kattuvaid silte.
- **Skriptiga tehtud asendus peab kontrollima, et vaste leiti täpselt üks kord.** Vaikne möödalask jättis varem vea alles.
- **Dokumendis olev arv on mõõdetud samas voorus.** Kokku lugemata arvu ei kirjutata.

## Arendusvoorude logi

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
