# Projekti ülevaatus, 21.12.2026

Kaheksa paralleelset agenti hindasid projekti (kuus rolli, kaks uurimisküsimuste rühma). Tulemused koondas ja
järjestas üks koostaja. „Kontrollitud“ tähendab mõõdetud, arvutatud või koodist loetud; „oletus“ on märgitud eraldi.

## 1. Kaart ja lähtetase

- **Eesmärk:** Keskkonnaülevaate Tableau vaadete andmed avalikul veebilehel oma analüüsina, iga graafiku juures
  andmetest tuletatud põhisõnum.
- **Kasutajad (oletus, kasutajauuringut ei ole):** avalikkus ja ajakirjanik, otsustaja, valdkonnaekspert,
  andmete taaskasutaja, hooldaja.
- **Ülesehitus:** GitHub Actions pärib andmed → `run_*.py` teeb koond-JSON-i → tulemusharu → `build_site.py` ja
  `site_src/*.js` → GitHub Pages. 11 analüüsi, 9 teemalehte, 170 graafikut (avalehel lisaks 3 kordust).
- **Seis enne muudatusi (commit `5d539c7`, kontrollitud):**

| Mõõdik | Väärtus |
|---|---|
| Testid | 528 läbib, 103 s järjestikku; Ruff ja MyPy vigadeta |
| Graafikud, mille joon väljub raamist (1280 / 375 px) | 20 / 20 |
| Graafikud, mille joon läbib pealkirja | 7 / 9 |
| Graafikud, millel tekst kattub | 25 / 45 |
| Jäätmete lehe kõrgus | 24 234 / 44 888 px |
| Lehesiseseid linke | 0 |
| Teemasid, mille tulemus on avalehel | 2 / 9 |
| Ehitus ilma `energy.json`-ita | väljumiskood 0, 14 plokki kaob hoiatuseta |
| Mitmevärvilised graafikud, mille värvid on värvipimedale liiga sarnased (ΔE < 10) | 28 / 52 |

- **Teadaolevad piirangud:** valdkonnaekspert ei ole tulemusi üle vaadanud; andmevood käivitatakse käsitsi;
  Tableau vaateid ei saanud selles keskkonnas avada; Statistikaameti ja Eurostati litsentsitingimused on kinnitamata.

## 2. Vaatenurgad

| Roll | Tahab | Vaatab esimesena | Takistus (kontrollitud) | Muudaks |
|---|---|---|---|---|
| Esmakasutaja | ühte lauset: kui suur, mis suunas, kui kindel | telefoniekraani algust | jõgede lämmastik 27 000 px kaugusel; „olmejäätmed +1%“ varjas tõusu 54% aastast 2013 | sisukord, plokkide järjekord, ausad laused |
| Otsustaja | iga teema kohta arvu, võrdlust ja aastat | avalehte | 2 teemat 9-st; kaardil „5 vaadet“, mitte tulemus; jalus nimetas kõikjal ainult KAUR-i | avalehele 9 teema näitajad |
| Valdkonnaekspert | et väide järelduks andmetest | põhisõnumit ja märkust | 12 eksitavat väidet, nt veevõtu kasvu „põhjus nähtamatu“, kuigi see on kaevandusvesi | väited andmetest arvutada |
| Andmekvaliteet ja taaskasutus | allikat, seisu, litsentsi, allalaadimist | päist, jalust, meetodiplokki | andmeseis lehe lõpus; gaas 275 → 7934 TJ hoiatuseta; CSV-d ei ole | andmete rida lehe algusesse, CSV |
| Ligipääsetavus ja disain | eristatavaid värve, loetavaid telgi | graafikut | jooned raamist väljas; 28 graafiku värvid; 4905 andmepunktil puudub nimi | telg, palett, nimed |
| Hooldaja | uuendada aasta pärast ilma autorita | README-d ja töövooge | sisendid ainult Actionsi logides; puuduv haru jäetakse vahele | avaldamise kontroll, andmevoogude retsept |

## 3. Uued uurimisküsimused

