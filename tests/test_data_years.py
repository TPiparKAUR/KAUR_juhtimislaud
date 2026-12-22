"""The last data year is written in one place only."""

from __future__ import annotations

import json
import re
from pathlib import Path

import pytest

import data_years as dy


def test_lists_for_the_workflows(capsys: pytest.CaptureFixture[str]) -> None:
    dy.main(["2023", "--earlier"])
    assert json.loads(capsys.readouterr().out) == [*range(dy.LAST_YEAR, 2022, -1), 0]
    assert dy.years(dy.LAST_YEAR) == [dy.LAST_YEAR]


def test_no_other_place_sets_the_last_year() -> None:
    fixed = re.compile(r"--last \d{4}|\"--last\".*20\d\d|\blast\b.*= 20\d\d|year: \[\d")
    for p in [*Path().glob("*.py"), *Path(".github/workflows").glob("*.yml")]:
        assert not fixed.search(p.read_text(encoding="utf-8")), p.name
