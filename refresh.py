#!/usr/bin/env python3
"""Refresh the published analyses once, on command.  Nothing here runs on a schedule.

    uv run python refresh.py all                  # the plan only: nothing is started
    uv run python refresh.py energy circular      # the plan of two analyses
    uv run python refresh.py energy --run         # starts the workflows

The recipe is ``data/andmevood.toml``.  Steps run one at a time, because GitHub keeps a single
waiting run per concurrency group and cancels the one that waited before (the KAUR API jobs share
a group).  A step that two analyses need runs once.  After every analysis the new result is
checked; an incomplete one is replaced with the previous result, so it cannot block the site.

``--run`` changes the public site: every finished analysis starts a deployment (``pages.yml``).
Needs an authenticated ``gh`` and push access to the result branches.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import logging
import re
import subprocess
import time
from collections.abc import Callable, Iterable, Mapping, Sequence
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Protocol

import site_inputs as si

LOG = logging.getLogger("refresh")
REPO = "TPiparKAUR/KAUR_juhtimislaud"
REF = "main"
POLL_S = 30
STEP_TIMEOUT_S = 3 * 3600  # the longest successful run so far took 101 minutes (waste_data.yml)
MAX_LOST = 10  # status queries that may fail in a row (5 minutes) before the step is given up
# Last data year written in the code; it has to be raised by hand once a new year is published.
YEAR_SOURCES = {
    ".github/workflows/monitoring_data.yml": r"--last (\d{4})",
    ".github/workflows/waste_data.yml": r"--last (\d{4})",
    "run_climate.py": r"PERIODS = .*, (\d{4})\)\]",
}


class RefreshError(RuntimeError):
    """A step failed; the analyses that need it are skipped."""


class GitHub(Protocol):
    def dispatch(self, workflow: str, inputs: Mapping[str, str]) -> int: ...
    def conclusion(self, run_id: int) -> str | None: ...
    def head(self, branch: str) -> str | None: ...
    def result(self, sha: str, file: str) -> bytes | None: ...
    def restore(self, branch: str, new: str, old: str) -> None: ...


def command(*args: str, stdin: str | None = None) -> str:
    done = subprocess.run(args, input=stdin, capture_output=True, text=True, check=False)
    if done.returncode:
        raise RefreshError(f"{' '.join(args[:3])}: {done.stderr.strip()[:300]}")
    return done.stdout


class GitHubCli:
    """The real thing: ``gh api`` for the workflows and ``git`` for the result branches."""

    def dispatch(self, workflow: str, inputs: Mapping[str, str]) -> int:
        body = {"ref": REF, "inputs": dict(inputs), "return_run_details": True}
        path = f"repos/{REPO}/actions/workflows/{workflow}/dispatches"
        reply = command("gh", "api", "-X", "POST", path, "--input", "-", stdin=json.dumps(body))
        run_id = json.loads(reply or "{}").get("workflow_run_id")
        if not isinstance(run_id, int):
            # Never guess: another person's run could be taken for ours.
            raise RefreshError(f"{workflow}: started, but GitHub did not return the run number")
        return run_id

    def conclusion(self, run_id: int) -> str | None:
        run = json.loads(command("gh", "api", f"repos/{REPO}/actions/runs/{run_id}"))
        return str(run["conclusion"]) if run["status"] == "completed" else None

    def head(self, branch: str) -> str | None:
        line = command("git", "ls-remote", "origin", f"refs/heads/{branch}")
        if not line:
            return None
        command("git", "fetch", "--quiet", "origin", f"+{branch}:refs/remotes/origin/{branch}")
        return line.split()[0]

    def result(self, sha: str, file: str) -> bytes | None:
        done = subprocess.run(["git", "show", f"{sha}:{file}"], capture_output=True, check=False)
        return done.stdout if done.returncode == 0 else None

    def restore(self, branch: str, new: str, old: str) -> None:
        # The lease keeps a result that somebody else has published in the meantime.
        lease = f"--force-with-lease=refs/heads/{branch}:{new}"
        command("git", "push", "--quiet", lease, "origin", f"{old}:refs/heads/{branch}")


def choose(names: Iterable[str], flows: Sequence[si.Flow]) -> list[si.Flow]:
    """Flows in the order of the recipe, whatever the order of ``names``."""
    wanted = set(names)
    known = {f.name for f in flows}
    if unknown := wanted - known - {"all"}:
        raise ValueError(f"unknown analysis {sorted(unknown)}; choose from {sorted(known)} or all")
    return [f for f in flows if "all" in wanted or f.name in wanted]


def fill(inputs: Mapping[str, str], runs: Mapping[str, int]) -> dict[str, str]:
    """Inputs with every ``@id`` replaced by the run number of that step."""
    return {k: re.sub(r"@(\w+)", lambda m: str(runs[m[1]]), v) for k, v in inputs.items()}


def plan(flows: Iterable[si.Flow]) -> list[str]:
    lines: list[str] = []
    seen: set[str] = set()
    for flow in flows:
        lines.append(f"{flow.name} -> branch {flow.branch}")
        for step in (*flow.fetches, flow.analysis):
            text = f"{step.workflow} {step.inputs or ''}".rstrip()
            again = step.id in seen
            lines.append(f"  {step.id or 'analysis'}: {'already done above' if again else text}")
            if step.id:
                seen.add(step.id)
    return lines


def old_years(year: int, root: Path = Path()) -> list[str]:
    """Places where the last data year is older than the last full calendar year."""
    out = []
    for name, pattern in YEAR_SOURCES.items():
        found = re.search(pattern, (root / name).read_text(encoding="utf-8"))
        if found is None:
            raise ValueError(f"{name}: last data year not found")
        if int(found[1]) < year - 1:
            out.append(f"{name}: last data year is {found[1]}")
    return out


@dataclass
class Refresh:
    github: GitHub
    backup: Path
    sleep: Callable[[float], None] = time.sleep
    runs: dict[str, int] = field(default_factory=dict)
    failed: dict[str, str] = field(default_factory=dict)

    def step(self, step: si.Step) -> None:
        if step.id in self.runs:
            return
        if step.id in self.failed:
            raise RefreshError(self.failed[step.id])
        try:
            run_id = self.github.dispatch(step.workflow, fill(step.inputs, self.runs))
            LOG.info("  %s: run %d", step.workflow, run_id)
            self.wait(step.workflow, run_id)
        except RefreshError as err:
            if step.id:
                self.failed[step.id] = str(err)
            raise
        if step.id:
            self.runs[step.id] = run_id

    def wait(self, workflow: str, run_id: int) -> None:
        lost = 0
        for _ in range(STEP_TIMEOUT_S // POLL_S):
            try:
                done, lost = self.github.conclusion(run_id), 0
            except RefreshError:
                done, lost = None, lost + 1
                if lost >= MAX_LOST:
                    raise
            if done == "success":
                return
            if done is not None:
                raise RefreshError(f"{workflow}: run {run_id} ended with {done}")
            self.sleep(POLL_S)
        raise RefreshError(f"{workflow}: run {run_id} still going after {STEP_TIMEOUT_S} s")

    def save(self, sha: str, flow: si.Flow, when: str) -> dict[str, Path | None]:
        content = self.github.result(sha, flow.file)
        if content is None:
            return {flow.name: None}
        path = self.backup / when / flow.file
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)
        return {flow.name: path}

    def flow(self, flow: si.Flow) -> dict[str, Any]:
        """Run one analysis; the returned row goes to the log."""
        old = self.github.head(flow.branch)
        row: dict[str, Any] = {"analysis": flow.name, "branch": flow.branch, "previous": old}
        if old:
            self.save(old, flow, "before")
        try:
            for step in (*flow.fetches, flow.analysis):
                self.step(step)
        except RefreshError as err:
            return row | {"status": "failed", "problems": [str(err)]}
        new = self.github.head(flow.branch)
        row["current"] = new
        if new is None or new == old:
            return row | {"status": "failed", "problems": [f"{flow.branch}: no new result"]}
        if found := si.problems([flow], self.save(new, flow, "after")):
            if old:
                self.github.restore(flow.branch, new, old)
            return row | {"status": "restored" if old else "failed", "problems": found}
        return row | {"status": "refreshed", "problems": []}


def run(flows: Iterable[si.Flow], refresh: Refresh) -> list[dict[str, Any]]:
    """Every flow in turn; one that fails does not stop the others."""
    rows = []
    for flow in flows:
        LOG.info("%s", flow.name)
        try:
            row = refresh.flow(flow)
        except RefreshError as err:
            row = {"analysis": flow.name, "status": "failed", "problems": [str(err)]}
        LOG.info("%s: %s %s", flow.name, row["status"], "; ".join(row["problems"]))
        rows.append(row)
        refresh.backup.mkdir(parents=True, exist_ok=True)
        text = json.dumps({"runs": refresh.runs, "analyses": rows}, indent=1)
        (refresh.backup / "log.json").write_text(text, encoding="utf-8")
    return rows


def main(argv: Sequence[str] | None = None) -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawTextHelpFormatter)
    ap.add_argument("analyses", nargs="+", help="names in data/andmevood.toml, or all")
    ap.add_argument("--run", action="store_true", help="start the workflows (updates the site)")
    ap.add_argument("--out", type=Path, default=Path("out/refresh"), help="log and old results")
    args = ap.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")
    now = dt.datetime.now(dt.UTC)
    try:
        flows = choose(args.analyses, si.load_flows())
    except ValueError as err:
        ap.error(str(err))
    for line in plan(flows):
        LOG.info("%s", line)
    for line in old_years(now.year):
        LOG.warning("%s", line)
    if not args.run:
        LOG.info("Plan only, nothing was started. Add --run to start.")
        return
    backup = args.out / now.strftime("%Y%m%dT%H%M%SZ")
    rows = run(flows, Refresh(GitHubCli(), backup))
    LOG.info("Log and previous results: %s", backup)
    if any(r["status"] != "refreshed" for r in rows):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