Arvud on arvutatud avaldatud JSON-ist (oktoober 2026) ja vajavad eksperdi kinnitust. Graafikud on tehtud teises voorus
(vt 6. osa); arvutus on failis `derived_analysis.py`.

| # | Küsimus ja miks | Vastus andmetest | Graafik ja telg | Mida lugeja näeb; mida ei tohi väita |
|---|---|---|---|---|
| 1 | Millega asendus põlevkivielekter? Energiajulgeolek ja heide | 2018 → 2025: põlevkivi −8,22 TWh, taastuvad +1,57 TWh (19% langusest; 11–33% sõltuvalt aastatest) | tulbad ümber nulli; muutus, TWh | Suurem osa langust ei asendunud Eesti tootmisega. Impordi osa ei tohi väita: andmed puuduvad |
| 2 | Kust tuli heite langus 2018–2024? Kliimaeesmärk | −9,70 Mt CO₂e, sellest 91% energiatööstus (84–94%); transport +0,04 | tulbad ümber nulli; muutus, Mt CO₂e | Teised sektorid peaaegu ei muutunud. Meetme mõju ei tohi väita |
| 3 | Kas mändide võrakahjustus kasvab taas? Metsa tervis | 21,0% (2015–2017) → 39,2% (2023–2025), +18,2 ±14,2 pp | joon veaalaga; kahjustunud puid, % | Tõus ületab valimivea. Põua mõju ei leitud |
| 4 | Kui kaugel on õhk 2030. aasta ja WHO tasemest? | Suurim jaam 2030. a tasemest: BaP 63%, PM10 60%, NO₂ 56%; WHO tasemest NO₂ 112% | punkt ja jaamade vahemik; % tasemest | 2030. a tase on täidetud, WHO tase NO₂-l mitte. Vastavust ei tohi väita: jaamatüüp puudub |
| 5 | Kas nitraadinormi ületab rohkem seirekohti? Joogivesi | 2025: 7,4% (95% 5,0–10,8); 2,8% (2007–2021) → 6,5% (2022–2025) | punktid veajoontega; seirekohti, % | Osakaal on suurem, kuid 2022 vähenes ka seirekohtade arv (352 → 250) |
| 6 | Kas hektaritagavara langus on üleriigiline? Metsapoliitika | 2014 → 2024 vähenes kõigis 15 maakonnas (−33 kuni −10 m³/ha) | punktid veajoontega; muutus, m³/ha | Langus on kõikjal; Tartumaal on see veapiiril. Põhjust andmed ei näita |
| 7 | Kas veerikkal aastal on jõgedes rohkem lämmastikku? | Spearmani ρ = 0,62 (0,33–0,85), n = 14 aastat (trendist puhastatult 0,67) | hajuvusdiagramm; äravool % keskmisest, mg N/l | Trendi ei saa hinnata ilma veerikkuseta. Koormust ei tohi väita |
| 8 | Kui palju soojendab kuum suvi jõgesid? Vee-elustik | +0,89 °C õhu 1 °C kohta (0,82–0,98), n = 14 suve | hajuvusdiagramm; kõrvalekalded, °C | Jõgi järgib õhku. Korela jaama nihe 2017 tuleb enne kontrollida |
| 9 | Kui palju vähendab soe talv soojatoodangut? | −0,23 TWh/°C (−0,30…−0,11), aastamuutused, n = 23 | hajuvusdiagramm; °C ja TWh | Umbes 3% kraadi kohta. 2003. ja 2018. aasta hüpped on seletamata |
| 10 | Mis liigid kujundavad linnuindeksit? | Indeks 109; ilma viie suurima tõusjata 99,6 | panuse tulbad; indeksipunktid | Stabiilne koond varjab vastassuunalisi muutusi. Eesti arvukust ei tohi väita |

**Puuduvad andmed:** elektri import, eksport ja tarbimine; SMI looduslik suremus ja juurdekasvu definitsioon;
seirekoha tasandi nitraadirida; ööpäevane vooluhulk koos N ja P sisaldusega jõesuudmes; õhuseirejaamade tüüp.

## 4. Prioriteedid

