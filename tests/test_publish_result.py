"""Tests for publishing to a result branch, with a real git repository in a temporary folder."""

from __future__ import annotations

import json
import subprocess
from pathlib import Path

import pytest

import publish_result as pr

RUN = {
    "GITHUB_RUN_ID": "7",
    "GITHUB_SERVER_URL": "https://github.com",
    "GITHUB_REPOSITORY": "o/r",
    "GITHUB_SHA": "abc",
    "PATH": "/usr/local/bin:/usr/bin:/bin",
}


def git(*args: str) -> str:
    return subprocess.run(["git", *args], capture_output=True, text=True, check=True).stdout.strip()


@pytest.fixture
def work(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    git("init", "-q", "--bare", str(tmp_path / "origin"))
    folder = tmp_path / "work"
    git("init", "-q", str(folder))
    monkeypatch.chdir(folder)
    git("remote", "add", "origin", str(tmp_path / "origin"))
    (folder / "raw.csv").write_text("raw", encoding="utf-8")
    (folder / "õhk.json").write_text('{"meta": {"n": 1}, "x": "õ"}', encoding="utf-8")
    return folder


def test_the_branch_holds_one_commit_with_only_the_named_files(work: Path) -> None:
    pr.publish("r", [Path("raw.csv")], "", RUN)
    commit = pr.publish("r", [Path("õhk.json")], "", RUN)
    git("fetch", "-q", "origin", "r")
    assert git("rev-parse", "FETCH_HEAD") == commit
    assert git("rev-list", "--count", "FETCH_HEAD") == "1"
    assert git("-c", "core.quotepath=off", "ls-tree", "-r", "--name-only", commit) == "õhk.json"
    data = json.loads(git("show", f"{commit}:õhk.json"))
    url = "https://github.com/o/r/actions/runs/7"
    assert data == {"meta": {"n": 1, "run": {"id": "7", "url": url, "commit": "abc"}}, "x": "õ"}
    assert url in git("log", "-1", "--format=%B", commit)
    assert git("status", "--short", "raw.csv") == "?? raw.csv"  # the working tree is untouched


def test_folder_other_files_and_runs_outside_actions_stay_as_they_are(work: Path) -> None:
    env = {"PATH": RUN["PATH"]}
    commit = pr.publish("r", [Path("raw.csv"), Path("õhk.json")], "explore", env)
    assert git("show", f"{commit}:explore/raw.csv") == "raw"
    assert git("show", f"{commit}:explore/õhk.json") == '{"meta": {"n": 1}, "x": "õ"}'


def test_a_missing_file_or_a_protected_branch_publishes_nothing(work: Path) -> None:
    with pytest.raises(SystemExit, match=r"missing: no\.json"):
        pr.publish("r", [Path("raw.csv"), Path("no.json")], "", RUN)
    with pytest.raises(SystemExit, match="not a result branch"):
        pr.publish("main", [Path("raw.csv")], "", RUN)
    assert git("ls-remote", "origin") == ""
