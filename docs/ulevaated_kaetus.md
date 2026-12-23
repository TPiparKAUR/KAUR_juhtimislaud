# Keskkonnaülevaate vaated ja nende katvus (genereeritud)

Genereeritud `analyse_ulevaated.py` poolt failidest `data/ulevaate_kaetus.toml` ja `data/tableau_public_workbooks.csv`. Vaatamiste arv on eeldatud kogu perioodi näit.

| Teema | Vaateid | Vaatamisi | Olemas | Osaliselt | Puudub | Vaatamistest katmata, % |
|---|---|---|---|---|---|---|
| Jäätmed | 10 | 3509 | 9 | 1 | 0 | 0 |
| Liigid | 4 | 2627 | 0 | 1 | 3 | 75 |
| Ilm ja kliima | 6 | 2371 | 4 | 0 | 2 | 18 |
| Vesi | 7 | 2132 | 4 | 3 | 0 | 0 |
| Välisõhk | 7 | 1932 | 2 | 3 | 2 | 24 |
| Mets | 5 | 1849 | 2 | 2 | 1 | 21 |
| Seire (RKSP) | 7 | 1259 | 5 | 0 | 2 | 20 |
| Energeetika | 3 | 772 | 2 | 1 | 0 | 0 |
| Ökosüsteemid | 2 | 761 | 0 | 1 | 1 | 35 |
| Muld ja maahõive | 3 | 676 | 0 | 1 | 2 | 70 |

## Vaated

