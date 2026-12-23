# Personad, nende küsimused ja graafikute kriitiline ülevaade

Töödokument analüüsi ja graafikute kvaliteedi hindamiseks. Seis: 2026-10-05. Seda dokumenti ei
ole valdkonnaeksperdid üle vaadanud; kõik hinnangud "kinnitatud" tähendavad **kontrollitud
andmetest ja testidest**, mitte ekspertide nõusolekut.

## 1. Personad ja küsimused

Iga persoon: mida ta otsustab, mida ta tahab teada, kus leht seda praegu vastab ja kus **mitte**.

| Persoon | Otsus / ülesanne | Põhiküsimused | Praegu vastab | Puudub |
|---|---|---|---|---|
| **Klimatoloog** (Ilmateenistus / KAUR) | hindab aasta ja hooaja klimaatilist erilisust, kirjutab ülevaateid | Kui erakordne on 2025/2026 normi suhtes? Kas trend on robustne jaama- ja meetodivalikust sõltumata? Kas äärmusindeksid (ETCCDI) muutuvad? | kliimaleht: aastaanomaaliad, hooajatrendid, robustsus, äärmusindeksid, katvus | jaamade homogeniseerimine, **võrdlus ametliku rahvusliku keskmise reaga**, pikem rida kui 1991 |
| **Hüdroloog** (KAUR) | jälgib veeolukorda, hoiatab põua ja üleujutuse eest | Kas jooksev kuu on tavavahemikus? Kui madal on madalvesi? Kas jaama andmed on usaldatavad? | hüdroloogialeht: kuuregiim koos jooksva aastaga, kestvuskõver, Q7min, tipud, katvus, kvaliteedisõel | veetase (WL), jääperiood, mõõtekõvera/ühiku kinnitus, ülejäänud 61 jaama |
| **Keskkonnapoliitika nõunik** (ministeerium) | seob andmed eesmärkidega ja aruandlusega | Kuhu on heited liikunud? Mida annab sektor/kütus? Kas muutus tuleb ETS-ist? | õhk ja energia (käitiste aruanded) | võrdlus riikliku inventuuriga, eesmärgid; **ainult asutuse aruanded, mitte kogu riigi heide** |
| **Omavalitsuse planeerija** | kohalik riskihinnang, loaotsused | Mis on minu piirkonnas: lähim jaam, kohalikud heited, põuariski signaalid? | jaamade trendid (üldiselt) | maakonna-/valla lõige, kaart |
| **Ajakirjanik / huviline** | kirjutab loo, kontrollib väiteid | Mis on peamine sõnum? Kui kindel see on? Kust allikas? | peamised tulemused tekstina, hoiatused, tabelivaated | lihtne "mida see ei tähenda" plokk, allalaetav CSV |
| **Teadlane / analüütik** | kasutab andmeid ja meetodit uuesti | Kuidas arvutati? Kas kood ja andmed on kättesaadavad? | meetodiplokk, avatud kood GitHubis | andmete versioonimine, DOI, viidatav väljalase |
| **Ettevõtte keskkonnajuht** | võrdleb end sektoriga | Kus ma asun sektori jaotuses? | (planeeritud) sektori jaotused | ainult koond: üksikettevõtteid ei näidata (privaatsus/konkurents) |

Põhimõte: leht ei anna soovitusi ega hinnanguid üksikettevõtetele; ainult koond ja ebakindlus.

## 2. Graafikute kontroll

Skaala: **Kindel** = kontrollitud andmete või testidega; **Eeldus** = lehel märgitud, kuid kinnitamata;
**Lahtine** = ei ole kontrollitud.

### Kliima (`ilm-ja-kliima`)

