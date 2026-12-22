"""Tests for the official renewable shares."""

from __future__ import annotations

import polars as pl
import pytest

import shares_analysis as sa


def frame() -> pl.DataFrame:
    rows: list[tuple[str, str, str, str, float | None]] = []
    for year, k in (("2004", 1.0), ("2024", 2.0)):
        for code, v in (("REN", 18.0), ("REN_ELC", 1.0), ("REN_HEAT_CL", 33.0), ("REN_TRA", 0.5)):
            rows.append(("EE", code, "PC", year, v * k))
        rows.append(("EU27_2020", "REN", "PC", year, 9.0 * k))
        rows.append(("EU27_2020", "REN_ELC", "PC", year, 15.0 * k))
    rows.append(("EE", "REN", "PC", "2025", None))
    return pl.DataFrame(rows, schema=["geo", "nrg_bal", "unit", "time", "value"], orient="row")


def test_shares_are_passed_on_as_published() -> None:
    years = sa.build(frame())["years"]
    assert [r["year"] for r in years] == [2004, 2024]
    assert years[1] == {
        "year": 2024,
        "total": 36.0,
        "electricity": 2.0,
        "heating": 66.0,
        "eu_total": 18.0,
    }


def test_changed_codes_are_an_error_and_not_an_empty_chart() -> None:
    with pytest.raises(ValueError, match="nrg_ind_ren"):
        sa.build(frame().with_columns(nrg_bal=pl.lit("OTHER")))
