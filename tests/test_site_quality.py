"""Quality gates for the built site: accessibility, layout stability, keyboard access.

Each gate is a published, measurable criterion rather than a taste:

* axe-core with the WCAG 2.0/2.1/2.2 A+AA rule sets must report no violation (WCAG 2.2 is the
  W3C Recommendation of October 2023; EN 301 549 and Directive (EU) 2016/2102 point at it for
  public-sector sites). Automated rules find only part of the problems, so this is a floor.
* Cumulative Layout Shift <= 0.1, the "good" limit of Google's Core Web Vitals. Measured in a lab
  run on a local server, where CLS is structural (content that moves after first paint) and so
  transfers; LCP/INP are not asserted because they do not.
* One Tab stop per chart (WAI-ARIA Authoring Practices, roving tabindex). Before the fix a page
  had up to 1902 stops.

All pages are loaded once per viewport and measured together, then asserted one criterion at a
time so a failure names the page and the rule.
"""

from __future__ import annotations

import json
from collections.abc import Callable
from dataclasses import dataclass
from itertools import combinations
from typing import Any, Literal

import pytest
from axe_playwright_python.sync_playwright import Axe
from playwright.sync_api import Browser

from tests import test_site_charts as charts
from tests.color_vision import ciede2000, separation

site = charts.site
browser = charts.browser

PAGES = charts.PUNCH_PAGES
VIEWPORTS = {"desktop": {"width": 1280, "height": 900}, "mobile": {"width": 375, "height": 740}}
CLS_LIMIT = 0.1
AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]

CLS_PROBE = """
window.__cls = 0;
new PerformanceObserver((list) => {
  for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
}).observe({ type: 'layout-shift', buffered: true });
"""

TAB_STOPS_PER_CHART = """() => [...document.querySelectorAll('.viz-stage > svg')]
  .map((svg) => svg.querySelectorAll('[tabindex="0"]').length)"""


UNNAMED_MARKS = """() => [...document.querySelectorAll('.viz-stage > svg')]
  .filter((svg) => [...svg.querySelectorAll('[tabindex]')]
    .some((m) => svg.getAttribute('role') !== 'group' || m.getAttribute('role') !== 'img'
      || !(m.getAttribute('aria-label') || '').match(/\\d/)
      || /undefined|NaN|null/.test(m.getAttribute('aria-label'))))
  .map((svg) => svg.getAttribute('aria-label'))"""


@dataclass(frozen=True)
class Measured:
    cls: float
    violations: list[dict[str, Any]]
    tab_stops: list[int]
    unnamed: list[str]
    charts_ready: bool
    hidden: bool


Measure = Callable[[str, str], Measured]


@pytest.fixture(scope="module")
def measure(browser: Browser, site: str) -> Measure:
    cache: dict[tuple[str, str], Measured] = {}

    def run(path: str, viewport: str) -> Measured:
        key = (path, viewport)
        if key not in cache:
            page = browser.new_page(viewport=VIEWPORTS[viewport])  # type: ignore[arg-type]
            page.route("**/public.tableau.com/**", lambda r: r.abort())  # third-party embeds
            page.add_init_script(CLS_PROBE)
            page.goto(f"{site}/{path}", wait_until="networkidle")
            page.wait_for_timeout(1000)
            axe = Axe().run(page, options={"runOnly": {"type": "tag", "values": AXE_TAGS}})
            cache[key] = Measured(
                cls=float(page.evaluate("window.__cls")),
                violations=axe.response["violations"],
                tab_stops=page.evaluate(TAB_STOPS_PER_CHART),
                unnamed=page.evaluate(UNNAMED_MARKS),
                charts_ready=not page.evaluate(
                    "document.documentElement.classList.contains('js-loading')"
                ),
                hidden=not page.locator("main h2[id]").first.is_visible(),
            )
            page.close()
        return cache[key]

    return run


def describe(violations: list[dict[str, Any]]) -> str:
    return json.dumps(
        [
            {
                "rule": v["id"],
                "impact": v["impact"],
                "nodes": len(v["nodes"]),
                "e.g.": v["nodes"][0]["target"] if v["nodes"] else None,
            }
            for v in violations
        ],
        ensure_ascii=False,
    )


@pytest.mark.browser
@pytest.mark.parametrize("viewport", VIEWPORTS)
@pytest.mark.parametrize("path", PAGES)
def test_axe_finds_no_violations(measure: Measure, path: str, viewport: str) -> None:
    violations = measure(path, viewport).violations
    assert violations == [], describe(violations)


