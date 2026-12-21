"""Published analysis results: where they are, what they must contain, how they are rebuilt.

``data/andmevood.toml`` lists every analysis of the site.  ``fetch`` copies the published JSON
files from their result branches and ``problems`` says what is missing, so that a lost branch or
an analysis run without one of its inputs stops the deployment instead of silently removing
sections from the public site.
"""

from __future__ import annotations

import json
import subprocess
import tomllib
from collections.abc import Callable, Iterable, Mapping
from dataclasses import dataclass
from pathlib import Path
from typing import Any

FLOWS_PATH = Path("data/andmevood.toml")


@dataclass(frozen=True)
class Step:
    """One workflow run: its file and inputs (``@id`` = run id of an earlier step)."""

    workflow: str
    inputs: dict[str, str]
    id: str = ""


@dataclass(frozen=True)
class Flow:
    name: str
    branch: str
    file: str
    blocks: tuple[str, ...]
    fetches: tuple[Step, ...]
    analysis: Step


def load_flows(path: Path = FLOWS_PATH) -> list[Flow]:
    rows = tomllib.loads(path.read_text(encoding="utf-8"))["voog"]
    return [
        Flow(
            name=r["nimi"],
            branch=r["haru"],
            file=r["fail"],
            blocks=tuple(r["plokid"]),
            fetches=tuple(
                Step(s["toovoog"], dict(s.get("sisendid", {})), s["id"])
                for s in r.get("andmed", [])
            ),
            analysis=Step(r["analuus"]["toovoog"], dict(r["analuus"].get("sisendid", {}))),
        )
        for r in rows
    ]


def git_show(branch: str, file: str) -> bytes | None:
    """Content of a file on a remote branch, or ``None`` if there is no such branch or file."""
    done = subprocess.run(
        ["git", "show", f"origin/{branch}:{file}"], capture_output=True, check=False
    )
    return done.stdout if done.returncode == 0 else None


def fetch(
    flows: Iterable[Flow],
    dest: Path,
    show: Callable[[str, str], bytes | None] = git_show,
) -> dict[str, Path | None]:
    """Copy the published results to ``dest``; the value is ``None`` for a missing one."""
    dest.mkdir(parents=True, exist_ok=True)
    out: dict[str, Path | None] = {}
    for flow in flows:
        content = show(flow.branch, flow.file)
        out[flow.name] = None
        if content is not None:
            target = dest / f"{flow.name}.json"
            target.write_bytes(content)
            out[flow.name] = target
    return out


def block(data: Any, dotted: str) -> Any:
    """Value at a dotted path, ``None`` when any part of the path is missing."""
    for key in dotted.split("."):
        data = data.get(key) if isinstance(data, dict) else None
    return data


def problems(flows: Iterable[Flow], paths: Mapping[str, Path | None]) -> list[str]:
    """What is missing from the results; an empty list means the site can be published."""
    found: list[str] = []
    for flow in flows:
        path = paths.get(flow.name)
        if path is None or not path.exists():
            found.append(f"{flow.name}: no {flow.file} on branch {flow.branch}")
            continue
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except ValueError as err:
            found.append(f"{flow.name}: {path.name} is not valid JSON ({err})")
            continue
        found += [
            f"{flow.name}: section '{name}' is missing or empty"
            for name in ("meta.generated_utc", *flow.blocks)
            if not block(data, name)
        ]
    return found
