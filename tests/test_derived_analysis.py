"""Tests for the questions answered from published results."""

from __future__ import annotations

import copy
import json
import math
from typing import Any

import numpy as np
import pytest

import derived_analysis as d

META = {"generated_utc": "2026-10-05T08:00:00+00:00"}
YEARS = range(2000, 2026)
WARM = {y: ((y * 7) % 11) / 5 - 1 for y in YEARS}  # deg C, no trend


def estimate(a: float, b: float) -> list[dict[str, Any]]:
    return [{"year": 2014, "value": a, "err": 0.03}, {"year": 2024, "value": b, "err": 0.03}]


def results() -> dict[str, dict[str, Any]]:
    """Small results of every analysis, in the published structure."""
    electricity, sectors, energy, balance, production = [], [], [], [], []
    for y in YEARS:
        shale = 10_000.0 if y <= 2018 else 2_000.0
        wind = 500.0 if y <= 2018 else 1_500.0 + (1_000 if y == 2025 else 0)
        row: dict[str, Any] = {"year": y, d.SHALE: shale, "Tuul": wind, "Päike": 0.0, "Hüdro": 30.0}
        row |= {"Biomass, biogaas, muu taastuv": 1_000.0, "Maagaas": 60.0, "Muu": None}
        electricity.append(row | {"total": shale + wind + 1_090})
        balance.append({"year": y, "gae": 250_000.0 - 1_000 * (y - 2010), "final": 120_000.0})
        production.append({"year": y, "Põlevkivi": 100_000.0 + 1_000 * ((y * 5) % 13)})
        industry = 13.0 if y <= 2018 else 5.0
        energy.append({"year": y, "energy": industry + 2.5, d.ENERGY_INDUSTRY: industry})
        energy[-1]["Transport"] = 2.5
        sectors.append({"year": y, "total": industry + 4.0, "Energia": industry + 2.5})
        sectors[-1]["Põllumajandus"] = 1.5
    heat = [{"year": y, "heat_gwh": 8_000.0 - 250 * WARM[y]} for y in YEARS]
    for r in heat:
        r["heat_gwh"] += (-2_000 if r["year"] >= 2003 else 0) + (1_500 if r["year"] >= 2018 else 0)
    river = {
        "years": list(range(2012, 2026)),
        "summer_mean": [18 + 0.9 * WARM[y] for y in range(2012, 2026)],
    }
    flow = {
        "years": list(range(2012, 2026)),
        "q7min": [2 - 0.5 * WARM[y] for y in range(2012, 2026)],
    }
    crown = [0.6] * 5 + [0.2] * 5 + [0.5] * 5
    species = [
        {"name": f"liik {i}", "last": 100.0 * math.exp((i - 7) / 10), "extreme": False}
        for i in range(15)
    ]
    counties = {"A": (200.0, 150.0), "B": (200.0, 201.0)}
    air = {"unit": "µg/m³", "limit2030": 20.0, "who": 10.0}
    level = {"stations": 5, "median": 6.0, "min": 2.0, "max": 11.0}
    return {
        "energy": {
            "meta": META,
            "electricity": electricity,
            "balance": balance,
            "production": production,
            "ghg": {"sectors": sectors, "energy": energy},
            "heat": {"monthly": {"annual": heat}},
            "shares": {"years": [{"year": y, "total": 15.0 + (y - 2000)} for y in YEARS]},
        },
        "circular": {
            "meta": META,
            "gdp": [{"year": y, "gdp_meur": 20_000.0 + 500 * (y - 2010)} for y in YEARS],
            "waste": [{"year": y, "mining_energy": 1e7 + 1e5 * ((y * 5) % 13)} for y in YEARS],
        },
        "waste": {
            "meta": META | {"chapter_labels_short": {"01": "Kaevandamine", "17": "Ehitus"}},
            "generation_by_chapter": [
                {"aasta": y, "pohigrupp": k, "tonnes": 1e6 * (5 + sign * (y - 2000) / 10)}
                for y in YEARS
                for k, sign in (("01", -2), ("17", 1))
            ],
        },
        "water": {
            "meta": META,
            "baseline_distribution": {"n": 102, "classified": 100, "share_good": 0.4},
            "by_group_baseline": [
                {"group": "Järv", "classified": 80, "share_good": 0.5},
                {"group": "Meri", "classified": 20, "share_good": 0.0},
            ],
            "paired": {
                "baseline_year": 2015,
                "all": {"n": 50, "good_before": 25, "good_after": 10},
            },
        },
        "climate": {
            "meta": META,
            "temperature": {
                "monthly_grid": {
                    "cells": [[y, m, WARM[y], 20] for y in YEARS for m in range(1, 13)]
                },
                "seasonal": {"JJA": {"years": list(YEARS), "mean": list(WARM.values())}},
            },
        },
        "hydro": {
            "meta": META,
            "national_runoff": {
                "year": list(range(2012, 2026)),
                "pct_of_mean": [100 + 20 * WARM[y] for y in range(2012, 2026)],
            },
            "water_temperature": {str(c): river for c in (1, 2, 3)}
            | {d.KORELA: river | {"summer_mean": [30.0] * 14}},
            "extremes": {str(c): flow for c in range(1, 7)}
            | {str(d.NARVA): flow | {"q7min": [900.0] * 14}},
        },
        "forest": {
            "meta": META | {"latest_year": 2024},
            "national": {"stock_per_ha": estimate(210.0, 190.0)},
            "counties": {k: {"stock_per_ha": estimate(*v)} for k, v in counties.items()},
        },
        "monitoring": {
            "meta": META,
            "crown": {
                "species": {
                    d.PINE: [
                        {"year": 2011 + i, "share_damaged": s, "plots": 80, "trees": 1500}
                        for i, s in enumerate(crown)
                    ]
                }
            },
            "air": {
                "indicators": {
                    d.AIR[0]: air | {"years": [level | {"year": 2025}, level | {"year": 2026}]}
                }
            },
            "water_quality": {
                "groundwater_nitrate": {
                    "years": [
                        {
                            "year": y,
                            "sites": 350 if y < 2022 else 250,
                            "site_share_over_limit": 0.04,
                        }
                        for y in range(2014, 2027)
                    ]
                },
                "surface": {
                    "tn": [
                        {"category": "Vooluveekogu", "year": y, "median": 2 + 0.4 * WARM.get(y, 9)}
                        for y in range(2012, 2027)
                    ]
                },
            },
            "birds": {
                "years": [2010, 2025],
                "species": [*species, {"name": "erand", "last": 5000.0, "extreme": True}],
            },
        },
    }


