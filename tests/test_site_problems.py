"""Tests for the problem box of the topic pages."""

from __future__ import annotations

from typing import Any

import pytest

import derived_analysis as da
import site_pages as sp
import site_problems as p
from tests import test_derived_analysis as tde


@pytest.fixture(scope="module")
def results() -> dict[str, dict[str, Any]]:
    res = tde.results()
    return res | {"derived": da.derive(res)}


def test_every_topic_has_a_problem_that_points_to_its_own_section() -> None:
    assert set(p.PROBLEMS) == set(sp.ANALYSES)
    for slug, problem in p.PROBLEMS.items():
        parts = {f"{kind}-{key}" for kind, ps in sp.ANALYSES[slug] for key, head in ps if head}
        assert problem.anchor in parts, slug


@pytest.mark.parametrize("slug", list(p.PROBLEMS))
def test_no_box_without_data(slug: str) -> None:
    assert p.problem_html(slug, {}) == ""


def test_sizes_state_the_distance_to_the_target(results: dict[str, dict[str, Any]]) -> None:
    energy = p.size("energeetika", results)
    assert "2025. aastal 40%" in energy and "puudu 25 protsendipunkti ja aega on 5 aastat" in energy
    assert "60%" in p.size("vesi", results) and "enne oli 50%" in p.size("vesi", results)
    assert "WHO rangemat soovitust" in p.size("valisohk", results)


def test_a_target_that_is_met_is_not_called_a_gap(results: dict[str, dict[str, Any]]) -> None:
    done = {"last_year": 2029, "last_pct": 70.0, "gap_pp": -5.0, "goal_year": 2030}
    res = results | {"derived": {"sections": {"renewgoal": done}}}
    assert "puudu" not in p.size("energeetika", res)


def test_a_growing_stock_is_not_called_a_fall() -> None:
    stock = [{"year": 2014, "value": 4e5}, {"year": 2024, "value": 5e5}]
    assert "väiksem" not in p.size("mets", {"forest": {"national": {"stock": stock}}})
