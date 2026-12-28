"""End-to-end: synthetic analysis -> climate.json -> built site -> charts render without errors."""

from __future__ import annotations

import functools
import http.server
import json
import re
import socketserver
import threading
import urllib.request
from collections.abc import Iterator
from pathlib import Path
from typing import Any

import polars as pl
import pytest
from playwright.sync_api import Browser, Page, sync_playwright
from playwright.sync_api import Error as PlaywrightError

import build_site as b
import climate_analysis as ca
import derived_analysis as da
import energy_analysis as ea
import ghg_analysis as ga
import heat_analysis as ha
import monitoring_catalog as mc
import review_sheet as rs
import run_airenergy as ra
import run_climate as rc
import run_forest as rf
import run_hydro as rh
import run_monitoring as rmo
import run_nature as rna
import run_waste as rw
import run_water as rwa
import shares_analysis as sa
import site_pages as sp
from tests import test_air_analysis as tai
from tests import test_bird_analysis as tbi
from tests import test_circular_analysis as tci
from tests import test_crown_analysis as tcr
from tests import test_derived_analysis as tde
from tests import test_energy_analysis as ten
from tests import test_ghg_analysis as tg
from tests import test_heat_analysis as the
from tests import test_monitoring_catalog as tma
from tests import test_nature_analysis as tna
from tests import test_predator_analysis as tpr
from tests import test_shares_analysis as tsh
from tests import test_soil_analysis as tso
from tests import test_water_analysis as twa
from tests import test_wateruse_analysis as twu
from tests.test_airenergy_analysis import emissions, heat_rows
from tests.test_climate_analysis import STATIONS
from tests.test_forest_analysis import cube as forest_cube
from tests.test_run_climate import monthly_frame
from tests.test_run_hydro import CATALOG, frame
from tests.test_waste_analysis import frame as waste_frame

CHROMIUM_FALLBACK = Path("/opt/pw-browsers/chromium")