@pytest.mark.browser
@pytest.mark.parametrize("viewport", VIEWPORTS)
@pytest.mark.parametrize("path", PAGES)
def test_layout_does_not_shift(measure: Measure, path: str, viewport: str) -> None:
    cls = measure(path, viewport).cls
    assert cls <= CLS_LIMIT, f"CLS {cls:.3f} > {CLS_LIMIT} (Core Web Vitals 'good')"


@pytest.mark.browser
@pytest.mark.parametrize("path", PAGES)
def test_each_chart_is_one_tab_stop(measure: Measure, path: str) -> None:
    stops = measure(path, "desktop").tab_stops
    assert stops, "page has no charts"
    assert max(stops) <= 1, f"{sum(1 for s in stops if s > 1)} charts have several Tab stops"


@pytest.mark.browser
@pytest.mark.parametrize("path", PAGES)
def test_every_data_mark_has_a_name(measure: Measure, path: str) -> None:
    """A screen reader must hear the value of a mark (WCAG 4.1.2), not only "graphic"."""
    assert measure(path, "desktop").unnamed == []


@pytest.mark.browser
@pytest.mark.parametrize("path", PAGES)
def test_body_is_shown_once_charts_are_mounted(measure: Measure, path: str) -> None:
    m = measure(path, "desktop")
    assert m.charts_ready
    assert not m.hidden


@pytest.mark.browser
def test_arrow_keys_move_between_marks_and_keep_a_single_tab_stop(
    browser: Browser, site: str
) -> None:
    page = browser.new_page(viewport=VIEWPORTS["desktop"])  # type: ignore[arg-type]
    page.route("**/public.tableau.com/**", lambda r: r.abort())
    page.goto(f"{site}/ilm-ja-kliima.html", wait_until="networkidle")
    page.focus(".viz-stage > svg [tabindex='0']")
    state = """() => {
        const svg = document.activeElement.closest('svg');
        const marks = [...svg.querySelectorAll('[tabindex]')];
        return { index: marks.indexOf(document.activeElement),
                 tabbable: marks.filter((m) => m.getAttribute('tabindex') === '0').length,
                 total: marks.length };
    }"""
    assert page.evaluate(state)["index"] == 0
    page.keyboard.press("ArrowRight")
    page.keyboard.press("ArrowRight")
    after = page.evaluate(state)
    assert after["index"] == 2
    assert after["tabbable"] == 1  # roving: only the focused mark is tabbable
    tip = page.locator(".viz-tip")
    first_tip = tip.inner_text()
    page.keyboard.press("End")
    assert page.evaluate(state)["index"] == after["total"] - 1
    assert tip.inner_text() != first_tip  # the tooltip follows keyboard focus
    page.keyboard.press("Home")
    assert page.evaluate(state)["index"] == 0
    page.close()


@pytest.mark.browser
def test_slow_data_does_not_shift_the_layout(browser: Browser, site: str) -> None:
    """On a slow connection the data arrives late; the visible part must still not move.

    While loading, the heading and contents list are shown (they sit above every chart and so
    cannot move) and the headings below are held back; once the data is in, CLS stays <= 0.1.
    Latency is emulated through the DevTools protocol, which delays every request without
    blocking the test (a sleeping route handler would stall Playwright's own event loop).
    """
    context = browser.new_context(viewport=VIEWPORTS["desktop"])  # type: ignore[arg-type]
    page = context.new_page()
    page.route("**/public.tableau.com/**", lambda r: r.abort())
    page.add_init_script(CLS_PROBE)
    cdp = context.new_cdp_session(page)
    cdp.send(
        "Network.emulateNetworkConditions",
        {"offline": False, "latency": 600, "downloadThroughput": -1, "uploadThroughput": -1},
    )
    page.goto(f"{site}/vesi.html", wait_until="domcontentloaded")
    # DOMContentLoaded has fired but the data requests are still 600 ms away.
    assert page.locator("main h1").is_visible()
    assert page.locator("main .toc").is_visible()
    assert not page.locator("main h2[id]").first.is_visible()  # held back until charts mount
    page.wait_for_function(
        "!document.documentElement.classList.contains('js-loading')", timeout=9000
    )
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(500)
    assert page.locator("main h2[id]").first.is_visible()
    cls = float(page.evaluate("window.__cls"))
    assert cls <= CLS_LIMIT, f"CLS {cls:.3f} with delayed data"
    context.close()


@pytest.mark.browser
def test_page_is_readable_without_javascript(browser: Browser, site: str) -> None:
    """Without JS the loading class is never set, so nothing may be hidden."""
    ctx = browser.new_context(java_script_enabled=False)
    page = ctx.new_page()
    page.goto(f"{site}/vesi.html")
    assert page.locator("main h2[id]").first.is_visible()
    ctx.close()