Skaala 1–5; töömaht 5 = väike, risk 5 = väike. Võrdse summa korral on ees suurem mõju lõppkasutajale.

| Koht | Ettepanek | Kasutaja | Kvaliteet | Töömaht | Risk | Kokku | Olek |
|---|---|---|---|---|---|---|---|
| 1 | Väärtustelg katab andmed, sildid ei kattu | 4 | 4 | 5 | 5 | **18** | tehtud |
| 2 | Eksitavad väited parandada | 5 | 5 | 3 | 4 | **17** | tehtud |
| 3 | Sisukord, plokkide järjekord, minigraafikud kokku | 5 | 4 | 4 | 4 | **17** | tehtud |
| 4 | Avalehele 9 teema näitajad, lehtedele andmeseis ja allikas | 5 | 4 | 3 | 4 | **16** | tehtud |
| 5 | Avaldamise kontroll ja andmevoogude retsept | 3 | 5 | 4 | 4 | **16** | tehtud |
| 6 | Värvipimedale sobiv palett | 4 | 4 | 3 | 4 | 15 | tehtud (2. voor) |
| 7 | Andmepunktidele ja tabelitele nimi ekraanilugeja jaoks | 3 | 4 | 4 | 4 | 15 | tehtud (2. voor) |
| 8 | CSV allalaadimine ja viitamissoovitus | 3 | 3 | 4 | 5 | 15 | tehtud (2. voor) |
| 9 | Uute uurimisküsimuste graafikud (3. osa) | 4 | 3 | 3 | 4 | 14 | tehtud (2. voor) |
| 10 | Printstiil | 2 | 2 | 5 | 5 | 14 | tehtud (2. voor) |
| 11 | Ajastatud andmeuuendus | 4 | 4 | 3 | 2 | 13 | asendatud: käsu peale käivitatav `refresh.py` |
| 12 | Tulemuse JSON-i käivituse number ja commit | 1 | 4 | 4 | 4 | 13 | |
| 13 | Vaadete roomaja töökindlus (`crawl.yml` kukkus 01.11) | 1 | 3 | 4 | 4 | 12 | |
| 14 | Uue analüüsi lisamine ühest kohast | 1 | 4 | 3 | 3 | 11 | |

**Esiviisiku põhjendus:** 1 – viga oli nähtav 20 graafikul 170-st ja parandus väike. 2 – vale lause on halvem kui
puuduv lause. 3 – vastus oli telefonis kuni 40 ekraani kaugusel. 4 – avaleht on ainus koht, kust otsustaja alustab.
5 – üks ununenud sisend oleks avalikult lehelt kustutanud terve teema.

**Sõltuvused:** 2 enne 4 (avaleht kordab samu arve); 3 ja 4 muudavad mõlemad `build_site.py`-d; 7 on lihtsam pärast 1 ja 3;
11 ja 14 toetuvad 5. ettepaneku retseptile; 6 muudab ühiseid värve, seega teha enne 9.

## 5. Tulemus (samad mõõtmised samade andmetega)

| Mõõdik | Enne | Pärast |
|---|---|---|
| Graafikud, mille joon väljub raamist (1280 / 375 px) | 20 / 20 | 0 / 0 |
| Joon läbib pealkirja | 7 / 9 | 0 / 0 |
| Tekst kattub | 25 / 45 | 2 / 3 |
| Jäätmete leht | 24 234 / 44 888 px | 16 800 / 23 700 px |
| Jõgede lämmastik telefonis | 27 041 px | 7 934 px |
| Taastuvelektri graafik telefonis | 7 008 px | 3 669 px |
| Õhuseire telefonis | 10 636 px | 1 705 px |
| Teemasid, mille tulemus on avalehel | 2 / 9 | 9 / 9 |
| Lehti, mille alguses on allikas ja andmeseis | 0 | 10 |
| Ehitus ilma `energy.json`-ita | avaldab poolikult | peatub, vana leht jääb alles |
| Testid | 528 | 576 |

