"""Tests for the publish gate and for the recipe in ``data/andmevood.toml``."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from typing import Any

import pytest

import build_site as b
import site_hub as hub
import site_inputs as si

WORKFLOWS = Path(".github/workflows")
FLOWS = si.load_flows()


def result(flow: si.Flow) -> dict[str, Any]:
    """Smallest result that has every required section."""
    data: dict[str, Any] = {"meta": {"generated_utc": "2026-10-05T00:00:00"}}
    for dotted in flow.blocks:
        node = data
        *parents, leaf = dotted.split(".")
        for key in parents:
            node = node.setdefault(key, {})
        node.setdefault(leaf, {"x": 1})
    return data


def write_all(tmp_path: Path) -> dict[str, Path | None]:
    return si.fetch(
        FLOWS,
        tmp_path,
        lambda branch, _: json.dumps(result(next(f for f in FLOWS if f.branch == branch))).encode(),
    )


def test_complete_results_have_no_problems(tmp_path: Path) -> None:
    assert si.problems(FLOWS, write_all(tmp_path)) == []


def test_missing_file_section_and_broken_json_are_reported(tmp_path: Path) -> None:
    paths = write_all(tmp_path)
    paths["energy"] = None
    mon = result(next(f for f in FLOWS if f.name == "monitoring")) | {"soil": None}
    (tmp_path / "monitoring.json").write_text(json.dumps(mon), encoding="utf-8")
    (tmp_path / "waste.json").write_text("{", encoding="utf-8")
    text = "\n".join(si.problems(FLOWS, paths))
    assert "energy: no energy.json on branch energy-analysis" in text
    assert "monitoring: section 'soil' is missing or empty" in text
    assert "waste: waste.json is not valid JSON" in text
    assert text.count("\n") == 2


def test_build_stops_before_writing_when_a_branch_is_missing(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(si, "fetch", lambda flows, dest: dict.fromkeys(f.name for f in flows))
    monkeypatch.setattr(sys, "argv", ["build_site.py", "--out", str(tmp_path / "s"), "--published"])
    with pytest.raises(SystemExit, match="11 problem"):
        b.main()
    assert not (tmp_path / "s").exists()


def test_recipe_covers_every_analysis_of_the_site() -> None:
    assert [f.name for f in FLOWS] and {f.name for f in FLOWS} == set(hub.DATA)


@pytest.mark.parametrize("flow", FLOWS, ids=lambda f: f.name)
def test_recipe_matches_the_workflows(flow: si.Flow) -> None:
    ids: set[str] = set()
    for step in (*flow.fetches, flow.analysis):
        text = (WORKFLOWS / step.workflow).read_text(encoding="utf-8")
        for name, value in step.inputs.items():
            assert re.search(rf"^      {name}:$", text, re.M), f"{step.workflow}: no input {name}"
            refs = set(re.findall(r"@(\w+)", value))
            assert refs <= ids, f"{step.workflow}: {refs - ids} is not an earlier step"
        ids.add(step.id)
    analysis = (WORKFLOWS / flow.analysis.workflow).read_text(encoding="utf-8")
    assert flow.branch in analysis
    title = re.search(r"^name: (.+)$", analysis, re.M)
    pages = (WORKFLOWS / "pages.yml").read_text(encoding="utf-8")
    assert title and f'"{title.group(1)}"' in pages  # a new result triggers a deployment