@pytest.mark.browser
def test_body_is_revealed_even_if_the_ready_script_fails(browser: Browser, site: str) -> None:
    """The head script's timer is the failsafe: a broken asset must not leave a blank page."""
    page = browser.new_page(viewport=VIEWPORTS["desktop"])  # type: ignore[arg-type]
    page.route("**/public.tableau.com/**", lambda r: r.abort())
    page.route("**/assets/page-ready.js", lambda r: r.abort())
    page.goto(f"{site}/vesi.html", wait_until="domcontentloaded")
    page.wait_for_function(
        "!document.documentElement.classList.contains('js-loading')", timeout=9000
    )
    assert page.locator("main h2[id]").first.is_visible()
    page.close()


# Two legend colours of a chart must stay apart for readers with red-green colour blindness too.
# 10 is commonly read as "distinct at a glance"; 14 leaves room for thin lines and small markers.
MIN_SEPARATION = 14
LEGENDS = """() => [...document.querySelectorAll('.viz')].map((v) => [
  v.querySelector('.viz-title')?.textContent,
  [...v.querySelectorAll(':scope > .viz-legend .sw:is(.sw-box,.sw-dot,.sw-sq,.sw-dia,.sw-tri)')]
    .map((s) => getComputedStyle(s).backgroundColor.match(/[\\d.]+/g).slice(0, 3).map(Number)),
]).filter((x) => x[1].length > 1)"""


def test_colour_difference_matches_the_reference_implementation() -> None:
    """Pairs 1 and 17 of the CIEDE2000 test data of Sharma, Wu & Dalal (2005)."""
    first = ciede2000((50.0, 2.6772, -79.7751), (50.0, 0.0, -82.7485))
    assert first == pytest.approx(2.0425, abs=1e-4)
    large = ciede2000((50.0, 2.5, 0.0), (73.0, 25.0, -18.0))
    assert large == pytest.approx(27.1492, abs=1e-4)


@pytest.mark.browser
@pytest.mark.parametrize("scheme", ["light", "dark"])
def test_chart_colours_are_told_apart_without_red_green_vision(
    browser: Browser, site: str, scheme: Literal["light", "dark"]
) -> None:
    context = browser.new_context(color_scheme=scheme)
    too_close, charts_seen = [], 0
    for path in PAGES:
        page = context.new_page()
        page.route("**/public.tableau.com/**", lambda r: r.abort())
        page.goto(f"{site}/{path}", wait_until="networkidle")
        for title, colours in page.evaluate(LEGENDS):
            charts_seen += 1
            worst = min(separation(tuple(a), tuple(b)) for a, b in combinations(colours, 2))
            if worst < MIN_SEPARATION:
                too_close.append(f"{path}: {title} ({worst:.1f})")
        page.close()
    context.close()
    assert charts_seen > 20
    assert too_close == []


@pytest.mark.browser
def test_print_is_light_and_keeps_charts_whole(browser: Browser, site: str) -> None:
    context = browser.new_context(color_scheme="dark")
    page = context.new_page()
    page.route("**/public.tableau.com/**", lambda r: r.abort())
    page.goto(f"{site}/mets.html", wait_until="networkidle")
    get = "([q, p]) => getComputedStyle(document.querySelector(q))[p]"
    assert page.evaluate(get, ["body", "backgroundColor"]) != "rgb(255, 255, 255)"
    page.emulate_media(media="print")
    assert page.evaluate(get, ["body", "backgroundColor"]) == "rgb(255, 255, 255)"
    assert page.evaluate(get, [".viz .viz-punch", "color"]) == "rgb(11, 11, 11)"
    assert page.evaluate(get, [".viz", "breakInside"]) == "avoid"
    assert page.evaluate(get, [".viz-legend .sw", "printColorAdjust"]) == "exact"
    assert page.evaluate(get, ["header.site nav", "display"]) == "none"
    context.close()


@pytest.mark.browser
def test_keyboard_hint_appears_when_a_mark_has_focus(browser: Browser, site: str) -> None:
    page = browser.new_page(viewport=VIEWPORTS["desktop"])  # type: ignore[arg-type]
    page.route("**/public.tableau.com/**", lambda r: r.abort())
    page.goto(f"{site}/mets.html", wait_until="networkidle")
    height = "document.querySelector('.kbd').getBoundingClientRect().height"
    assert page.evaluate(height) <= 1
    page.focus(".viz-stage > svg [tabindex='0']")
    page.keyboard.press("ArrowRight")
    assert page.evaluate(height) > 10
    page.close()