Hind: sisukord ja andmete rida lisavad teistele lehtedele 1–4% kõrgust ja lükkavad teemalehe esimese graafiku 9–402 px
allapoole. Avaleht on telefonis 5 096 → 6 707 px ja selle esimene graafik 1 396 → 4 340 px kaugusel, sest leht algab nüüd
üheksa teema näitajatega.

**Kontrollimata:** päris kasutajad ja ekraanilugeja, Tableau raamid. Muudatused on `main`-is ja avaldamise töövoog õnnestus 21.12.2026.
Parandused, mis on Pythoni koodis (energia allikaloend, veekasutuse ja õhu meetodilause), jõuavad andmetesse alles
analüüsi järgmisel käivitusel.

## 6. Teine voor (21.12.2026)

| Mõõdik (päris andmed) | Enne | Pärast |
|---|---|---|
| Mitmevärvilised graafikud, mille värvid on värvipimedale liiga sarnased (ΔE < 10) | 28 / 56 | 0 / 62 |
| Väikseim legendivärvide vahe (hele / tume teema) | 4,7 / – | 15,1 / 15,0 |
| Nimeta andmepunkte ekraanilugeja jaoks | 4905 / 5024 | 0 / 4670 |
| Andmepunkte vigase selgitusega („undefined prooviala“) | 448 | 0 |
| Graafikuid, mille all on allikas, litsents ja CSV | 16 / 170 | 184 / 184 |
| Graafikuid teemalehtedel | 170 | 184 |
| Metsa lehe trükk (A4) | 10 lk, tumedalt ekraanilt loetamatu | 8 lk |

Lisaks 3. osa kümnele küsimusele said graafiku: tuule ja päikese võrdlus põlevkiviga, majandus ja energiakasutus,
jäätmed ja põlevkivi ning madalvesi ja suve temperatuur.

**Avaldamata jäetud analüüsid:** metsa bilanss (tagavara muutus võrreldes juurdekasvu ja raie vahega erineb umbes
10 mln m³ aastas, definitsioonid kinnitamata) ja olmejäätmete ladestamise võrdlus EL-i sihtmääraga (vood võivad kattuda).

Järgmised kandidaadid on 7. osas.

## 7. Kolmas voor (22.12.2026)

Skaala 1–5 nagu 4. osas (töömaht ja risk: 5 = väike).

| # | Töö | Mõju lugejale | Kvaliteet | Töömaht | Risk | Kokku |
|---|---|---|---|---|---|---|
| 1 | Üks lehelaadija, avaleht laadib ainult vajaliku | 4 | 4 | 4 | 4 | 16 |
| 2 | Üks avaldamisskript, tulemusel käivituse number | 3 | 5 | 4 | 3 | 15 |
| 3 | Andmeaasta ühes kohas | 3 | 4 | 4 | 4 | 15 |
| 4 | Ekspertide ülevaatustabel | 4 | 4 | 4 | 5 | 17 |
| 5 | Roomaja töökindlus | 1 | 4 | 4 | 5 | 14 |
| 6 | Lehtede koostis ühes failis | 2 | 5 | 3 | 4 | 14 |

| Mõõdik | Enne | Pärast |
|---|---|---|
| Avalehe päringuid / maht | 27 / 424 kB | 10 / 200 kB |
| Lehelaadija koopiaid | 12 | 1 |
| Lehti, kus üks vigane graafik peatab järgmised | 7 | 0 |
| Avaldamise käsuploki koopiaid töövoogudes | 35 | 1 skript |
| Kohti, kus andmeaasta on koodis kirjas | 12 | 1 |
| `build_site.py` ridu (lehtede koostis eraldi failis: 358) | 870 | 461 |
| Graafikud, mille väide on ekspertide tabelis | 0 | 184 / 184 |

Lehtede joonistatud sisu on pärast 1. ja 6. tööd täpselt sama. Muudetud töövooge ei ole GitHubis käivitatud.

**Järgmised kandidaadid:** ekspertide vastuste sisseviimine; taastuvenergia ametlik osakaal, elektri import ja eksport
ning õhuseirejaama tüüp (vajavad uut andmepäringut ehk kasutaja käsku); jäätmete andmefaili (392 kB) vähendamine.
