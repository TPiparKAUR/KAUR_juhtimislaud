#!/usr/bin/env python3
"""Publish result files as the only commit of a result branch (used by the workflows).

    uv run python publish_result.py energy-analysis out/energy/energy.json

Only the files named are published, under their own names (``--into DIR`` puts them in a folder).
The working tree is not touched.  The commit names the run and the code it came from, and a JSON
result with a ``meta`` object gets the same as ``meta.run``, so that a number on the site can be
traced back to its log.
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import tempfile
from collections.abc import Mapping, Sequence
from datetime import UTC, datetime
from pathlib import Path

PROTECTED = ("main", "master")
BOT = "github-actions[bot]"
BOT_EMAIL = "41898282+github-actions[bot]@users.noreply.github.com"


def provenance(env: Mapping[str, str]) -> dict[str, str]:
    """Run number, address and commit; empty outside GitHub Actions."""
    if "GITHUB_RUN_ID" not in env:
        return {}
    run = env["GITHUB_RUN_ID"]
    url = f"{env['GITHUB_SERVER_URL']}/{env['GITHUB_REPOSITORY']}/actions/runs/{run}"
    return {"id": run, "url": url, "commit": env["GITHUB_SHA"]}


def content(path: Path, run: Mapping[str, str]) -> bytes:
    """The file as it is published; anything but a JSON result with ``meta`` stays as it is."""
    raw = path.read_bytes()
    if path.suffix != ".json" or not run:
        return raw
    data = json.loads(raw)
    if not isinstance(data, dict) or not isinstance(data.get("meta"), dict):
        return raw
    data["meta"]["run"] = dict(run)
    return json.dumps(data, ensure_ascii=False).encode()


def publish(branch: str, files: Sequence[Path], into: str, env: Mapping[str, str]) -> str:
    """Replace the branch with one commit that holds the files; returns the commit."""
    if branch in PROTECTED:
        raise SystemExit(f"{branch} is not a result branch")
    if missing := [str(f) for f in files if not f.is_file()]:
        raise SystemExit(f"nothing published to {branch}, missing: {', '.join(missing)}")
    run = provenance(env)
    with tempfile.TemporaryDirectory() as tmp:
        git_env = {
            **env,
            "GIT_INDEX_FILE": str(Path(tmp) / "index"),
            "GIT_AUTHOR_NAME": BOT,
            "GIT_AUTHOR_EMAIL": BOT_EMAIL,
            "GIT_COMMITTER_NAME": BOT,
            "GIT_COMMITTER_EMAIL": BOT_EMAIL,
        }

        def git(*args: str, stdin: bytes | None = None) -> str:
            done = subprocess.run(
                ["git", *args], input=stdin, env=git_env, stdout=subprocess.PIPE, check=True
            )
            return done.stdout.decode().strip()

        for f in files:
            blob = git("hash-object", "-w", "--stdin", stdin=content(f, run))
            name = f"{into}/{f.name}" if into else f.name
            git("update-index", "--add", "--cacheinfo", f"100644,{blob},{name}")
        text = f"{branch} {datetime.now(UTC):%Y-%m-%dT%H:%MZ}"
        if run:
            text += f"\n\nRun: {run['url']}\nCode: {run['commit']}"
        commit = git("commit-tree", git("write-tree"), "-m", text)
        git("push", "--force", "origin", f"{commit}:refs/heads/{branch}")
    return commit


def main(argv: Sequence[str] | None = None) -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawTextHelpFormatter)
    ap.add_argument("branch")
    ap.add_argument("files", nargs="+", type=Path)
    ap.add_argument("--into", default="", help="folder on the branch")
    args = ap.parse_args(argv)
    publish(args.branch, args.files, args.into, os.environ)


if __name__ == "__main__":
    main()