@pytest.fixture(scope="module")
def sections() -> dict[str, Any]:
    out: dict[str, Any] = d.derive(results())
    assert d.missing(out) == []
    return dict(out["sections"])


def test_replacement_counts_renewables_only(sections: dict[str, Any]) -> None:
    s = sections["replacement"]
    assert (s["from"], s["to"]) == (2018, 2025)
    assert s["sources"][0]["change_twh"] == pytest.approx(-8)
    assert s["renewable_change_twh"] == pytest.approx(2)
    assert s["replaced_pct"] == pytest.approx(25)
    assert s["replaced_range_pct"] == [pytest.approx(12.5), pytest.approx(25)]


def test_crossover_finds_the_first_year(sections: dict[str, Any]) -> None:
    assert sections["crossover"]["first_ahead"] == 2025


def test_sector_changes_add_up_to_the_total(sections: dict[str, Any]) -> None:
    s = sections["ghgfall"]
    assert sum(r["change_mt"] for r in s["sectors"]) == pytest.approx(s["total_change_mt"])
    assert {r["name"] for r in s["sectors"]}.isdisjoint({"Energia", "energy", "total"})
    assert s["industry_share_pct"] == pytest.approx(100)


def test_indices_use_the_mean_of_the_base_years(sections: dict[str, Any]) -> None:
    rows = sections["energygdp"]["years"][:3]
    for key in ("gdp", "gae", "final"):
        assert np.mean([r[key] for r in rows]) == pytest.approx(100, abs=0.01)


def test_heat_slope_ignores_the_breaks_in_the_statistics(sections: dict[str, Any]) -> None:
    s = sections["heatweather"]
    assert s["left_out"] == [2003, 2018]
    assert s["fit"]["slope"] == pytest.approx(-0.25, abs=1e-3)


def test_river_and_low_flow_leave_out_the_unsuitable_stations(sections: dict[str, Any]) -> None:
    assert sections["riverheat"]["stations"] == 3
    assert sections["riverheat"]["fit"]["slope"] == pytest.approx(0.9, abs=1e-3)
    assert sections["lowflow"]["stations"] == 6
    assert sections["lowflow"]["spearman"]["rho"] == pytest.approx(-1)


