# KAUR juhtimislaud

Public web page "Keskkonnaülevaade": analyses of Estonian environmental data with annotated charts,
and the inventory of the KAUR Tableau dashboards they complement. The site is rebuilt on every push
to `main`; the data are refreshed by hand (see "Refreshing the data").

Start with [CLAUDE.md](CLAUDE.md) (commands, rules) and [docs/head-tavad.md](docs/head-tavad.md)
(good practices, log of development rounds). [HANDOFF.md](HANDOFF.md) is the original brief.

## Setup

```bash
uv sync --all-extras
uv run playwright install chromium   # skip if a Chromium is already available
uv run ruff check . && uv run ruff format --check . && uv run mypy . && uv run pytest
```

## Crawl and merge

```bash
uv run python crawl_kaur_viz.py --out out --delay 1.0
uv run python merge_inventory.py --out data/kaur_viz_inventar.csv
```

`tableau.envir.ee` is only inventoried if `TABLEAU_PAT_NAME` / `TABLEAU_PAT_SECRET`
(and optionally `TABLEAU_SITE`) are set in the environment. Never put credentials in code.

## Status of the live crawl

The crawler is tested against fixtures and runs in GitHub Actions (`crawl.yml`), not in the cloud
sandbox. So far it has given no usable inventory: the run of 2026-10-02 was a five-page trial and
the scheduled run of 2026-11-01 failed on the sitemap request (requests are retried since
2026-12-22; not yet run in full). The site uses the inventory in
`data/kaur_viz_inventar.csv`, which was compiled separately.

## Site (variant A: Keskkonnaülevaade) and GitHub Actions

```bash
git fetch origin                                      # published results are on branches
uv run python build_site.py --published --out _site   # hub + one page per topic
python -m http.server -d _site                        # charts load data over HTTP
```

`--published` stops with an error if the result of an analysis, or a section the pages need, is
missing. Without it the build shows only the analyses given as options (`--climate FILE`, ...).

**Adding an analysis:** describe the data in `data/andmevood.toml` and `site_hub.DATA`, write
`site_src/<kind>-page.js` and list its parts in `site_pages.py`. The tests name what is missing. A
workflow publishes its result with `publish_result.py <branch> <file>`.

**Adding a data year:** raise `LAST_YEAR` in `data_years.py` once the year is complete at the source.

**Expert review:** `uv run python review_sheet.py --site _site` writes one CSV per topic with the
main message, note and source of every chart and two empty columns for the answer.

### Refreshing the data

`data/andmevood.toml` lists for each analysis the workflows, their exact inputs and their order.
Raw artifacts expire after 30 days, so a refresh always starts with the data steps.

There is no schedule: `refresh.py` follows that list once, when somebody starts it.

```bash
uv run python refresh.py all               # shows the plan, starts nothing
uv run python refresh.py energy circular --run   # refreshes two analyses
```

The same can be started on GitHub: Actions → *Refresh analyses (on command)* → Run workflow (once
the workflow is on `main`). All analyses take about four hours, energy and circular a few minutes.
Each finished analysis **updates the public site**. An incomplete result is replaced with the
previous one; the log and the previous results are kept in `out/refresh/` (on GitHub in the
artifact `refresh-log`). To undo a refresh, push the `previous` commit from `log.json` to the
result branch again and run *Deploy site*.

Topic metadata (summary, source, provenance level, update frequency, verified references) lives in
`data/teemad.toml`; the build warns about every unfilled field and renders only filled ones. The
topic-to-topic links there are a proposal and need expert confirmation.

### Quality gates (`tests/test_site_quality.py`, run by CI on every push)

Browser tests load every page at 1280 px and 375 px and fail on:

- any **axe-core** violation (WCAG 2.0/2.1/2.2 A and AA plus best practice; via the dev-only
  `axe-playwright-python`, which bundles Deque's axe-core engine). Automated rules find only part
  of the problems, so this is a floor, not a conformance claim; contrast of chart marks
  (WCAG 1.4.11) and screen-reader use still need a human.
- **Cumulative Layout Shift > 0.1**, the Core Web Vitals "good" limit. Chart placeholders are
  filled by scripts after a fetch, so `page-ready.js` keeps the body hidden until they are
  mounted (see the comment at the top of that file). Do not reserve fixed heights instead:
  chart blocks range from 140 to 1300 px and that was measured not to help.
- more than **one Tab stop per chart**. `chart-keys.js` makes the first data mark tabbable and
  moves focus with the arrow keys, Home/End and PageUp/PageDown (roving tabindex).

A new chart module needs nothing special: it only has to put its placeholder in a
`class="chart-slot"` element and give marks `tabindex="0"`.

Workflows in `.github/workflows/`:

- `ci.yml` – Ruff, MyPy, pytest on every push/PR.
- `crawl.yml` – manual (`Run workflow`) and monthly crawl; results go to the `crawl-results`
  branch and a `crawl-out` artifact. Optional repository secrets `TABLEAU_PAT_NAME`,
  `TABLEAU_PAT_SECRET`, `TABLEAU_SITE` enable the `tableau.envir.ee` inventory.
- `pages.yml` – builds and deploys the site. Requires Settings → Pages → Source: *GitHub Actions*.