| Graafik | Küsimus | Faktikontroll | Tihedus | Teadaolevad nõrkused |
|---|---|---|---|---|
| Aastaanomaalia (tulbad, trend) | kui soe on aasta võrreldes 1991–2020 normiga? | **Kindel:** normi- ja anomaaliaarvutus testitud sünteetilise teadaoleva trendiga; kuu keskmine ühtib ööpäevaandmete keskmisega (suurim vahe 0,05 °C). **Lahtine:** ei ole võrreldud Ilmateenistuse ametliku rahvusliku keskmisega | kõrge (aasta, hajuvus jaamade vahel, trend, 3 rekordit) | jaamade lihtkeskmine (ilma pindala kaaluta); kriipsud ≠ mõõtemääramatus (märgitud) |
| Trend aastaajati (forest) | kus soojenemine on eristatav? | **Kindel:** Theil–Sen ja ploki-bootstrap testitud. Kokkuvõte ütleb: kevad ja sügis eristatavad, talv ja suvi mitte | keskmine | 35 aastat; talve suur kõikumine; vahemik laiem kui lugeja intuitsioon |
| Kuu × aasta soojuskaart | millal toimus soojenemine? | **Kindel:** riigi keskmine ≥ 5 jaamaga | kõrge | skaala ±5 °C kärbitud |
| Jaamade trendid | kas ühtlane? | **Kindel:** 20/20 jaama positiivne ja eristatav; vahemikud jaama kaupa | keskmine | ruumiline paiknemine puudub (pole kaarti) |
| Sademed % normist | muutub sademete hulk? | **Kindel:** summade suhe, mitte kuusuhete keskmine; ei aastas ega üheski aastaajas kindlat muutust | keskmine | tuule ja lume tõttu jääb osa sademetest mõõtmata (märgitud) |
| Külma-, suve- ja kuumapäevad, suurim ööpäevane sadu | kas neid on rohkem või vähem? | **Kindel:** külmapäevad −8,5 kümnendis (−14,2…−3,6); teistel kindlat muutust ei ole. Jääpäevad ja troopilised ööd eemaldati 23.12.2026 | keskmine | harvad sündmused; lühike rida |
| Andmete katvus | – | **Eemaldatud 23.12.2026:** 4 jaama 25-st alustas pärast 1991. aastat, see on nüüd meetodi tekstis | – | – |

### Hüdroloogia (`vesi`)

| Graafik | Küsimus | Faktikontroll | Tihedus | Teadaolevad nõrkused |
|---|---|---|---|---|
| Kuuregiim + jooksev aasta | kas jooksev aasta on tavavahemikus? | **Kindel:** P10/mediaan/P90 testitud; 2026 kokkuvõte loeb alla/üle. **Eeldus:** ühik m³/s | kõrge | 12–13 aasta "tavavahemik"; kuu vajab ≥ 25 kehtivat päeva |
| Erivoolu soojuskaart | millised jõed annavad vett millal? | **Eeldus:** ühik; mediaan 4–7 l/s/km² 15 jaamal; **Valgu 11,4** on tähelepanek | kõrge | reguleeritud jõgesid ei eristata; valgalade piirid kontrollimata |
| Aastane äravool, % jaama keskmisest | kas veerikkad/-vaesed aastad? | **Kindel:** aasta ≥ 350 päeva; keskmine jaamade lõikes | keskmine | jaamade arv muutub (13→15); 2012 on esimene täisaasta |
| Sademed vs äravool | kuidas sademed jõuavad jõgedesse? | **Kindel:** Spearmani ρ = 0,90 (0,61…1,00, n = 14). **Märkus:** sademed 1991–2020 normi suhtes, äravool 2012–2025 keskmise suhtes: võrreldud on järjestusi, mitte absoluutväärtusi | keskmine | n väike; ei tõesta põhjuslikkust (lumi, aurumine, sademete jaotus) |
| Tipp ja Q7min (jaam valitav) | kui suur on tipp / madalvesi? | **Kindel:** testitud; Tori min/max read lühikesed ja jäetakse välja | madal-keskmine | 13 aastat: korduvusaegu ei hinnata |

### Välisõhk (`valisohk`) ja energeetika (`energeetika`)

Allikas: käitajate deklareeritud aastaaruanded 2019–2025 (KOTKAS); **mitte** riiklik inventuur.

| Graafik | Küsimus | Faktikontroll | Tihedus | Teadaolevad nõrkused |
|---|---|---|---|---|
| CO₂ (fossiilne ja biomass) | kuhu on heide liikunud? | **Kindel:** ühikud t/kg/mg → t; fossiilne ja biogeenne eraldi. 9,1 → 4,6 Mt (2019 → 2025), 2022. aastal 9,0 Mt | keskmine | ETS-jaotust ei näidata: staatus puudub 2019–2021 üle 90% CO₂-st |
| Tegevusalad, ained, maakonnad | kus heide tekib? | **Kindel:** summad. Aine muutus öeldakse ainult siis, kui aruannete arv on võrreldav ja korduvad read tulemust ei muuda (praegu NOx ja SO₂). **Lahtine:** NFR-nimed lühendatud | keskmine | PM2,5 oli 2019 kirjas 75 ja 2025 605 aruandes; põllumajanduse koodid muutusid pärast 2019. aastat |
| Soojus ja elekter kütuse järgi | millest toodetakse? | **Eeldus:** ühik MWh (tuletatud soojus/kütus suhtest); 233 rida (2019: 170) välja jäetud | kõrge | **gaasi soojus 2019 → 2020 −62%: kontrollimata, andmeomanikult üle küsida** |
| Talv vs soojatoodang | kas külm talv tõstab? | **Eemaldatud 22.12.2026:** 7 punkti; vastab „Kui palju vähendab soe talv soojatoodangut?“ | – | – |