def test_crown_interval_treats_plots_as_the_sample(sections: dict[str, Any]) -> None:
    s = sections["pinecrown"]
    assert s["low"]["pct"] == pytest.approx(20)
    assert s["change_pp"] == pytest.approx(30)
    assert s["change_err_pp"] == pytest.approx(196 * math.sqrt((0.16 + 0.25) / 80), rel=1e-3)


def test_county_change_is_judged_against_its_error(sections: dict[str, Any]) -> None:
    s = sections["countystock"]
    assert [r["name"] for r in s["counties"]] == ["A", "B"]
    assert (s["clear_fall"], s["clear_rise"]) == (1, 0)


def test_the_running_year_is_not_used(sections: dict[str, Any]) -> None:
    assert sections["airlevels"]["pollutants"][0]["year"] == 2025
    assert sections["nitratesites"]["years"][-1]["year"] == 2025
    assert sections["nitrogenrunoff"]["points"][-1]["year"] == 2025


def test_bird_drivers_are_the_change_when_a_species_is_left_out(sections: dict[str, Any]) -> None:
    s = sections["birddrivers"]
    assert s["species"] == 15 and s["index"] == pytest.approx(100)
    assert (s["rising"], s["falling"]) == (7, 7)
    assert s["drivers"][-1]["points"] == pytest.approx(100 - 100 * math.exp(-0.7 / 14), rel=1e-3)
    assert s["without_top5"] < 100 < s["without_bottom5"]


def test_goal_pace_is_the_gap_over_the_years_left(sections: dict[str, Any]) -> None:
    s = sections["renewgoal"]  # 40% in 2025, one point a year
    assert (s["last_pct"], s["gap_pp"], s["needed_pp_per_year"]) == (40, 25, 5)
    assert s["pace_pp_per_year"] == 1


def test_waste_change_compares_means_of_three_years(sections: dict[str, Any]) -> None:
    s = sections["wastechange"]
    assert (s["from"], s["to"]) == ([2000, 2002], [2023, 2025])
    assert [(r["name"], r["change_mt"]) for r in s["chapters"]] == [
        ("Ehitus", pytest.approx(2.3)),
        ("Kaevandamine", pytest.approx(-4.6)),
    ]
    assert s["total_change_mt"] == pytest.approx(-2.3)


def test_water_goal_and_transport_share(sections: dict[str, Any]) -> None:
    w = sections["watergoal"]
    assert w["not_good_pct"] == 60 and (w["again_before_pct"], w["again_after_pct"]) == (50, 20)
    assert [g["name"] for g in w["groups"]] == ["Järved", "Rannikumeri"]
    last = sections["transportghg"]["years"][-1]
    assert last["transport_share_pct"] == pytest.approx(100 * 2.5 / 9, rel=1e-3)


def test_wilson_interval_matches_a_published_example() -> None:
    # Newcombe (1998), 81 of 263: 0.2553 to 0.3662
    lo, hi = d.wilson(81 / 263, 263)
    assert (round(lo, 4), round(hi, 4)) == (0.2553, 0.3662)
    assert d.wilson(0.0, 20)[0] == 0


def test_spearman_shares_the_rank_of_ties() -> None:
    assert d.ranks(np.array([3.0, 1.0, 3.0])).tolist() == [2.5, 1.0, 2.5]
    x = np.arange(10.0)
    assert d.spearman(x, x**3)["rho"] == pytest.approx(1)


@pytest.mark.parametrize("name", sorted({n for s in d.SECTIONS.values() for n in s.needs}))
def test_a_lost_input_removes_only_its_sections(name: str) -> None:
    res = results()
    del res[name]
    gone = set(d.missing(d.derive(res)))
    assert gone == {k for k, s in d.SECTIONS.items() if name in s.needs}


def test_an_analysis_run_without_a_part_is_noticed() -> None:
    res = copy.deepcopy(results())
    for key in ("crown", "air", "water_quality", "birds"):
        del res["monitoring"][key]
    del res["energy"]["ghg"], res["energy"]["heat"], res["energy"]["shares"]
    expected = {"pinecrown", "airlevels", "nitratesites", "nitrogenrunoff", "birddrivers"}
    assert set(d.missing(d.derive(res))) == expected | {
        "ghgfall",
        "heatweather",
        "renewgoal",
        "transportghg",
    }


def test_output_is_plain_json() -> None:
    text = json.dumps(d.derive(results()), allow_nan=False)
    assert json.loads(text)["sections"].keys() == d.SECTIONS.keys()