| Teema | Vaade | Vaatamisi | Meie | Andmed | Märkus |
|---|---|---|---|---|---|
| Energeetika | Keskkonnaülevaade - Energeetika - Taastuvenergia osakaal | 286 | osaliselt | Statistikaamet PxWeb: KE0240 | Taastuvate osakaal on arvutatud Statistikaameti energiabilansist (GAE-s ja primaarenergia tootmises); ei ole ametlik SHARES-osakaal. |
| Energeetika | Rohemõõdikud - Energeetika - detail- energeetika - Energeetikasektori kasvuhoonegaaside heitkogused | 259 | olemas | Eurostat: env_air_gge | Energiasektori (CRF 1) kasvuhoonegaaside heide alamsektoriti 1990-2024 UNFCCC inventuuri põhjal (Eurostati koondatud); viimane aasta võib olla esialgne. |
| Energeetika | Keskkonnaülevaade - Energeetika - Elektrienergia hulk | 227 | olemas | Statistikaamet PxWeb: KE033, KE032 + API:t_soojatoodang_curr | Riiklik elektritootmine kütuse järgi ja paigaldatud võimsus (Statistikaamet) lisaks käitiste soojus- ja elektritoodangule õhuaruandest. |
| Ilm ja kliima | Keskkonnaülevaade - Ilm ja kliima - Ilm ja kliima anomaaliad | 667 | olemas | API:f_kliima_* | Anomaaliad ja aastakeskmised kliimalehel. |
| Ilm ja kliima | Keskkonnaülevaade - Ilm ja kliima - Ilm ja kliima Külm_kuum | 531 | olemas | API:f_kliima_* | Äärmusnäitajad (kuum/külm) kliimalehel. |
| Ilm ja kliima | Keskkonnaülevaade - Ilm ja kliima - Keskmine aasta õhutemperatuur | 518 | olemas | API:f_kliima_* | Aasta keskmine temperatuur. |
| Ilm ja kliima | Eesti keskmine sademete summa | 238 | olemas | API:f_kliima_* | Sademete summa kliimalehel. |
| Ilm ja kliima | Rohemõõdikud - Kliimamuutused - detail - kliimamuutused - Kasvuhoonegaaside heitkogused | 229 | puudub | teadmata | KHG heitkogused (inventuur). |
| Ilm ja kliima | Keskkonnaülevaade - Ilma ja kliima - Ilm ja kliima KHG 2024 | 188 | puudub | teadmata | KHG 2024. |
| Jäätmed | Jäätmearuandlus_KKP jäätmete teemalehtede valdkonnad_Olmejäätmed | 579 | olemas | API:f_jaatmeliikumine_fix_riik | Olmejäätmete vood ja liigid (peatükk 20). |
| Jäätmed | Jäätmearuandlus_KKP jäätmete teemalehtede valdkonnad_Üldine ülevaade | 478 | olemas | API:f_jaatmeliikumine_fix_riik | Üldine ülevaade. |
| Jäätmed | Jäätmearuandlus_KKP jäätmete teemalehtede valdkonnad_Pakendijäätmed | 359 | olemas | API:f_jaatmeliikumine_fix_riik | Pakendijäätmed (liik 15 01): vood ja materjalid 2004-2025. |
| Jäätmed | Jäätmearuandlus_KKP jäätmete teemalehtede valdkonnad_Biojäätmed | 341 | osaliselt | API:f_jaatmeliikumine_fix_riik | Biojäätmete märkega kirjed (märke tähendus kinnitamata, hõlmab nt segaolmejäätmeid ja sõnnikut); eraldi biojäätmete definitsioon puudub. |
| Jäätmed | Keskkonnaülevaade - Jäätmed - Jäätmed ja SKP | 331 | olemas | Statistikaamet PxWeb: KK610, KK99, RAA0012 | Jäätmeteke, materjalitarbimine (DMC) ja reaalne SKP indeksitena (lahtisidumine, kirjeldav); mäetööstuse ja termiliste protsesside jäätmed eraldi. |
| Jäätmed | Keskkonnaülevaade - Jäätmed - Ringleva materjali määr | 321 | olemas | Eurostat: cei_srm030 | Ringleva materjali määr (Eesti ja EL27) Eurostati arvutatud näitajana; ei ole Statistikaameti tabelitest tuletatud. |
| Jäätmed | Jäätmearuandlus_KKP jäätmete teemalehtede valdkonnad_Ohtlikud jäätmed | 304 | olemas | API:f_jaatmeliikumine_fix_riik | Ohtlikud jäätmed. |
| Jäätmed | Keskkonnaülevaade - Jäätmed - Olmejäätmed | 284 | olemas | API:f_jaatmeliikumine_fix_riik | Olmejäätmete (peatükk 20) vood 2004-2025 ja suurimad liigid; olmejäätmete ametlik määratlus võib erineda peatükist 20. |
| Jäätmed | Jäätmearuandlus_KKP jäätmete teemalehtede valdkonnad_Ehitus - lammutusjäätmed | 260 | olemas | API:f_jaatmeliikumine_fix_riik | Ehitus- ja lammutusjäätmed on peatükk 17 jäätmetekke graafikul. |
| Jäätmed | Keskkonnaülevaade - Jäätmed - Kogujäätme teke valdkonniti | 252 | olemas | API:f_jaatmeliikumine_fix_riik | Teke peatükkide kaupa. |
| Liigid | Keskkonnaülevaade - Liigid - Liikide seisund | 785 | puudub | teadmata | Seiretabelis on liikide kohta ridu, kuid liikide seisundi hinnang (nt EL aruandlus) ei ole selles tabelis tuvastatud. |
| Liigid | Keskkonnaülevaade - Liigid - Lindude indeks | 649 | osaliselt | API:f_keskkonnaseire | Esialgne haudelinnustiku koondindeks punktloendustest (lihtsustatud ahelindeks, mitte TRIM ega ametlik indeks); ekspert peab meetodi kinnitama. |
| Liigid | Keskkonnaülevaade - Liigid - Punase nimestiku liigid | 631 | puudub | teadmata | Punane nimestik; API-s ei ole tuvastatud. |
| Liigid | Keskkonnaülevaade - Liigid - Suurkiskjate arvukus | 562 | puudub | API:f_keskkonnaseire | Seiretabelis on jahipiirkondade vaatlusaruanded, kuid aruandluse struktuur muutub aastate vahel nii tugevalt (aruandvaid piirkondi sadadest üheni), et arvukust ega trendi ei saa hinnata; lehel on ainult aruandluse struktuur. |
| Mets | Keskkonnaülevaade - Mets - Metsamaa pindala | 429 | olemas | API:f_smi_tulemused | Metsamaa pindala (SMI). |
| Mets | Keskkonnaülevaade - Mets - Lehtpuu_Okaspuu | 400 | olemas | API:f_smi_tulemused | Puuliigid (tagavara enamuspuuliigi järgi). |
| Mets | Keskkonnaülevaade - Mets - Üraskid | 391 | puudub | teadmata | Kuuse-kooreüraskid (metsakaitse seire). |
| Mets | Keskkonnaülevaade - Mets - Raiemahud | 346 | osaliselt | API:f_smi_tulemused | Meil SMI raiehinnang; ametlik raiestatistika on teine allikas. |
| Mets | Keskkonnaülevaade - Mets - Kaitstav mets | 283 | osaliselt | API:f_alad | Rangelt kaitstava metsa osakaal metsamaast metsainventuuri järgi ja vääriselupaigad; mitte õiguslik kaitse. |
| Muld ja maahõive | Keskkonnaülevaade - Maahõive - Maahõive | 296 | puudub | väline | Maahõive jaotus. |
| Muld ja maahõive | Keskkonnaülevaade - Maahõive - Põllumuldade Ph | 202 | osaliselt | API:f_keskkonnaseire | Mulla pH perioodide mediaanid mullaseire andmetest (kaarti ei ole); proovikohad vahetuvad. |
| Muld ja maahõive | Keskkonnaülevaade - Maahõive - Mahepõllumajanduse osakaal | 178 | puudub | väline | Mahepõllumajandusmaa osakaal (PRIA/Statistikaamet). |
| Ökosüsteemid | Rohemõõdikud - Elurikkus - detail - elurikkus - Loodusdirektiivi elupaigatüüpide seisund Eestis ja Euroopa Liidus | 497 | osaliselt | API:f_rahvalad_elupaikstat | Meil Natura SDF ala-taseme hinnang; EL elupaigatüüpide aruande seisund puudub. |
| Ökosüsteemid | Keskkonnaülevaade - Ökosüsteemid - Öko hüved ja sidusus | 264 | puudub | teadmata | Ökosüsteemiteenused vs sidusus. |
| Seire (RKSP) | RKSP - meteoroloogiline seire | 439 | olemas | API:f_kliima_* | Meteoroloogiline seire. |
| Seire (RKSP) | RKSP - Mullaseire | 269 | olemas | API:f_keskkonnaseire | Mulla pH, orgaaniline süsinik, toitained ja mikroelemendid (mullaseire); meetodid muutunud, normidega ei ole võrreldud. |
| Seire (RKSP) | RKSP - Kiirgusseire | 155 | puudub | teadmata | Kiirgusseire. |
| Seire (RKSP) | RKSP - Välisõhu seire | 141 | olemas | API:f_keskkonnaseire | Välisõhu kvaliteedi seire: NO2, PM10, PM2,5, O3, SO2, CO, benseen, BaP, metallid jaamade aastakeskmistena; jaama tüüp ja mõõtmise samm kinnitamata. |
| Seire (RKSP) | RKSP - Kompleksseire | 99 | puudub | teadmata | Kompleksseire. |
| Seire (RKSP) | RKSP - Metsaseire | 79 | olemas | API:f_keskkonnaseire | Metsaseire okka-/lehekadu (puude võra seisund) 1993-2025 klassidena; ICP Forests klassipiirid kinnitamata. |
| Seire (RKSP) | RKSP - Hüdroloogiline seire | 77 | olemas | API:f_hydroseire | Hüdroloogiline seire. |
| Välisõhk | Välisõhk - Heitkogused - Heitkoguste inventuur | 336 | osaliselt | teadmata | Heitkoguste inventuur (riiklik); meil käitiste aruanded. |
| Välisõhk | Välisõhk - Heitkogused - Heitkoguste ülevaade | 333 | osaliselt | teadmata | Heitkoguste ülevaade. |
| Välisõhk | Välisõhk - Heitkogused - Tegevusalade heide mullid | 273 | osaliselt | API:t_heitkogus_allikas_curr | Tegevusalade heide. |
| Välisõhk | Keskkonnaülevaade - Õhk - Peamised heiteallikad | 267 | olemas | API:t_heitkogus_allikas_curr | Sektorid (käitiste aruanded, mitte riiklik inventuur). |
| Välisõhk | Keskkonnaülevaade - Õhk - Peamiste saasteainete heitkogused | 254 | olemas | API:t_heitkogus_allikas_curr | Saasteained käitiste aruannetes. |
| Välisõhk | Välisõhk - Heitkogused - NEC eesmärgid | 241 | puudub | väline | NEC eesmärgid (riiklik vähendamiskohustus). |
| Välisõhk | Keskkonnaülevaade - Õhk - Õhusaaste tervisemõju | 228 | puudub | väline | Tervisemõju (EEA hinnangud). |
| Vesi | Põhjaveebilanss | 1011 | olemas | API:f_pohjaveevarud + t_awtabel002_01_curr + f_veehaarded + f_veehaarded_puurauk | Põhjaveevõtt vs kinnitatud olmevaru põhjaveekogumi kaupa veehaarete registri kaudu; varu ühik (m³/ööpäevas) kinnitamata, varu kehtib ainult veemaardlatele. |
| Vesi | Keskkonnaülevaade - Vesi - Pinnaveekogumite koondseisund | 245 | olemas | API:f_veekogumi_seisundid | Pinnaveekogumite seisund (paaritatud võrdlus). |
| Vesi | Keskkonnaülevaade - Vesi - Põhjaveekogumite koondseisund | 223 | osaliselt | API:f_pohjaveekogumi_seisud | Põhjaveekogumid 2014 ja 2020; koodid on erinevad, seega muutust ei arvutata. |
| Vesi | Keskkonnaülevaade - Vesi - NO3 põhjavees | 186 | olemas | API:f_keskkonnaseire | Põhjavee nitraadi 90. protsentiil ja normi ületanute osakaal aastati (seireandmed); seirekohtade koosseis muutub aastati. |
| Vesi | Keskkonnaülevaade - Vesi - Veekasutus | 173 | olemas | API:t_awtabel004_curr | Veekasutus sektori ja veeliigi järgi 2022-2025 (veearuanded); neli aastat. |
| Vesi | Keskkonnaülevaade - Vesi - Eutrofeerumine | 156 | osaliselt | API:f_keskkonnaseire | Üldlämmastiku ja -fosfori mediaanid jõgedes, järvedes ja rannikuvees; veekogumite eutrofeerumise hinnang (klassifitseerimine) puudub. |
| Vesi | Keskkonnaülevaade - Vesi - Reostuskoormused merre | 138 | osaliselt | API:f_reoveealad_koormus | Meil väljalaskmete heitvee koormus (N, P jt) kokku, mitte merre jõudev koormus. |