### Mets (`mets`): statistiline metsainventuur (SMI)

Allikas: SMI arvutustulemused (`f_smi_tulemused`, 332 433 rida, 1999–2024), iga hinnang koos suhtelise veaga.
Üksikasjad ja piirangud lehel endal; siin vaid ülevaatuse jaoks.

| Graafik | Küsimus | Faktikontroll | Tihedus | Teadaolevad nõrkused |
|---|---|---|---|---|
| Tagavara (veavahemikuga) | kas metsa on rohkem või vähem? | **Kindel:** 490 → 453 mln m³ (2017 → 2024), suurem kui viga; puuliikide, omanike ja majandamisrühmade summa = 100,0%. **Eeldus:** ühikud; viga = 95% poolvahemik. Pindala, hektaritagavara ja omand on nüüd tekstis | kõrge | periood 5 a: järjestikused aastad ei ole sõltumatud |
| Juurdekasv ja raie | kas raiutakse rohkem kui kasvab? | **Lahtine:** 2015–2024 juurdekasv miinus raie = +49 mln m³, tagavara −31 mln m³. Leht ütleb vastuolu välja; põhjus vajab eksperti | keskmine | ei võrdu ametliku raiestatistikaga |
| Puuliik, vanus, majandatav ja kaitstav mets | mis metsas muutus? | **Kindel:** võrdlus 2014 → 2024, muutus nimetatakse ainult siis, kui see ületab vea | keskmine | rangelt kaitstava metsa kasv võib osalt olla ümberliigitamine |
| Maakonnad | kas tagavara vähenes kõikjal? | **Kindel:** kõigis 15 maakonnas rohkem kui viga (Tartu veapiiril) | keskmine | väikeste rühmade viga suur |
| Surnud puit | kui palju on kõdupuitu? | **Eeldus:** püsti + lamapuit liidetud ligikaudse veaga | madal | viga suur |

**Puänt (peamine sõnum) kõigil graafikutel.** Iga graafik algab lausega, mille arvud on arvutatud andmetest
ja mis ütleb ka ebakindluse. Test kontrollib, et ükski graafik ei jää ilma. Lause ei kasuta sõna «kasvab»
või «väheneb», kui muutus jääb veapiiri sisse.

## 3. Kui tihedad ja õiged need graafikud on?

**Tugevused:** kõigil graafikutel on allikas, ühik, periood, hajuvuse või ebakindluse märge ja
tabelivaade; tekstikokkuvõtted arvutatakse andmetest, mitte ei kirjutata käsitsi; piirangud on
nimetatud; kõik testid kontrollivad nii arvutust kui joonistamist.

**Nõrkused, mis ekspertidele paistavad kõigepealt:**
1. Kliima: puudub **sõltumatu kontroll** ametliku rahvusliku keskmisega (ilma selleta ei saa
   väita, et meie riigi keskmine ühtib ametlikuga). Samuti jaamade ruumilise kaalumise puudumine.
2. Hüdroloogia: **ühik ja mõõtekõver** pole andmeomaniku poolt kinnitatud; jäämõju talvel; Valgu.
3. Mõlemal: **lühikesed read** (35 ja 13 aastat) piiravad järeldusi; leht ütleb seda, aga
   mõned kokkuvõtted ("2026: 50% väljaspool tavavahemikku") on meie enda tavavahemiku suhtes
   ja sõltuvad 12 aasta valimist.
4. Puudub **kaardivaade** (jaamad, valgalad, maakonnad), mida planeerijad ootavad.
5. Praegu on kaetud 4 teemat 9-st (kliima, vesi osaliselt, välisõhk, energeetika); avaleht ei ole veel terviklik "seostatud" ülevaade.

## 4. Mida võib ja mida ei või lehel väita