def synthetic_daily(code: str, base: float, amp: float) -> pl.DataFrame:
    rows = [
        (s, y, 1 + (d // 31) % 12, base + amp * ((d + i + y) % 7 - 3))
        for i, s in enumerate(STATIONS)
        for y in range(1991, 2026)
        for d in range(366)
    ]
    return pl.DataFrame(rows, schema=["jaam_kood", "aasta", "kuu", "vaartus"], orient="row")


@pytest.fixture(scope="module")
def site(tmp_path_factory: pytest.TempPathFactory) -> Iterator[str]:
    tmp = tmp_path_factory.mktemp("site")
    stations = pl.DataFrame(
        {
            "jaam_kood": STATIONS,
            "laiuskraad": 58.0,
            "pikkuskraad": 25.0,
            "korgus_merepinnast_m": 10.0,
        }
    )
    elements = pl.DataFrame(
        {
            "element_kood": [rc.TEMP, rc.PREC],
            "element_nimi": ["T", "P"],
            "element_nimi_eng": ["Temp", "Prec"],
            "element_yhik_eng": ["°C", "mm"],
        }
    )
    idx = ca.daily_indices(
        synthetic_daily("x", 8, 5), synthetic_daily("n", -2, 5), synthetic_daily("p", 1, 2)
    )
    checks = {
        "monthly_vs_daily_mean_temperature": {
            "station": "AJHARK01",
            "months_compared": 10,
            "max_abs_diff_degC": 0.05,
            "median_abs_diff_degC": 0.02,
        }
    }
    data = rc.build(monthly_frame(), idx, stations, elements, checks, reps=50)
    fd = data["extremes"]["FD"]
    assert fd["mean"] and fd["trend"]["n"] == len(fd["aasta"])  # trend is computed on the mean
    cj = tmp / "climate.json"
    cj.write_text(json.dumps(data), encoding="utf-8")
    hydro = rh.build(frame(list(range(1, 8)), {2020, 2023}), CATALOG, climate=data)
    assert hydro["climate_link"] is not None  # synthetic years overlap with the climate series
    hj = tmp / "hydro.json"
    hj.write_text(json.dumps(hydro), encoding="utf-8")
    em = emissions().with_columns(
        aine_arvestus_meetod=pl.lit("AS"), cas_kood=pl.lit("124-38-9"), luba_versioon=pl.lit(1)
    )
    air = ra.build(em, heat_rows([]), generated="2026-01-01T00:00:00+00:00")
    aj = tmp / "airenergy.json"
    aj.write_text(json.dumps(air), encoding="utf-8")
    wj = tmp / "waste.json"
    wj.write_text(json.dumps(rw.build(waste_frame(), None, "2026-01-01")), encoding="utf-8")
    fj = tmp / "forest.json"
    forest = rf.build(forest_cube(), "2026-01-01")
    ten_years = {"from": 2014, "to": 2024, "pct": -0.06, "distinguishable": True}
    forest["changes"]["stock"] = {"last_10_years": ten_years}  # the cube spans fewer years
    fj.write_text(json.dumps(forest), encoding="utf-8")
    wtj = tmp / "water.json"
    wtj.write_text(
        json.dumps(
            rwa.build(twa.register(), twa.states(), twa.pressures(), twa.gw(), "2026-01-01")
        ),
        encoding="utf-8",
    )
    nj = tmp / "nature.json"
    nj.write_text(
        json.dumps(
            rna.build(
                tna.alad(),
                tna.rahvalad(),
                tna.habitats_frame(),
                tna.species_frame(),
                tna.sites_frame(),
                tna.vepid_frame(),
                "2026-01-01",
            )
        ),
        encoding="utf-8",
    )
    mj = tmp / "monitoring.json"
    mj.write_text(
        json.dumps(
            rmo.build(
                mc.catalog(tma.agg()),
                pl.concat(
                    [tcr.frame(), tso.frame(), tai.frame(), tbi.frame(), tpr.frame()],
                    how="diagonal_relaxed",
                ),
                "2026-01-01",
            )
        ),
        encoding="utf-8",
    )
    uj = tmp / "wateruse.json"
    uj.write_text(json.dumps(twu.sample_build()), encoding="utf-8")
    ej = tmp / "energy.json"
    ej.write_text(
        json.dumps(
            ea.build(
                ten.balance_frame(),
                ten.electricity_frame(),
                ten.capacity_frame(),
                "2026-01-01",
            )
            | {"heat": ha.build(the.ke034(), the.ke035(), the.ke20())}
            | {"ghg": ga.build(tg.frame(), "2026-01-01")}
            | {"shares": sa.build(tsh.frame())}
        ),
        encoding="utf-8",
    )
    cij = tmp / "circular.json"
    cij.write_text(json.dumps(tci.build()), encoding="utf-8")
    topics = b.load_topics(Path("data/teemad.toml"), Path("data/kaur_viz_inventar.csv"))
    out = tmp / "_site"
    results = (cj, hj, aj, wj, fj, wtj, nj, uj, mj, ej, cij)
    b.build(topics, out, {p.stem: p for p in results})
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(out))
    handler.log_message = lambda *a, **k: None  # type: ignore[attr-defined]
    with socketserver.TCPServer(("127.0.0.1", 0), handler) as srv:
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        yield f"http://127.0.0.1:{srv.server_address[1]}"
        srv.shutdown()


@pytest.fixture(scope="module")
def browser() -> Iterator[Browser]:
    with sync_playwright() as pw:
        try:
            br = pw.chromium.launch()
        except PlaywrightError:
            if not CHROMIUM_FALLBACK.exists():
                pytest.skip("no Chromium available")
            br = pw.chromium.launch(executable_path=str(CHROMIUM_FALLBACK))
        yield br
        br.close()


@pytest.mark.browser
@pytest.mark.parametrize(
    "path,min_svgs",
    [
        ("index.html", 3),
        ("ilm-ja-kliima.html", 9),
        ("vesi.html", 9),
        ("valisohk.html", 4),
        ("energeetika.html", 1),
        ("jaatmed.html", 4),
        ("mets.html", 3),
        ("okosusteemid.html", 2),
        ("liigid.html", 2),
        ("muld-ja-maahoive.html", 1),
    ],
)
def test_pages_render_charts_without_errors(
    browser: Browser, site: str, path: str, min_svgs: int
) -> None:
    page = browser.new_page(viewport={"width": 1000, "height": 800})
    errors: list[str] = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.route("**/public.tableau.com/**", lambda r: r.abort())  # embeds are not under test
    page.goto(f"{site}/{path}")
    page.wait_for_selector(".viz-stage > svg")
    page.wait_for_timeout(300)
    real_errors = [e for e in errors if "tableau" not in e.lower() and "ERR_FAILED" not in e]
    assert real_errors == []
    assert page.locator(".viz-stage > svg").count() >= min_svgs
    assert page.locator(".viz-table table").count() >= 1  # text/table view exists
    assert page.locator(".viz-title").count() >= min_svgs - 1
    assert "Graafikut ei saanud joonistada" not in page.content()
    assert "undefined" not in page.inner_text("main") and "NaN" not in page.inner_text("main")
    page.close()


@pytest.mark.browser
def test_one_broken_chart_or_file_leaves_the_rest_of_the_page(browser: Browser, site: str) -> None:
    page = browser.new_page()
    page.route("**/public.tableau.com/**", lambda r: r.abort())
    page.route("**/data/monitoring.json", lambda r: r.fulfill(status=503))
    data = page.request.get(f"{site}/data/forest.json").json()
    data["species"] = [{}]  # one chart of the first block cannot be drawn
    page.route("**/data/forest.json", lambda r: r.fulfill(json=data))
    page.goto(f"{site}/mets.html", wait_until="networkidle")
    assert "ei saanud joonistada" in page.inner_text("[data-forest=species]")
    assert page.locator("[data-forest=age] .viz-stage > svg").count() == 1
    assert page.get_by_text("andmeid ei saanud laadida").count() == 1  # said once per block
    page.close()


@pytest.mark.browser
def test_review_sheet_has_the_message_of_every_chart(
    browser: Browser, site: str, tmp_path: Path
) -> None:
    rows = rs.charts(browser, site, "jaatmed.html")
    page = browser.new_page()
    page.route("**/public.tableau.com/**", lambda r: r.abort())  # embeds never go idle
    page.goto(f"{site}/jaatmed.html", wait_until="networkidle")
    closed = page.locator(".viz-title").count()
    for fold in page.locator("details.more > summary").all():
        fold.click()
    page.wait_for_timeout(300)
    assert len(rows) == page.locator(".viz-title").count() >= closed > 5
    page.close()
    assert all(len(r) == len(rs.READ) and r[2] and r[4] for r in rows)
    assert all(r[-1].startswith(f"{rs.SITE}jaatmed.html#") for r in rows)
    rs.write(tmp_path / "x.csv", rows)
    head = (tmp_path / "x.csv").read_text(encoding="utf-8-sig").splitlines()[0]
    assert head.split(";") == [*rs.READ, *rs.ANSWER]


@pytest.mark.browser
def test_hub_loads_only_what_it_draws(browser: Browser, site: str) -> None:
    page = browser.new_page()
    asked: list[str] = []
    page.on("request", lambda r: asked.append(r.url.rsplit("/", 1)[-1]))
    page.goto(f"{site}/index.html", wait_until="networkidle")
    assert {a for a in asked if a.endswith(".json")} == {"climate.json", "hydro.json"}
    assert {a for a in asked if a.endswith("-page.js")} == {"climate-page.js", "hydro-page.js"}
    page.close()


@pytest.mark.browser
def test_hover_shows_tooltip(browser: Browser, site: str) -> None:
    page = browser.new_page(viewport={"width": 1000, "height": 800})
    page.route("**/public.tableau.com/**", lambda r: r.abort())
    page.goto(f"{site}/index.html")
    page.wait_for_selector(".viz-stage > svg")
    svg = page.locator("[data-climate=annual] svg").first
    svg.scroll_into_view_if_needed()  # the chart may start below the fold, depending on fonts
    box = svg.bounding_box()
    assert box is not None
    page.mouse.move(box["x"] + box["width"] * 0.5, box["y"] + 100)
    page.wait_for_timeout(100)
    assert page.locator(".viz-tip").is_visible()
    assert "jaama" in page.locator(".viz-tip").inner_text()
    page.close()


PUNCH_PAGES = ["index.html", "ilm-ja-kliima.html", "vesi.html", "valisohk.html", "energeetika.html",
               "jaatmed.html", "mets.html", "okosusteemid.html", "liigid.html", "muld-ja-maahoive.html"]  # fmt: skip


@pytest.mark.browser
@pytest.mark.parametrize("path", PUNCH_PAGES)
def test_every_chart_has_a_punchline(browser: Browser, site: str, path: str) -> None:
    """Each chart block carries a data-derived main message (puänt) above its title."""
    page = browser.new_page(viewport={"width": 1000, "height": 800})
    page.route("**/public.tableau.com/**", lambda r: r.abort())
    page.goto(f"{site}/{path}")
    page.wait_for_selector(".viz-stage > svg")
    page.wait_for_timeout(300)
    missing = page.evaluate(
        """() => [...document.querySelectorAll('[data-climate],[data-hydro],[data-airenergy],[data-waste],[data-forest],[data-water],[data-nature],[data-wateruse],[data-monitoring],[data-energy],[data-circular],[data-derived]')]
            .filter((h) => h.querySelector('.viz-stage > svg') && !h.querySelector('.viz-punch'))
            .map((h) => Object.values(h.dataset).join(':'))"""
    )
    assert missing == []
    texts = page.eval_on_selector_all(".viz-punch", "els => els.map(e => e.textContent)")
    assert all(t.strip() and "undefined" not in t and "NaN" not in t for t in texts)
    page.close()


OVERFLOW_JS = """() => {
  const bad = [];
  for (const svg of document.querySelectorAll('.viz-stage > svg')) {
    const top = svg.getBoundingClientRect().top;
    for (const m of svg.querySelectorAll('circle, path, rect'))
      if (m.getBoundingClientRect().height && m.getBoundingClientRect().top < top - 1) {
        bad.push(svg.getAttribute('aria-label'));
        break;
      }
  }
  return bad;
}"""


@pytest.mark.browser
@pytest.mark.parametrize("path", PUNCH_PAGES)
def test_no_mark_is_drawn_outside_its_chart(browser: Browser, site: str, path: str) -> None:
    """The value axis must cover the data; otherwise lines run through the chart title."""
    page = browser.new_page(viewport={"width": 1000, "height": 800})
    page.route("**/public.tableau.com/**", lambda r: r.abort())
    page.goto(f"{site}/{path}")
    page.wait_for_function("!document.documentElement.classList.contains('js-loading')")
    assert page.evaluate(OVERFLOW_JS) == []
    page.close()


@pytest.mark.browser
def test_axis_helpers(browser: Browser, site: str) -> None:
    page = browser.new_page()
    page.route("**/public.tableau.com/**", lambda r: r.abort())
    page.goto(f"{site}/index.html")
    page.wait_for_selector(".viz-stage > svg")
    kit = "window.KaurCharts.kit"
    assert page.evaluate(f"{kit}.axisTicks(0, 13000, 5)")[-1] >= 13000
    low_high = page.evaluate(f"{kit}.axisTicks(430, 495, 5)")
    assert low_high[0] <= 430 and low_high[-1] >= 495
    years = page.evaluate(f"{kit}.yearLabels(Array.from({{length: 35}}, (_, i) => 1990 + i), 8)")
    assert years[-1] == 2024 and years[-1] - years[-2] >= 3
    # A missing year breaks the line; a regular two-year step does not.
    path = f"{kit}.linePath({{pts}}, (v) => v, (v) => v)"
    assert page.evaluate(path.format(pts="[[2017,1],[2018,1],[2020,1],[2021,1]]")).count("M") == 2
    assert page.evaluate(path.format(pts="[[2016,1],[2018,1],[2020,1]]")).count("M") == 1
    page.close()


@pytest.mark.browser
def test_csv_has_plain_numbers_and_keeps_text(browser: Browser, site: str) -> None:
    page = browser.new_page()
    page.route("**/public.tableau.com/**", lambda r: r.abort())
    page.goto(f"{site}/index.html")
    page.wait_for_function("!document.documentElement.classList.contains('js-loading')")
    text = page.evaluate(
        """() => KaurCharts.csvText({ head: ['Aasta', 'Osa, %', 'Kogus (t)', 'Vahemik'],
          rows: [['2024', '12,5%', '1\u00a0234\u202f567,8', '1,0 … 2,0'], ['2025', '\u2212 3', '\u2013', 'a;"b"']] })"""
    )
    assert text == (
        "\ufeffAasta;Osa, %;Kogus (t);Vahemik\r\n"
        '2024;12,5;1234567,8;1,0 … 2,0\r\n2025;-3;;"a;""b"""\r\n'
    )
    page.close()


@pytest.mark.browser
def test_every_chart_names_its_source_and_can_be_downloaded(browser: Browser, site: str) -> None:
    page = browser.new_page()
    page.route("**/public.tableau.com/**", lambda r: r.abort())
    page.goto(f"{site}/energeetika.html")
    page.wait_for_function("!document.documentElement.classList.contains('js-loading')")
    charts = page.locator(".viz-stage > svg").count()
    assert page.locator(".viz-src").count() == charts
    assert page.locator(".viz-reuse button").count() == charts
    greenhouse = page.locator("[data-energy=ghgsec] .viz-src").inner_text()
    assert "Eurostat" in page.locator("[data-energy=enshares] .viz-src").inner_text()
    assert "Eurostat" in greenhouse and "CC BY 4.0" in greenhouse
    electricity = page.locator("[data-energy=enelec]")
    assert "Statistikaamet" in electricity.locator(".viz-src").inner_text()
    electricity.locator("summary").click()
    with page.expect_download() as download:
        electricity.locator(".viz-reuse button").click()
    assert download.value.suggested_filename == "elektritootmine-kutuse-ja-allika-jargi.csv"
    page.close()


def question_page(browser: Browser, site: str, answers: dict[str, Any], width: int) -> Page:
    """Every question chart on one page, drawn from ``answers``."""
    page = browser.new_page(viewport={"width": width, "height": 800})
    scripts = sp.scripts(["derived"])
    page.route(
        "**/questions.html",
        lambda r: r.fulfill(
            content_type="text/html",
            body='<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="assets/charts.css">'
            + "".join(f'<div data-derived="{k}"></div>' for k in ("intro", *da.SECTIONS))
            + "".join(f'<script src="assets/{n}"></script>' for n in scripts),
        ),
    )
    page.route("**/data/derived.json", lambda r: r.fulfill(json=answers))
    errors: list[str] = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(f"{site}/questions.html")
    page.wait_for_function(
        f"document.querySelectorAll('.viz-punch').length === {len(da.SECTIONS)}", timeout=5000
    )
    assert errors == []
    return page


@pytest.mark.browser
@pytest.mark.parametrize("width", [375, 1000])
def test_every_question_is_answered_with_a_chart(browser: Browser, site: str, width: int) -> None:
    page = question_page(browser, site, da.derive(tde.results()), width)
    assert page.locator(".viz-stage > svg").count() == len(da.SECTIONS)
    text = page.inner_text("body")
    assert "undefined" not in text and "NaN" not in text and "ei ole eristatav" not in text
    assert page.evaluate(OVERFLOW_JS) == []
    marks = "els => els.filter(m => !/\\d/.test(m.getAttribute('aria-label') || '')).length"
    assert page.eval_on_selector_all(".viz-stage > svg [tabindex]", marks) == 0
    page.close()


@pytest.mark.browser
def test_an_uncertain_relation_is_not_stated_as_a_fact(browser: Browser, site: str) -> None:
    answers = da.derive(tde.results())
    s = answers["sections"]
    for key in ("shalewaste", "nitrogenrunoff", "lowflow"):
        s[key]["spearman"] |= {"lo": -0.2, "hi": 0.6}
    for key in ("heatweather", "riverheat"):
        s[key]["fit"] |= {"lo": -0.2, "hi": 0.6}
    s["pinecrown"]["change_err_pp"] = 99
    page = question_page(browser, site, answers, 1000)
    for key in ("shalewaste", "nitrogenrunoff", "lowflow", "heatweather", "riverheat"):
        punch = page.locator(f"[data-derived={key}] .viz-punch").inner_text()
        assert "ei ole" in punch and "eristatav" in punch
    assert "ei ületa valimiviga" in page.locator("[data-derived=pinecrown]").inner_text()
    page.close()


@pytest.mark.browser
def test_axis_labels_are_not_rounded_away(browser: Browser, site: str) -> None:
    page = question_page(browser, site, da.derive(tde.results()), 1000)
    for ticks, dec in (("[0, 2.5, 5, 7.5]", 1), ("[0, 5, 10]", 0), ("[1.25, 1.5]", 2)):
        assert page.evaluate(f"KaurCharts.kit.tickDec({ticks}, 0)") == dec
    page.close()


def punch_with(browser: Browser, site: str, path: str, name: str, js: str, selector: str) -> str:
    """Text of ``selector`` after ``data/<name>.json`` has been changed by the JS body ``js``."""
    page = browser.new_page(viewport={"width": 1000, "height": 800})
    page.route("**/public.tableau.com/**", lambda r: r.abort())
    data = page.request.get(f"{site}/data/{name}.json").json()
    changed = page.evaluate(f"(d) => {{ {js}; return d; }}", data)
    page.route(f"**/data/{name}.json", lambda r: r.fulfill(json=changed))
    page.goto(f"{site}/{path}")
    page.wait_for_function("!document.documentElement.classList.contains('js-loading')")
    text = page.locator(selector).first.inner_text().replace("\u2013", "-")
    page.close()
    return text


@pytest.mark.browser
def test_felling_below_increment_is_not_read_as_a_growing_forest(
    browser: Browser, site: str
) -> None:
    """Increment includes trees that die on their own, so felling below it proves no growth."""
    sel = "[data-forest=balance] .viz-punch"
    js = "d.national.stock.forEach((r, i, a) => { r.err = 0.01; r.value = 1e5 * (%s); })"
    falling = punch_with(browser, site, "mets.html", "forest", js % "a.length - i", sel)
    assert "tagavara siiski vähenes" in falling and "surevad" in falling
    rising = punch_with(browser, site, "mets.html", "forest", js % "1 + i", sel)
    assert "vähenes" not in rising and "juurdekasvust" in rising


@pytest.mark.browser
def test_uncertain_climate_trend_is_not_stated_as_a_change(browser: Browser, site: str) -> None:
    sel = "[data-climate=precip] .viz-punch"
    js = "Object.assign(d.precipitation.annual.trend, {slope_per_decade: 3, lo: %s, hi: 9})"
    assert "kindlat muutust" in punch_with(
        browser, site, "ilm-ja-kliima.html", "climate", js % "-1", sel
    )
    assert "on kasvanud" in punch_with(
        browser, site, "ilm-ja-kliima.html", "climate", js % "1", sel
    ).replace("1991-2025", "").replace("  ", " ")


@pytest.mark.browser
def test_bird_index_inside_its_range_is_no_change(browser: Browser, site: str) -> None:
    sel = "[data-monitoring=bindex] .viz-punch"
    js = "Object.assign(d.birds.composite.at(-1), {index: 109, lo: %s, hi: 118})"
    unsure = punch_with(browser, site, "liigid.html", "monitoring", js % 96, sel)
    assert "kindlat muutust ei ole" in unsure
    sure = punch_with(browser, site, "liigid.html", "monitoring", js % 103, sel)
    assert "9% rohkem" in sure


@pytest.mark.browser
def test_double_counted_protected_areas_are_not_drawn(browser: Browser, site: str) -> None:
    """Results made before zones were left out show more than twice the area of national parks."""
    sel = "[data-nature=areas]"
    old = punch_with(
        browser, site, "okosusteemid.html", "nature", "delete d.protected_areas.zones", sel
    )
    assert "Graafik tuleb tagasi" in old and "tuhat ha" not in old
    assert "tuhat ha" in punch_with(browser, site, "okosusteemid.html", "nature", "", sel)


@pytest.mark.browser
def test_soil_medians_of_different_plots_are_not_a_trend(browser: Browser, site: str) -> None:
    js = """const i = d.soil.indicators, any = Object.values(i)[0];
      any.periods.forEach((r) => { r.plots = 50; });
      i['Orgaaniline süsinik'] = any;"""
    text = punch_with(
        browser, site, "muld-ja-maahoive.html", "monitoring", js, "[data-monitoring=sorg]"
    )
    assert "ei saa hinnata" in text and "80% proovidest" in text


@pytest.mark.browser
def test_fuel_jump_in_the_last_year_is_flagged(browser: Browser, site: str) -> None:
    """A tenfold jump of one fuel must not become the headline of the chart."""
    sel = "[data-energy=hfuel] .viz-punch"
    ok = "const f = d.heat.fuels; f.forEach((r) => { r.output_to_fuel = 0.8; r.Maagaas = 100; })"
    plain = punch_with(browser, site, "energeetika.html", "energy", ok, sel)
    assert "vajavad kontrolli" not in plain and "(2021)" in plain
    js = f"{ok}; f[f.length - 1].Maagaas = 5000"
    flagged = punch_with(browser, site, "energeetika.html", "energy", js, sel)
    assert "2021. aasta andmed vajavad kontrolli" in flagged
    assert "-ni (2020)" in flagged


@pytest.mark.browser
def test_energy_page_follows_the_data(browser: Browser, site: str) -> None:
    """Verbs, stock changes and jumps of the last year come from the data."""
    js = """const b = d.balance, f = d.final, n = b.length - 1;
      Object.assign(b[n], { production: 200000, net_imports: 10000, gae: 170000 });
      d.renewable_gae[0].share_pct = 50; d.renewable_gae[d.renewable_gae.length - 1].share_pct = 20;
      f.push({ ...f[f.length - 1], year: 2050, Transport: 2 * f[f.length - 1].Transport })"""
    args = (browser, site, "energeetika.html", "energy", js)
    assert "ressursis langes 50%-lt" in punch_with(*args, "[data-energy=endep] .viz-punch")
    assert "40 PJ toodetust" in punch_with(*args, "[data-energy=enprod] .viz-note")
    assert "transport +100%" in punch_with(*args, "[data-energy=enfinal] .viz-note")


@pytest.mark.browser
def test_trade_and_official_shares(browser: Browser, site: str) -> None:
    args = (browser, site, "energeetika.html", "energy")
    trade, shares = "[data-energy=entrade] .viz-punch", "[data-energy=enshares] .viz-punch"
    assert "2021. aastal kattis netoimport 29%" in punch_with(*args, "", trade)
    assert "18%-lt (2004) 36%-ni (2024); ELis oli see 18%" in punch_with(*args, "", shares)
    seller = "d.electricity_trade.forEach((r) => { r.exports = r.imports + 500; })"
    assert "rohkem, kui ostis: 0,5 TWh" in punch_with(*args, seller, trade)


@pytest.mark.browser
def test_month_chart_names_the_months(browser: Browser, site: str) -> None:
    page = browser.new_page()
    page.route("**/public.tableau.com/**", lambda r: r.abort())
    page.goto(f"{site}/energeetika.html", wait_until="networkidle")
    chart = page.locator("[data-energy=hmonth]")
    table = chart.locator("table").text_content() or ""
    assert table.startswith("Kuu") and "jaan" in table and "dets" in table
    page.close()


@pytest.mark.browser
def test_waste_growth_names_its_dependence_on_the_start_year(browser: Browser, site: str) -> None:
    js = """const other = [100, 180, 150, 165];
      d.decoupling = { base_year: 2002, years: other.map((v, i) => (
        { year: 2002 + i, gdp: 100 + 25 * i, dmc: 100 + 5 * i, waste: 100, waste_other: v })) }"""
    sel = "[data-circular=cdecouple] .viz-punch"
    text = punch_with(browser, site, "jaatmed.html", "circular", js, sel)
    assert "kõikunud 100-180 vahel" in text
    assert "2004. aastast: SKP +17%, need jäätmed +10%" in text


@pytest.mark.browser
def test_water_quality_statements_use_enough_sites_and_years(browser: Browser, site: str) -> None:
    js = """const years = (f) => Array.from({ length: 14 }, (_, i) => f(i, 2012 + i));
      d.meta.generated_utc = '2026-01-01T00:00:00';
      d.water_quality = {
        meta: { interpretation: [] },
        surface: { tp: [], tn: years((i, year) => (
          { year, category: 'Vooluveekogu', median: i ? 2 : 99, samples: 200, sites: i ? 40 : 1 })) },
        groundwater_nitrate: { limit_mg_no3_l: 50, rows_used: 1, years: years((i, year) => (
          { year, samples: 200, sites: 90, median: 5, p90: 40, share_over_limit: 0.05,
            site_share_over_limit: i < 7 ? 0.02 : 0.06, share_below_loq_mark: 0.3 })) } }"""
    args = (browser, site, "vesi.html", "monitoring", js)
    nutrients = punch_with(*args, "[data-monitoring=wqnutrients] .viz-punch")
    # 2012 had one site and is left out; equal values are not called a change.
    assert "püsis umbes samal tasemel: 2,00 mg/l (2013-2015) ja 2,00 mg/l (2023-2025)" in nutrients
    findings = punch_with(*args, "[data-monitoring=wqfindings] .findings")
    assert "6,0% seirekohtadest (2025)" in findings


@pytest.mark.browser
def test_water_use_keeps_loss_and_mine_water_apart(browser: Browser, site: str) -> None:
    js = """const y = [2024, 2025], M = 1e6;
      d.use_by_sector = y.map((year) => ({ year, reports: 5, kokku: 100 * M, sectors_sum: 90 * M,
        olme: 20 * M, toostus: 10 * M, jahutus: 40 * M, muu: 20 * M }));
      d.abstraction.groundwater = y.map((year) => ({ year, m3: 50 * M, reports: 5 }));
      d.use_by_type = y.flatMap((aruandeaasta) => [['Kaevandusvesi', 30], ['Karjäärivesi', 10],
        ['Põhjavesi', 8]].map(([veeliik, v]) => ({ aruandeaasta, veeliik, m3: v * M, reports: 1 })))"""
    args = (browser, site, "vesi.html", "wateruse", js)
    assert "80% pumbati 2025. aastal välja" in punch_with(*args, "[data-wateruse=wtype] .viz-punch")
    rest = punch_with(*args, "[data-wateruse=wsectorRest] .viz-punch")
    assert "kasutati 2025. aastal 60 mln" in rest and "kulus 20 mln" in rest
    legend = punch_with(*args, "[data-wateruse=wsector]")
    assert "Veekadu" in legend and "Jaotamata" not in legend


@pytest.mark.browser
def test_emission_change_is_stated_only_when_reports_allow_it(browser: Browser, site: str) -> None:
    """More reports naming a substance, or repeated rows, must not be read as more emissions."""
    js = """const row = (g, y, t, n) => ({ aruanne_aasta: y, aine_stat_grupp: g, tonnes: t, reports: n });
      const one = (g, y, t) => ({ aruanne_aasta: y, aine_stat_grupp: g, all_t: t, first_t: t, gap_share: 0 });
      const [a, b] = [d.meta.years[0], d.meta.years.at(-1)];
      d.pollutants = [row('SUB', a, 1000, N0), row('SUB', b, 3000, 100)];
      d.sensitivity = [one('SUB', a, 1000), one('SUB', b, LAST), one('CO2', a, 1)]"""
    args = (browser, site, "valisohk.html", "airenergy")
    sel = "[data-airenergy=pollutants] .viz-punch"

    def text(n0: int, last: int) -> str:
        js_now = js.replace("SUB", "SO2").replace("N0", str(n0)).replace("LAST", str(last))
        return punch_with(*args, js_now, sel)

    assert "tõusis 1,0 tuhandelt" in text(100, 3000)
    assert "ei saa hinnata" in text(20, 3000)
    assert "sõltub arvutusviisist" in text(100, 1000)


@pytest.mark.browser
def test_air_message_names_the_last_year_above_the_level(browser: Browser, site: str) -> None:
    js = """const I = d.air.indicators['Lämmastikdioksiid']; I.paired = null; I.limit2030 = 20;
      I.years = [2010, 2011, 2012, 2013, 2014, 2015].map((year, i) => ({ year, stations: 5, days: 1800,
        loq_share: 0, median: 6, min: 1, max: i < 2 ? 25 : 12 }))"""
    text = punch_with(browser, site, "valisohk.html", "monitoring", js, "[data-monitoring=anorm] .viz-punch")  # fmt: skip
    assert "Pärast 2011. aastat on kõik jaamad" in text and "umbes samal tasemel" in text


@pytest.mark.browser
def test_high_and_low_flow_have_their_own_messages(browser: Browser, site: str) -> None:
    js = """for (const e of Object.values(d.extremes)) {
      e.peak = e.years.map((_, i) => 100 + i); e.q7min = e.years.map((_, i) => 20 + i); }"""
    args = (browser, site, "vesi.html", "hydro", js)
    panel = "[data-hydro=extremes] .panels > div:nth-child({}) .viz-punch"
    assert "suurim tipp oli 1" in punch_with(*args, panel.format(1))
    assert "madalvesi oli 20 m³/s" in punch_with(*args, panel.format(2))


@pytest.mark.browser
def test_in_page_links_lead_to_their_sections(browser: Browser, site: str) -> None:
    """Every link of the contents list has a target, also when it is opened from another page."""
    page = browser.new_page(viewport={"width": 1000, "height": 800})
    page.route("**/public.tableau.com/**", lambda r: r.abort())
    ready = "!document.documentElement.classList.contains('js-loading')"
    for path in PUNCH_PAGES[1:]:
        page.goto(f"{site}/{path}")
        page.wait_for_function(ready)
        hrefs = page.eval_on_selector_all(".toc a", "els => els.map((a) => a.getAttribute('href'))")
        ids = page.eval_on_selector_all("main h2[id]", "els => els.map((h) => '#' + h.id)")
        assert hrefs and hrefs == ids, path
    page.goto("about:blank")
    page.goto(f"{site}/vesi.html#wateruse-wreserves")
    page.wait_for_function(ready)
    top = page.evaluate("document.getElementById('wateruse-wreserves').getBoundingClientRect().top")
    assert -5 <= top < 200
    page.close()


WASTE_BALANCE = """const y = d.meta.years, L = d.meta.latest_year, row = (aasta, maht_liik, tonnes) => (
        { aasta, maht_liik, tonnes, negative_tonnes: 0, rows: 1, negative_rows: 0 });
      d.flows = y.flatMap((a) => [row(a, 'Laoseis aasta alguses', 10), row(a, 'Jäätmeteke', 100),
        row(a, 'Import', 5), row(a, 'Taaskasutamine', a === L ? 60 : 20), row(a, 'Kõrvaldamine', 2),
        row(a, 'Ladestatud prügilasse', a === L ? 20 : 60), row(a, 'Eksport', 10),
        row(a, 'Määratlemata käitlemine', 8), row(a, 'Laoseis aasta lõpul', a === L ? 12 : 15),
        row(a, 'jäätmete taaskasutamine tagasitäitena, mille korral', a === L ? 45 : 1),
        row(a, 'jäätmete kasutamine peamiselt kütusena või energiaallikana', a === L ? 15 : 1)])"""


@pytest.mark.browser
def test_waste_treatment_uses_the_closed_balance(browser: Browser, site: str) -> None:
    args = (browser, site, "jaatmed.html", "waste", WASTE_BALANCE)
    treatment = punch_with(*args, "[data-waste=treatment] .viz-punch")
    assert "osa langes 60%-lt (2021) 20%-ni (2022)" in treatment
    assert "osa tõusis 20%-lt 60%-ni" in treatment
    # Only the last year names the operation of all recovered waste.
    operations = punch_with(*args, "[data-waste=operations] .viz-punch")
    assert "tagasitäiteks 75%" in operations and "Energiaks läks 25%" in operations
    assert "(alates 2022)" in punch_with(*args, "[data-waste=operations] .viz-note")
    dip = """const g = d.streams.municipal.flows['Jäätmeteke']; g.length = 0;
      [[2021, 6e5], [2021.5, 3e5], [2022, 6e5]].forEach(([aasta, tonnes]) => g.push({ aasta, tonnes }))"""
    municipal = punch_with(*args[:4], dip, "[data-waste=smunicipal] .viz-punch")
    assert "(2021: 600 kt, madalaim 2021.5: 300 kt)" in municipal
    # The largest gap of the balance is 3 t (2022: 115 in, 112 out and in stock).
    assert "ühel aastal on 3 tonni" in punch_with(*args, "[data-waste=methods] .methods")


def test_hub_links_and_footers_match_the_topic_pages(site: str) -> None:
    """Headline links lead to existing sections, and each page names its real data publishers."""

    def html_of(path: str) -> str:
        with urllib.request.urlopen(f"{site}/{path}") as r:
            return str(r.read().decode("utf-8"))

    hub_html = html_of("index.html")
    links = re.findall(r'<li><a href="([\w-]+\.html)#([\w-]+)"><b>', hub_html)
    assert len({page for page, _ in links}) >= 6
    for page, anchor in links:
        assert f'id="{anchor}"' in html_of(page), (page, anchor)
    assert "Andmed: Statistikaamet, Eurostat." in html_of("energeetika.html")
    assert "Andmed: Keskkonnaagentuur." in html_of("mets.html")


@pytest.mark.browser
def test_inconsistent_treatment_year_is_left_out(browser: Browser, site: str) -> None:
    js = "const r = d.waste[0]; r.treated = 3 * (r.recovery + r.disposal)"
    sel = "[data-circular=crecovery] .viz-note"
    args = (browser, site, "jaatmed.html", "circular")
    assert "Välja on jäetud" not in punch_with(*args, "", sel)
    assert "Välja on jäetud" in punch_with(*args, js, sel)


CAUSES_JS = """
const part = (good, ecological, chemical, both, chemical_assessed) =>
  ({ good, ecological, chemical, both, unknown: 0, chemical_assessed });
d.causes = [{ group: 'Järv', n: 40, before: part(20, 20, 0, 0, 10), after: part(5, 10, 20, 5, 35) }];
"""


@pytest.mark.browser
def test_the_cause_of_poor_status_is_read_from_the_data(browser: Browser, site: str) -> None:
    sel = "[data-water=causes] .viz-punch"
    text = punch_with(browser, site, "vesi.html", "water", CAUSES_JS, sel)
    assert "ei olnud korras 15 veekogumil 40-st (2015: 20)" in text
    assert "Ainult ohtlike ainete tõttu jäi hea seisund saavutamata 20 veekogumil" in text
