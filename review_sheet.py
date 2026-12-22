#!/usr/bin/env python3
"""Write one table per topic for the domain experts: what every chart claims, with room to answer.

    uv run python build_site.py --published --out _site
    uv run python review_sheet.py --site _site --out out/ulevaatus

The statements are read from the drawn pages, so the table says exactly what a reader sees.
Semicolon and BOM: the files open in a spreadsheet with Estonian settings.
"""

from __future__ import annotations

import argparse
import csv
import functools
import http.server
import threading
from collections.abc import Iterator, Sequence
from contextlib import contextmanager
from pathlib import Path

from playwright.sync_api import Browser, sync_playwright

SITE = "https://tpiparkaur.github.io/KAUR_juhtimislaud/"
READ = ["Nr", "Jaotis", "Graafik", "Mida näitab", "Põhisõnum", "Märkus", "Allikas", "Link"]
ANSWER = ["Hinnang (õige / täpsustada / vale)", "Kommentaar või parem sõnastus"]

# One row per chart: its section, texts and the anchor of the section.
JS_CHARTS = """
() => {
  const text = (box, cls) => box.querySelector(`:scope > .${cls}`)?.textContent.trim() ?? '';
  // Small multiples share the message of their slot.
  const shared = (e) =>
    e.closest('.chart-slot')?.querySelector('.viz-punch')?.textContent.trim() ?? '';
  let section = null;
  const rows = [];
  for (const e of document.querySelectorAll('main h2, main .viz-title')) {
    if (e.tagName === 'H2') { section = e; continue; }
    const box = e.parentElement;
    rows.push([section?.textContent.trim() ?? '', e.textContent.trim(), text(box, 'viz-sub'),
      text(box, 'viz-punch') || shared(e), text(box, 'viz-note'), text(box, 'viz-src'),
      section?.id ?? '']);
  }
  return rows;
}
"""


@contextmanager
def serve(site: Path) -> Iterator[str]:
    """The built site at a local address (the pages load their data with fetch)."""

    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args: object) -> None:
            pass

    handler = functools.partial(Quiet, directory=str(site))
    with http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler) as srv:
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        yield f"http://127.0.0.1:{srv.server_address[1]}"
        srv.shutdown()


def charts(browser: Browser, base: str, name: str) -> list[list[str]]:
    """Rows of one page: number, section, chart texts and link."""
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
    page.goto(f"{base}/{name}", wait_until="networkidle")
    # Folded charts are drawn when the reader opens them.
    page.evaluate("document.querySelectorAll('details.more').forEach((d) => { d.open = true; })")
    page.wait_for_timeout(300)
    found: list[list[str]] = page.evaluate(JS_CHARTS)
    page.close()
    return [
        [str(i), *texts, f"{SITE}{name}" + (f"#{anchor}" if anchor else "")]
        for i, (*texts, anchor) in enumerate(found, 1)
    ]


def write(path: Path, rows: Sequence[Sequence[str]]) -> None:
    with path.open("w", encoding="utf-8-sig", newline="") as fh:
        out = csv.writer(fh, delimiter=";")
        out.writerow([*READ, *ANSWER])
        out.writerows([*row, "", ""] for row in rows)


def main(argv: Sequence[str] | None = None) -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawTextHelpFormatter)
    ap.add_argument("--site", type=Path, default=Path("_site"))
    ap.add_argument("--out", type=Path, default=Path("out/ulevaatus"))
    ap.add_argument("--chromium", type=Path, help="use this Chromium instead of the bundled one")
    args = ap.parse_args(argv)
    names = sorted(p.name for p in args.site.glob("*.html") if p.name != "index.html")
    if not names:
        ap.error(f"{args.site} has no pages; build the site first")
    args.out.mkdir(parents=True, exist_ok=True)
    with serve(args.site) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium)
        for name in names:
            rows = charts(browser, base, name)
            write(args.out / f"{Path(name).stem}.csv", rows)
            silent = sum(not row[4] for row in rows)
            print(f"{name}: {len(rows)} charts, {silent} without a main message")
        browser.close()


if __name__ == "__main__":
    main()