| Võib | Ei või |
|---|---|
| "Aastakeskmine temperatuur on 1991–2025 kasvanud ~0,5 °C kümnendi kohta (95% vahemik 0,24…0,79)" | "Eesti on soojenenud X °C alates tööstusrevolutsioonist" (rida algab 1991) |
| "Viimase 20 aasta trend on kiirem, kuid vahemik on lai" | "Soojenemine kiireneb" |
| "2026. aasta kuu keskmised jäävad paljudes jaamades alla tavavahemiku" | "2026 on põuaaasta" (ei ole defineeritud põuaindeksit) |
| "Sademed ja äravool on seotud (ρ = 0,90)" | "Sademed põhjustavad X% äravoolust" |
| "Vooluhulga ühik on eeldatud m³/s" | "Vooluhulk on m³/s" ilma märketa |

## 5. Ülevaatuse protokoll

Iga eksperdi jaoks 5–8 küsimust, vastused repo issues'isse (silt `ekspert-ülevaatus`):

- **Klimatoloog:** Kas 1991–2020 jaamade lihtkeskmine on aktsepteeritav riigi keskmise lähend? Kas
  mõni jaam vajab homogeniseerimist? Kas ETCCDI valik (FD, ID, SU25, HD30, TR20, R10, R20, Rx1day) on piisav?
- **Hüdroloog:** Kas `Äravool` on m³/s ja `WL` cm? Kas jäämõju tuleks eraldi märkida? Kas
  Valgu pindala/kõver vajab parandust? Millised jaamad on reguleeritud?
- **Poliitikanõunik:** Millised aruanded seovad heitmed eesmärkidega? Kas ETS/non-ETS jaotus on
  õige lähenemine?
- **Kõik:** Kas järeldused on õiged, kas midagi olulist puudub, kas midagi on eksitav?

Staatus: kõik graafikud kannavad märget "valdkonnaekspert ülevaatamata", kuni vastav isik on
kinnitanud (või parandanud) iga graafiku iseseisvalt.

## Jäätmed ja ringmajandus (päris andmetega, 2004–2025)

Allikas: f_jaatmeliikumine_fix_riik, 20 139 963 rida loetud ja koondatud (kõik 22 aastat, ridade arv
võrdub serveri arvuga). Puänt-sõnumid tulevad andmetest; ühik (t) on eeldatud.

- Jäätmeteke: peatükk 10 (termilised protsessid, sh põlevkivituhk) on ~26% ja juhib aastatevahelist muutust;
  graafik näitab ka kogumit ilma selleta.
- Netokogused sisaldavad negatiivseid ridu (2025: −12,5 Mt); põhjus andmetest nähtamatu.
- Bilanss klapib kõigil aastatel (vahe kuni 36 t), seega käitlusviise võib liita ja võrrelda (parandatud 22.12.2026; varem oli
  siin „kattuvus teadmata“). Taaskasutus 2024 on tekkest suurem, sest käideldi ka laos olnud jäätmeid.
- Ohtlike jäätmete osakaal langeb 2019 → 2020 u 40%-lt 10%-le; see viitab märkimise või klassifikatsiooni
  muutusele (põhjus kinnitamata), mitte tegelikule vähenemisele.
- Laoseisu lõpp vs. järgmise aasta algus erineb mediaanis suurelt: aruandjate koosseis/parandused piiravad
  järepidevust.

## Vesi: veekogumite seisund (päris andmetega)

Allikas: f_veekogumid, f_veekogumi_seisundid, f_veekogumid_koormus, f_pohjaveekogumi_seisud (1969 veekogumit
registris, 7041 seisundirida). Puänt-sõnumid tulevad andmetest; koondhinnangu koostis on kinnitamata.

- Täielikult hinnati ~730 veekogumit aastatel 2010 ja 2012-2015; 2016-2024 hinnatakse aastas vaid ~150, seega
  aastaid ei saa riikliku aegreana võrrelda. Hea või parema osakaal: 69% (2010) -> 57% (2015).
- Paaritatud võrdlus (sama veekogum, 2015 vs viimane hilisem hinnang): hea või parem 43% -> 29% (n=434);
  järvedel 39 -> 7 hea hinnangut 78-st. Selline järsk muutus viitab pigem meetodi muutusele; põhjus kinnitamata.
- Survetegurid: 745 hinnatud veekogumist 85%-l on oluline põllumajanduse survetegur; kõige sagedasem mõju on
  keemiline saastus (81%).
- Põhjavesi: 2014 ja 2020 kogumite koodid ja arv on erinevad, muutust ei arvutata. 2020: koguseline seisund hea 87%, keemiline 42%.
- Lämmastiku/fosfori kontsentratsioone ei kasutatud (<8% ridadest, ühik kinnitamata).

