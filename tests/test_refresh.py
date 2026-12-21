"""Tests for the refresh on command.  GitHub is always a stand-in here."""

from __future__ import annotations

import json
from collections.abc import Mapping
from pathlib import Path
from typing import Any

import pytest

import refresh as r
import site_inputs as si

FLOWS = si.load_flows()


def complete(flow: si.Flow) -> dict[str, Any]:
    data: dict[str, Any] = {"meta": {"generated_utc": "2026-12-01T00:00:00"}}
    for dotted in flow.blocks:
        node = data
        *parents, leaf = dotted.split(".")
        for key in parents:
            node = node.setdefault(key, {})
        node.setdefault(leaf, {"x": 1})
    return data


class Fake:
    """Remembers what was started; an analysis replaces the result on its branch."""

    def __init__(self, broken: str = "", fails: str = "") -> None:
        self.broken, self.fails = broken, fails
        self.started: list[tuple[str, dict[str, str]]] = []
        self.heads = {f.branch: f"old-{f.name}" for f in FLOWS}
        self.restored: list[tuple[str, str, str]] = []
        self.polls: dict[int, int] = {}

    def dispatch(self, workflow: str, inputs: Mapping[str, str]) -> int:
        self.started.append((workflow, dict(inputs)))
        return 100 + len(self.started)

    def conclusion(self, run_id: int) -> str | None:
        self.polls[run_id] = self.polls.get(run_id, 0) + 1
        if self.polls[run_id] < 3:
            return None
        workflow = self.started[run_id - 101][0]
        if workflow == self.fails:
            return "failure"
        for f in FLOWS:
            if f.analysis.workflow == workflow:
                self.heads[f.branch] = f"new-{f.name}"
        return "success"

    def head(self, branch: str) -> str | None:
        return self.heads[branch]

    def result(self, sha: str, file: str) -> bytes | None:
        age, name = sha.split("-")
        data = complete(next(f for f in FLOWS if f.name == name))
        if age == "new" and name == self.broken:
            data.popitem()
        return json.dumps(data).encode()

    def restore(self, branch: str, new: str, old: str) -> None:
        self.restored.append((branch, new, old))


def go(tmp_path: Path, fake: Fake, *names: str) -> dict[str, dict[str, Any]]:
    rows = r.run(r.choose(names, FLOWS), r.Refresh(fake, tmp_path, sleep=lambda _: None))
    return {row["analysis"]: row for row in rows}


def test_everything_runs_in_order_with_the_run_numbers_filled_in(tmp_path: Path) -> None:
    fake = Fake()
    rows = go(tmp_path, fake, "all")
    assert [x["status"] for x in rows.values()] == ["refreshed"] * len(FLOWS)
    assert not any("@" in v for _, inputs in fake.started for v in inputs.values())
    names = [w for w, _ in fake.started]
    assert names.index("climate.yml") < names.index("hydro_data.yml")
    assert names.count("water_explore.yml") == 1  # two analyses share this step
    run_of = {w: str(101 + i) for i, w in enumerate(names)}
    assert dict(fake.started)["waste_analyse.yml"] == {"run_id": run_of["waste_data.yml"]}
    log = json.loads((tmp_path / "log.json").read_text(encoding="utf-8"))
    assert log["analyses"][0]["previous"] == "old-climate"
    assert (tmp_path / "before" / "energy.json").exists()


def test_an_incomplete_result_is_replaced_with_the_previous_one(tmp_path: Path) -> None:
    fake = Fake(broken="energy")
    rows = go(tmp_path, fake, "energy", "circular")
    assert rows["energy"]["status"] == "restored" and "missing" in rows["energy"]["problems"][0]
    assert fake.restored == [("energy-analysis", "new-energy", "old-energy")]
    assert rows["circular"]["status"] == "refreshed"


def test_a_failed_step_skips_only_the_analyses_that_need_it(tmp_path: Path) -> None:
    fake = Fake(fails="water_explore.yml")
    rows = go(tmp_path, fake, "water", "nature", "wateruse")
    assert {k: v["status"] for k, v in rows.items()} == {
        "water": "failed",
        "nature": "refreshed",
        "wateruse": "failed",
    }
    names = [w for w, _ in fake.started]
    assert names.count("water_explore.yml") == 1
    assert "water_analyse.yml" not in names and "wateruse_analyse.yml" not in names
    assert fake.restored == []


def test_without_run_nothing_is_started(monkeypatch: pytest.MonkeyPatch) -> None:
    def forbidden(*args: object, **kwargs: object) -> str:
        raise AssertionError("no command may be run")

    monkeypatch.setattr("subprocess.run", forbidden)
    r.main(["all"])


def test_a_short_network_failure_does_not_stop_the_refresh(tmp_path: Path) -> None:
    class Shaky(Fake):
        lost = 0

        def conclusion(self, run_id: int) -> str | None:
            self.lost += 1
            if self.lost % 4:
                raise r.RefreshError("HTTP 502")
            return super().conclusion(run_id)

    class Gone(Fake):
        def conclusion(self, run_id: int) -> str | None:
            raise r.RefreshError("HTTP 502")

    assert go(tmp_path, Shaky(), "water")["water"]["status"] == "refreshed"
    assert go(tmp_path, Gone(), "water")["water"]["problems"] == ["HTTP 502"]


def test_unknown_name_is_refused() -> None:
    with pytest.raises(SystemExit):
        r.main(["energia", "--run"])


def test_dispatch_needs_the_run_number(monkeypatch: pytest.MonkeyPatch) -> None:
    sent: list[str | None] = []

    def reply(*args: str, stdin: str | None = None) -> str:
        sent.append(stdin)
        return '{"workflow_run_id": 7}' if len(sent) == 1 else ""

    monkeypatch.setattr(r, "command", reply)
    assert r.GitHubCli().dispatch("x.yml", {"a": "1"}) == 7
    assert json.loads(sent[0] or "") == {
        "ref": "main",
        "inputs": {"a": "1"},
        "return_run_details": True,
    }
    with pytest.raises(r.RefreshError, match="run number"):
        r.GitHubCli().dispatch("x.yml", {})


def test_last_data_year_is_checked() -> None:
    assert r.old_years(2026) == []
    assert len(r.old_years(2027)) == len(r.YEAR_SOURCES)


def test_the_workflow_starts_only_by_hand() -> None:
    text = Path(".github/workflows/refresh.yml").read_text(encoding="utf-8")
    assert "workflow_dispatch:" in text and "cron" not in text and "default: false" in text
