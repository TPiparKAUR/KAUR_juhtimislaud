# Projekti juhised

Avalik leht „Keskkonnaülevaade“ (GitHub Pages): KAUR-i, Statistikaameti ja Eurostati andmete analüüsid graafikutena.

## Loe enne tööd
- `docs/head-tavad.md` – reeglid ja varasemate voorude õppetunnid.
- `docs/seis_ja_jargmised_sammud.md` – seis, avatud küsimused.
- `docs/projekti_ulevaatus_2026-12.md` – vaatenurgad, uurimisküsimused, prioriteedid.
- `data/andmevood.toml` – kust iga tulemus tuleb ja kuidas seda uuendada.

## Käsud
```bash
uv sync --all-extras
uv run ruff check .
uv run ruff format --check .
uv run mypy .
uv run pytest -q                                        # brauseritestid ~1,5 min
git fetch origin                                        # tulemusharud
uv run python build_site.py --published --out _site     # leht avaldatud andmetega
uv run python refresh.py all                            # andmeuuenduse plaan; --run ainult kasutaja käsul
```

## Reeglid
- Lehe tekst eesti keeles; kood ja commit'id inglise keeles. Tõlgendamata eeldus on „kinnitamata“.
- Avaldatakse ainult koondeid: ei nimesid, koordinaate, käitisi ega vabateksti. Mandaate koodi ei panda.
- Andmepäringud jooksevad GitHub Actionsis; tulemused on harudes, `scratch/` ei lähe reposse.
- Push `main`-i avaldab lehe. Tee töö harus ja küsi enne luba.
- Andmeid uuendatakse ainult kasutaja käsul (`refresh.py --run`); ajastust ei lisata. Ka see muudab avalikku lehte.
- Üks muudatus = üks commit; enne seda kõik neli kontrolli ja graafik päris andmetega (1280 ja 375 px).

## Iga arendusvooru lõpus (kohustuslik)
Täienda `docs/head-tavad.md`: lisa logisse kuupäev, mis tehti, mis toimis, mis ei toiminud ja mida järgmisel korral teisiti
teha. Kui voorust tuleb üldine õppetund, lisa see reeglina koos põhjendusega.