## Liigid ja ökosüsteemid (looduskaitse registrid, päris andmetega)

Allikas: f_alad, f_rahvalad, f_rahvalad_elupaikstat, f_rahvalad_lkohtstat, f_lkohad, f_vepid (ilma
koordinaatide ja vabatekstita). Tegu on registritega, mitte seirega.

- **Viga, parandatud 2026-12-23:** registris on kaitseala ja selle vööndid eraldi kirjed ja meie pindala liitis mõlemad.
  Rahvuspargid said 262 kirjet ja 534 tuhat ha, ametlikult (EUNIS/CDDA) on neid 6 ja 244 754 ha. Analüüs jätab vööndid
  nüüd välja. Pärast 23.12.2026 uuendust on parke 6, kuid pindala koos merega 291 987 ha, 19% üle EUNIS-e arvu (põhjus lahtine).
- Eri liiki kaitsealade pindalad võivad kattuda, seega tüüpide vahel ei liideta.
- Natura elupaikade säilimisklass 2010 -> 2026 samas alas: 90% muutumata (138 paranes, 141 halvenes, n=2851);
  hinnang ei näita suunda.
- Vääriselupaikade registreerimine toimus kampaaniatena (2000-2001, 2018-2022); registreeritud arv ei ole
  tegelik arv. Kehtiva lepinguga 463 / 17 471 (2,7%).
- Liikide leiukohtade arv sõltub inventeerimisest; võõrliikide leiukohtadest 99% on katteseemnetaimed.
- Natura liikide kaitsestaatuse väli on ~40% ulatuses täitmata ja hinnatud kirjete hulk muutus versioonide
  vahel (2988 -> 2261); osakaalude muutust ei tõlgendata.

## Muld (seiretabel, päris andmetega)

Graafikud: pH, orgaaniline süsinik ja metallid (valikuga) viie aasta kaupa, mediaan ja vahemik, kuhu jääb 80% proovidest.
Leht ütleb, et muutust hinnata ei saa. Põhjus on proovikohtade vahetumine; süsinikul ei ole põhjus meetod, nagu varem
kirjas oli (1750 väärtust 1919-st on sama Dumas' meetodiga). Valdkonnaeksperdi ülevaatuseta.

## Välisõhu kvaliteet (seiretabel, päris andmetega)

Graafikud: jaamade aastakeskmiste mediaan ning vähim ja suurim jaam näitajate kaupa (valik), PM10
ületuspäevad aastas, meetodite plokk. Puänt võrdleb viimast aastat esimese aastaga, EL tasemega ja samade
jaamade muutust; ülevaatamata valdkonnaekspertide poolt, jaamatüüp teadmata.

## Põhjaveebilanss (veearuanded + registrid, päris andmetega)

Graafikud: põhjaveevõtt veehaarde veeliigi järgi; võtt kinnitatud olmevaru suhtes põhjaveekogumi kaupa
(koos koguselise seisundiga). Puänt toob välja kaevandus-/karjäärivee osakaalu ja kogumid, kus võtt
ületab varu; ühik ja varu tõlgendus kinnitamata, valdkonnaekspert ülevaatamata.

## Haudelinnustiku indeks (seiretabel, päris andmetega)

Graafikud: koondindeks (geomeetriline keskmine liikidest, bootstrap-vahemik) ja liikide lõpuindeksid. Puänt
ütleb, kas vahemik sisaldab 100; indeks on esialgne ja meetod ekspertide poolt kinnitamata.

## Energiabilanss ja elektritootmine (Statistikaamet, päris andmetega)

Graafikud: primaarenergia tootmine, energiasõltuvus ja taastuvate osakaal, lõpptarbimine sektoriti,
elektritootmine allikate kaupa, paigaldatud võimsus. Puänt on andmetest tuletatud; osakaalud ei ole ametlikud
SHARES-osakaalud; ülevaatamata valdkonnaekspertide poolt.

## Ringmajandus ja soojatootmine (Statistikaamet, Eurostat, päris andmetega)

Graafikud: majandus, materjalitarbimine ja jäätmeteke indeksitena; jäätmeteke peatükkide kaupa; taaskasutuse ja
ladestamise osakaal; ringleva materjali määr; ressursitootlikkus; jäätmeteke tegevusala järgi; koostootmise toodang ja
kütus; kuine soojatoodang. Puänt on andmetest tuletatud; ülevaatamata valdkonnaekspertide poolt.
