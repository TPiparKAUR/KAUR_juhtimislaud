"""Tests for the comparison of the elements of the ecological status of lakes."""

from __future__ import annotations

import json
from typing import Any

import polars as pl

import lake_elements as le


def frames() -> tuple[pl.DataFrame, pl.DataFrame]:
    register = pl.DataFrame({"id": [1, 2, 3, 4], "veekogu_tyyp": ["21", "22", "12", "21"]})
    rows: list[dict[str, Any]] = []

    def add(vkm: int, year: str, seis: str | None, **classes: str) -> None:
        row = {"vkm_id": vkm, "aasta": year, "seis": seis, "tyyp": "S", "keht_staatus": "Kehtiv"}
        rows.append(row | dict.fromkeys(le.ELEMENTS) | {"muut_aeg": "2020-01-01"} | classes)

    add(1, "2013", "2", seis_kala="1")
    add(1, "2015", "2", seis_mafy="2")
    add(1, "2019", "3", seis_kala="3")
    add(1, "2021", "3", seis_mafy="3", seis_kala="U")
    add(2, "2015", "3", seis_mafy="3")
    add(2, "2022", "3", seis_mafy="2")
    add(3, "2015", "2", seis_mafy="2")  # a river
    add(3, "2022", "4", seis_mafy="4")
    add(4, "2015", "2", seis_mafy="2")  # no class later
    add(4, "2022", None, seis_mafy="5")
    return register, pl.DataFrame(rows, infer_schema_length=None)


def element(key: str) -> dict[str, Any]:
    return next(e for e in le.build(*frames())["elements"] if e["key"] == key)


def test_only_lakes_with_both_overall_classes_are_compared() -> None:
    out = le.build(*frames())
    assert out["meta"]["lakes"] == 2
    assert out["later_years"] == [{"year": 2021, "lakes": 1}, {"year": 2022, "lakes": 1}]


def test_change_is_counted_per_element() -> None:
    plants = element("seis_mafy")["same_rows"]
    assert (plants["both"], plants["improved"], plants["worsened"]) == (2, 1, 1)
    assert (plants["good_before"], plants["good_after"], plants["after_not_good"]) == (1, 1, 1)


def test_nearest_uses_the_last_known_class_and_ignores_unassessed() -> None:
    fish = element("seis_kala")
    assert fish["same_rows"]["both"] == 0
    assert (fish["nearest"]["both"], fish["nearest"]["worsened"]) == (1, 1)  # 2013 and 2019


def test_result_has_no_names_or_ids() -> None:
    assert "vkm" not in json.dumps(le.build(*frames()))
