"""Tests for the headline indicators and the data status line."""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

import pytest

import site_hub as hub
import site_pages as sp

META = {"generated_utc": "2026-10-05T08:00:00+00:00"}


def forest(distinguishable: bool = True) -> dict[str, Any]:
    ratio = [{"year": y, "value": v, "err": 0.1} for y, v in ((2014, 0.6), (2024, 0.7))]
    stock = {"pct": -0.064, "from": 2014, "to": 2024, "distinguishable": distinguishable}
    return {
        "meta": META,
        "national": {
            "felling_to_increment_5y": ratio,
            "stock": [{"year": 2024, "value": 452843.0, "err": 0.02}],
        },
        "changes": {"stock": {"last_10_years": stock}},
    }


def test_numbers_use_estonian_format() -> None:
    assert hub.num(12345.678, 1) == "12\u00a0345,7"
    assert hub.num(-6.44, 1) == "\u22126,4" and hub.signed(0.526, 2) == "+0,53"
    assert hub.num(-0.001, 1) == "0,0"  # no minus sign on a rounded zero


def test_forest_headline_states_error_and_whether_the_change_exceeds_it() -> None:
    ratio, stock = hub.headlines("mets", {"forest": forest()})
    assert ratio.value == "70%" and "±7 protsendipunkti" in ratio.text
    assert ratio.compare == "2014: 60%"
    assert stock.value == "453 mln m³" and "ületab veapiiri" in stock.compare
    _, unclear = hub.headlines("mets", {"forest": forest(distinguishable=False)})
    assert "ei ületa veapiiri" in unclear.compare


def test_water_headline_uses_the_last_full_assessment() -> None:
    years = [
        {"year": 2010, "n": 700, "share_good": 0.69},
        {"year": 2015, "n": 720, "share_good": 0.57},
        {"year": 2024, "n": 160, "share_good": 0.18},  # only a part is assessed
    ]
    (w,) = hub.headlines("vesi", {"water": {"meta": META, "by_year": years}})
    assert w.value == "57%" and "2015" in w.text and w.compare == "2010: 69%"


def test_air_headline_skips_the_running_year() -> None:
    rows = [
        {"year": 2025, "stations": 6, "over50_max": 2},
        {"year": 2026, "stations": 6, "over50_max": 30},
    ]
    mon = {"meta": META, "air": {"indicators": {"Peened osakesed (PM 10)": {"years": rows}}}}
    (a,) = hub.headlines("valisohk", {"monitoring": mon})
    assert a.value == "2 päeva" and "2025" in a.text


@pytest.mark.parametrize("slug", list(hub.HEADLINES))
def test_missing_data_give_no_headline(slug: str) -> None:
    assert hub.headlines(slug, {}) == [] and hub.headlines_html(slug, {}) == ""


def test_status_names_publishers_and_analysis_dates() -> None:
    res = {"energy": {"meta": {"generated_utc": "2026-10-28T23:00:00+00:00"}}, "forest": forest()}
    text = hub.status_html(["energy", "forest", "hydro"], res)
    assert "Statistikaamet, Eurostat, Keskkonnaagentuur" in text
    assert "05.10.2026\u201328.10.2026" in text and "Jõgede" not in text


def test_every_analysis_has_a_publisher_and_every_headline_a_section() -> None:
    assert set(hub.DATA) | {"derived"} == set(sp.USES)
    source = Path(hub.__file__).read_text(encoding="utf-8")
    prefixes = "|".join(hub.DATA)
    anchors = set(re.findall(rf'"((?:{prefixes})-\w+)"', source))
    sections = {
        f"{kind}-{key}"
        for blocks in sp.ANALYSES.values()
        for kind, parts in blocks
        for key, heading in parts
        if heading
    }
    assert len(anchors) >= 12 and anchors <= sections


def test_every_part_of_a_page_has_a_builder_and_every_script_exists() -> None:
    src = Path("site_src")
    for blocks in sp.ANALYSES.values():
        for kind, parts in blocks:
            text = (src / f"{kind}-page.js").read_text(encoding="utf-8")
            assert f"mount('{kind}'" in text
            for key, _ in parts:
                assert re.search(rf"^    {key}\b", text, re.M), f"{kind}-page.js: no builder {key}"
    listed = sp.scripts(sp.USES)
    assert len(listed) == len(set(listed))
    assert set(listed) == {p.name for p in src.glob("*.js")}


def test_sources_name_publisher_licence_and_day_and_cannot_close_the_script() -> None:
    res = {"energy": {"meta": {"generated_utc": "2026-10-28T10:00:00Z"}}}
    text = hub.sources_json(["energy", "forest"], res)
    data = json.loads(text)
    assert "<" not in text
    assert set(data["analyses"]) == {"energy"}
    assert data["analyses"]["energy"]["day"] == "28.10.2026"
    assert data["analyses"]["energy"]["owners"]["ghgsec"] == "Eurostat"
    assert {o for i in hub.DATA.values() for o in i.owners} <= set(data["licences"])


def test_a_result_links_to_the_run_that_made_it() -> None:
    meta = {"generated_utc": "2026-12-01T00:00:00+00:00"}
    assert "arvutuskäik" not in hub.status_html(["climate"], {"climate": {"meta": meta}})
    run = {"id": "7", "url": "https://github.com/o/r/actions/runs/7", "commit": "abc"}
    page = hub.status_html(["climate"], {"climate": {"meta": meta | {"run": run}}})
    assert '<a href="https://github.com/o/r/actions/runs/7">arvutuskäik 7</a>' in page
