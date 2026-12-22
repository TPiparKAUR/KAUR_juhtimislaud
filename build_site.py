#!/usr/bin/env python3
"""Build the static public site (variant A: Keskkonnaülevaade) from the inventory.

Reads ``data/kaur_viz_inventar.csv`` and ``data/teemad.toml`` and writes a hub page plus one page
per topic into ``--out`` (default ``_site``).  Only Tableau Public views are embedded; every
embed has a text link to the original, so the page works without the iframe.

Usage
-----
    uv run python build_site.py --out _site --published   # with the published analyses

``--published`` reads the results listed in ``data/andmevood.toml`` from their branches and stops
when one of them, or a section the pages need, is missing.
"""

from __future__ import annotations

import argparse
import csv
import html
import json
import logging
import shutil
import tempfile
import tomllib
from collections.abc import Sequence
from dataclasses import dataclass, field
from pathlib import Path
from urllib.parse import quote

import derived_analysis
import site_hub as hub
import site_inputs

LOG = logging.getLogger("build_site")
GROUP_PREFIX = "Keskkonnaülevaade: "
ASSET_DIR = Path(__file__).parent / "site_src"
# Analysis sections (chart builders in site_src/climate-page.js) per topic slug.
ANALYSES: dict[str, list[tuple[str, list[tuple[str, str]]]]] = {
    "ilm-ja-kliima": [
        (
            "climate",
            [
                ("findings", "Peamised tulemused"),
                ("annual", ""),
                ("forest", ""),
                ("grid", ""),
                ("stations", ""),
                ("precip", "Sademed"),
                ("precipForest", ""),
                ("extremes", "Äärmusnäitajad"),
                ("coverage", "Andmete kvaliteet ja katvus"),
                ("methods", ""),
            ],
        ),
    ],
    "vesi": [
        (
            "water",
            [
                ("findings", "Veekogumite seisund: peamised tulemused"),
                ("status", "Pinnaveekogumite seisund"),
                ("paired", ""),
                ("sectors", "Survetegurid"),
                ("impacts", ""),
                ("groundwater", "Põhjavesi"),
                ("methods", ""),
            ],
        ),
        (
            "monitoring",
            [
                ("wqfindings", "Veekvaliteet: seireandmed"),
                ("wqnitrate", ""),
                ("wqnutrients", ""),
                ("wqmethods", ""),
            ],
        ),
        (
            "hydro",
            [
                ("findings", "Jõgede vooluhulk: peamised tulemused"),
                ("regime", ""),
                ("specific", ""),
                ("fdc", ""),
                ("runoff", "Aastane äravool"),
                ("link", ""),
                ("extremes", "Suur- ja madalvesi"),
                ("temp", "Veetemperatuur"),
                ("coverage", "Andmete kvaliteet ja katvus"),
                ("methods", ""),
            ],
        ),
        (
            "derived",
            [
                ("intro", "Küsimused ja vastused"),
                ("nitratesites", "Kui paljudes seirekohtades on nitraati üle normi?"),
                ("nitrogenrunoff", "Kas veerikkal aastal on jõgedes rohkem lämmastikku?"),
                ("riverheat", "Kui palju soojendab kuum suvi jõgesid?"),
                ("lowflow", "Kas soojal suvel on jõgedes vähem vett?"),
            ],
        ),
        (
            "wateruse",
            [
                ("wfindings", "Veekasutus ja heitvesi: peamised tulemused"),
                ("wsector", "Veekasutus"),
                ("wsectorRest", ""),
                ("wtype", ""),
                ("wabstraction", "Veevõtt"),
                ("wloads", "Heitvesi ja reostuskoormus"),
                ("wcompliance", ""),
                ("wagglo", "Reoveekogumisalad"),
                ("wreserves", "Põhjaveevarud"),
                ("wgwtype", "Põhjaveebilanss"),
                ("wbalance", ""),
                ("wmethods", ""),
            ],
        ),
    ],
    "valisohk": [
        (
            "monitoring",
            [
                ("afindings", "Välisõhu kvaliteedi seire: jaamade mõõtmised"),
                ("anorm", ""),
                ("apm10", ""),
                ("amethods", ""),
            ],
        ),
        (
            "derived",
            [
                ("intro", "Küsimused ja vastused"),
                ("airlevels", "Kui kaugel on õhk 2030. aasta piirväärtustest?"),
            ],
        ),
        (
            "airenergy",
            [
                ("findings", "Käitiste õhuheited: peamised tulemused"),
                ("co2", ""),
                ("bio", ""),
                ("sectors", "Sektorid ja ained"),
                ("pollutants", ""),
                ("counties", "Maakonnad"),
                ("concentration", "Kontsentratsioon ja andmete tundlikkus"),
                ("sensitivity", ""),
                ("methods", ""),
            ],
        ),
    ],
    "energeetika": [
        (
            "energy",
            [
                ("enfindings", "Energiabilanss ja elektritootmine: peamised tulemused"),
                ("enprod", ""),
                ("endep", ""),
                ("enfinal", ""),
                ("enelec", "Elektritootmine"),
                ("encap", ""),
                ("hchp", "Soojatootmine"),
                ("hfuel", ""),
                ("hyear", ""),
                ("hmonth", ""),
                ("ghgsec", "Kasvuhoonegaaside heide"),
                ("ghgen", ""),
                ("ghgidx", ""),
                ("enmethods", ""),
            ],
        ),
        (
            "derived",
            [
                ("intro", "Küsimused ja vastused"),
                ("replacement", "Millega asendus põlevkivielekter?"),
                ("crossover", "Kas tuul ja päike annavad rohkem elektrit kui põlevkivi?"),
                ("ghgfall", "Kust tuli heite vähenemine?"),
                ("energygdp", "Kas majandus kasvab ilma energiatarbimise kasvuta?"),
                ("heatweather", "Kui palju vähendab soe talv soojatoodangut?"),
            ],
        ),
        (
            "airenergy",
            [
                ("efindings", "Soojus- ja elektritoodang: peamised tulemused"),
                ("fuel", ""),
                ("electricity", ""),
                ("heatclimate", "Talv ja soojatoodang"),
                ("methods", ""),
            ],
        ),
    ],
    "mets": [
        (
            "forest",
            [
                ("findings", "Mets: peamised tulemused"),
                ("area", "Metsavarud"),
                ("stock", ""),
                ("perha", ""),
                ("balance", "Juurdekasv ja raie"),
                ("species", "Metsa struktuur"),
                ("owners", ""),
                ("management", ""),
                ("age", ""),
                ("counties", "Maakonnad"),
                ("deadwood", "Surnud puit"),
                ("methods", ""),
            ],
        ),
        (
            "derived",
            [
                ("intro", "Küsimused ja vastused"),
                ("countystock", "Kas tagavara vähenes kõikjal Eestis?"),
                ("pinecrown", "Kas mändide võrakahjustus kasvab?"),
            ],
        ),
        (
            "monitoring",
            [
                ("mcfindings", "Metsaseire: puude võrade seisund"),
                ("mcrown", ""),
                ("mcrownclass", ""),
                ("mmethods", ""),
            ],
        ),
    ],
    "okosusteemid": [
        (
            "nature",
            [
                ("efindings", "Kaitsealad ja elupaigad: peamised tulemused"),
                ("areas", "Kaitsealad"),
                ("habgroups", "Natura elupaigad"),
                ("habchange", ""),
                ("keyhab", "Vääriselupaigad"),
                ("keyhabYear", ""),
                ("methods", ""),
            ],
        ),
    ],
    "liigid": [
        (
            "nature",
            [
                ("findings", "Liigid: peamised tulemused"),
                ("spgroups", "Kaitsealused liigid"),
                ("alien", "Võõrliigid"),
                ("spstats", "Natura liigid"),
                ("methods", ""),
            ],
        ),
        (
            "monitoring",
            [
                ("pfindings", "Suurkiskjad: jahipiirkondade vaatlused"),
                ("peffort", ""),
                ("pmethods", ""),
            ],
        ),
        (
            "monitoring",
            [
                ("bfindings", "Haudelinnustik: esialgne koondindeks"),
                ("bindex", ""),
                ("bspecies", ""),
            ],
        ),
        (
            "derived",
            [
                ("intro", "Küsimused ja vastused"),
                ("birddrivers", "Mis liigid kujundavad linnuindeksit?"),
            ],
        ),
        (
            "monitoring",
            [
                ("mspecies", "Seire ulatus: liigid ja näitajad"),
                ("mgroups", ""),
            ],
        ),
    ],
    "muld-ja-maahoive": [
        (
            "monitoring",
            [
                ("sfindings", "Mullaseire: peamised tulemused"),
                ("sph", ""),
                ("sorg", ""),
                ("smetals", ""),
                ("smethods", ""),
            ],
        ),
    ],
    "jaatmed": [
        (
            "waste",
            [
                ("findings", "Jäätmed: peamised tulemused"),
                ("generation", "Jäätmeteke"),
                ("generationRest", ""),
                ("hazardous", ""),
                ("top", ""),
                ("smunicipal", "Jäätmevood"),
                ("spackaging", ""),
                ("sbio", ""),
                ("flows", "Käitlus ja liikumine"),
                ("trade", ""),
                ("stocks", "Andmete järjepidevus"),
                ("methods", ""),
            ],
        ),
        (
            "circular",
            [
                ("cfindings", "Ringmajandus ja ressursikasutus: peamised tulemused"),
                ("cdecouple", ""),
                ("cwaste", ""),
                ("crecovery", ""),
                ("ccmu", "Ringleva materjali määr"),
                ("cmat", "Materjalivoog"),
                ("cactivity", "Jäätmeteke tegevusalade kaupa"),
                ("cmethods", ""),
            ],
        ),
        (
            "derived",
            [
                ("intro", "Küsimused ja vastused"),
                ("shalewaste", "Kas põlevkivi määrab jäätmetekke?"),
            ],
        ),
    ],
}
SCRIPTS = {
    "derived": ["charts.js", "lines-chart.js", "insight-charts.js", "derived-page.js"],
    "climate": ["charts.js", "climate-page.js"],
    "hydro": ["charts.js", "hydro-charts.js", "hydro-page.js"],
    "forest": ["charts.js", "forest-charts.js", "forest-page.js"],
    "nature": [
        "charts.js",
        "hydro-charts.js",
        "airenergy-charts.js",
        "nature-charts.js",
        "nature-page.js",
    ],
    "monitoring": [
        "charts.js",
        "hydro-charts.js",
        "airenergy-charts.js",
        "nature-charts.js",
        "lines-chart.js",
        "monitoring-page.js",
    ],
    "circular": [
        "charts.js",
        "hydro-charts.js",
        "airenergy-charts.js",
        "nature-charts.js",
        "lines-chart.js",
        "circular-page.js",
    ],
    "energy": [
        "charts.js",
        "hydro-charts.js",
        "airenergy-charts.js",
        "lines-chart.js",
        "energy-page.js",
    ],
    "wateruse": [
        "charts.js",
        "hydro-charts.js",
        "airenergy-charts.js",
        "nature-charts.js",
        "wateruse-page.js",
    ],
    "water": [
        "charts.js",
        "hydro-charts.js",
        "airenergy-charts.js",
        "water-charts.js",
        "water-page.js",
    ],
    "waste": [
        "charts.js",
        "hydro-charts.js",
        "airenergy-charts.js",
        "nature-charts.js",
        "waste-charts.js",
        "waste-page.js",
    ],
    "airenergy": ["charts.js", "hydro-charts.js", "airenergy-charts.js", "airenergy-page.js"],
}
TABLEAU_PUBLIC = "public.tableau.com"
EMBED_QUERY = ":showVizHome=no&:embed=true&:toolbar=yes"

CSS = """
:root{--bg:#fff;--fg:#1b2a22;--muted:#51605a;--accent:#0b6b3a;--card:#f3f7f4;--line:#cfdad3}
@media screen and (prefers-color-scheme:dark){:root{--bg:#121a16;--fg:#e8f0eb;--muted:#a9b8b0;
--accent:#6fcf97;--card:#1a2520;--line:#2f3f37}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);
font:16px/1.55 system-ui,sans-serif}
a{color:var(--accent)}.wrap{max-width:70rem;margin:0 auto;padding:0 1rem}
header.site{border-bottom:1px solid var(--line);padding:1rem 0}
header.site a.brand{font-weight:700;text-decoration:none;color:var(--fg)}
nav.topics ul{display:flex;flex-wrap:wrap;gap:.5rem;list-style:none;padding:0;margin:.5rem 0 0}
nav.topics a{display:inline-block;padding:.25rem .7rem;border:1px solid var(--line);
border-radius:1rem;text-decoration:none}
nav.topics a[aria-current=page]{background:var(--accent);color:var(--bg)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(19rem,100%),1fr));gap:1rem;
list-style:none;padding:0}
.card{background:var(--card);border:1px solid var(--line);border-radius:.5rem;padding:1rem;
height:100%}
.card h3{margin-top:0}.muted{color:var(--muted)}
figure.viz{margin:2rem 0}figure.viz iframe{width:100%;height:42rem;border:1px solid var(--line);
border-radius:.5rem;background:#fff}
.js-loading main>:not(h1):not(.lead):not(.above):not(.chart-first){visibility:hidden}
.skip{position:absolute;left:-999px}.skip:focus{left:1rem;top:1rem;background:var(--bg);
padding:.5rem}
.toc{background:var(--card);border:1px solid var(--line);border-radius:.5rem;padding:.6rem 1rem;
margin:1rem 0}.toc>b{display:block}.toc ul{list-style:none;margin:0;padding:0}
.toc>ul>li{padding:.2rem 0}.toc ul ul{display:inline}.toc ul ul li{display:inline-block;
margin-left:.9rem;font-size:.9rem}h2[id]{scroll-margin-top:.5rem}
.headlines{list-style:none;margin:.5rem 0 0;padding:0}.headlines li{margin:0 0 .8rem}
.headlines a{color:var(--fg);text-decoration:none;display:block}
.headlines a:hover span{text-decoration:underline}
.headlines b{display:block;font-size:1.6rem;line-height:1.2;color:var(--accent)}
.headlines .muted{font-size:.9rem}.status{margin:.5rem 0 1rem;color:var(--muted)}
.status summary{cursor:pointer}
.kbd{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)}
main:has(.viz-stage>svg :focus-visible) .kbd{position:fixed;left:50%;bottom:1rem;width:max-content;
max-width:90vw;height:auto;clip-path:none;transform:translateX(-50%);background:var(--fg);
color:var(--bg);padding:.4rem .8rem;border-radius:.4rem;z-index:20}
footer{border-top:1px solid var(--line);margin-top:3rem;padding:1rem 0;color:var(--muted)}
@media (max-width:40rem){figure.viz iframe{height:30rem}
.toc.multi ul ul{display:none}}
/* Paper: light colours whatever the screen theme, no navigation, no empty Tableau frames. */
@media print{body{font-size:10.5pt}
header.site nav,.skip,.kbd,.toc,#tableau,#tableau~*{display:none!important}
.wrap{max-width:none}h1,h2,h3{break-after:avoid}p,li{orphans:3;widows:3}}
"""


@dataclass(frozen=True)
class View:
    workbook: str
    view: str
    title: str
    page_url: str

    @property
    def embed_url(self) -> str:
        """Tableau Public embed URL; shared-link ids (no view name) use ``/shared/``."""
        if not self.view or self.view == "(ei tuvastatud)":
            return f"https://{TABLEAU_PUBLIC}/shared/{quote(self.workbook)}?:showVizHome=no&:embed=true"
        return f"https://{TABLEAU_PUBLIC}/views/{quote(self.workbook)}/{quote(self.view)}?{EMBED_QUERY}"

    @property
    def open_url(self) -> str:
        return self.embed_url.split("?", 1)[0]


@dataclass
class Topic:
    slug: str
    group: str
    title: str
    related: list[str] = field(default_factory=list)
    related_reason: str = ""
    summary: str = ""
    source: str = ""
    provenance: str = ""
    update: str = ""
    references: list[dict[str, str]] = field(default_factory=list)
    views: list[View] = field(default_factory=list)


def load_topics(topics_path: Path, inventory_path: Path) -> list[Topic]:
    """Join topic metadata with inventory views (Tableau Public only)."""
    meta = tomllib.loads(topics_path.read_text(encoding="utf-8"))["teema"]
    topics = [
        Topic(
            slug=t["slug"],
            group=t["group"],
            title=t["pealkiri"],
            related=list(t.get("seotud", [])),
            related_reason=t.get("seose_pohjus", ""),
            summary=t.get("kokkuvote", ""),
            source=t.get("allikas", ""),
            provenance=t.get("paritolu", ""),
            update=t.get("uuendus", ""),
            references=list(t.get("viited", [])),
        )
        for t in meta
    ]
    by_group = {t.group: t for t in topics}
    with inventory_path.open(encoding="utf-8", newline="") as fh:
        for row in csv.DictReader(fh):
            topic = by_group.get(row["group"])
            if topic is None:
                if row["group"].startswith(GROUP_PREFIX):
                    LOG.warning("inventory group without topic metadata: %s", row["group"])
                continue
            if row["host"] != TABLEAU_PUBLIC:
                LOG.warning("skipping non-Tableau-Public view %s/%s", row["host"], row["view"])
                continue
            topic.views.append(View(row["workbook"], row["view"], row["title"], row["page_url"]))
    slugs = {t.slug for t in topics}
    for t in topics:
        unknown = [s for s in t.related if s not in slugs]
        if unknown:
            raise ValueError(f"{t.slug}: unknown related topics {unknown}")
        if not t.views:
            LOG.warning("topic %s has no views", t.slug)
        for name, value in (
            ("allikas", t.source),
            ("paritolu", t.provenance),
            ("uuendus", t.update),
            ("viited", t.references),
        ):
            if not value:
                LOG.warning("topic %s: metadata '%s' not filled in", t.slug, name)
    return topics


def e(text: str) -> str:
    return html.escape(text, quote=True)


def layout(
    title: str,
    body: str,
    topics: list[Topic],
    current: str,
    prefix: str,
    features: frozenset[str] = frozenset(),
    owners: Sequence[str] = (),
    sources: str = "",
) -> str:
    links = "".join(
        f'<li><a href="{prefix}{t.slug}.html"'
        f"{' aria-current="page"' if t.slug == current else ''}>{e(t.title)}</a></li>"
        for t in topics
    )
    names: list[str] = []
    for feat in (
        "climate",
        "hydro",
        "airenergy",
        "waste",
        "forest",
        "water",
        "nature",
        "wateruse",
        "monitoring",
        "energy",
        "circular",
        "derived",
    ):
        if feat in features:
            names += [n for n in SCRIPTS[feat] if n not in names]
    if names:
        names = ["page-ready.js", "chart-keys.js", *names]
    scripts = "".join(f'<script src="assets/{n}"></script>' for n in names)
    data = f'<script type="application/json" id="sources">{sources}</script>' if sources else ""
    # Pages with charts hold their body back until the charts are mounted (see page-ready.js).
    # The timer is the failsafe if that script never runs; without JS the class is never set.
    loading = (
        "<script>document.documentElement.classList.add('js-loading');"
        "setTimeout(function(){document.documentElement.classList.remove('js-loading')},6000)"
        "</script>"
        if names
        else ""
    )
    if names:
        body = body.replace(
            "</h1>",
            "</h1>"
            # Read by screen readers here; shown to sighted users once a chart has keyboard focus.
            '<p class="kbd above">Klaviatuuriga: Tab liigub graafikult graafikule, '
            "nooleklahvid liiguvad andmepunktide vahel.</p>",
            1,
        )
    return f"""<!doctype html>
<html lang="et"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title><style>{CSS}</style>{loading}
{'<link rel="stylesheet" href="assets/charts.css">' if features else ""}</head><body>
<a class="skip" href="#main">Mine põhisisu juurde</a>
<header class="site"><div class="wrap">
<a class="brand" href="{prefix}index.html">Keskkonnaülevaade</a>
<nav class="topics" aria-label="Teemad"><ul>{links}</ul></nav></div></header>
<main id="main" class="wrap">{body}</main>
<footer><div class="wrap">Andmed: {e(", ".join(owners) or hub.KAUR)}.
<a href="https://keskkonnaportaal.ee/">keskkonnaportaal.ee</a>.
Vaated on Tableau Public sisu.</div></footer>
{data}{scripts}</body></html>
"""


def render_index(
    topics: list[Topic],
    features: frozenset[str] = frozenset(),
    results: hub.Results | None = None,
) -> str:
    res = results or {}
    titles = {t.slug: t.title for t in topics}
    cards = "".join(
        f'<li><div class="card"><h3><a href="{t.slug}.html">{e(t.title)}</a></h3>'
        + (f"<p>{e(t.summary)}</p>" if t.summary else "")
        + hub.headlines_html(t.slug, res)
        + (
            '<p class="muted">Seotud: '
            + ", ".join(f'<a href="{r}.html">{e(titles[r])}</a>' for r in t.related)
            + "</p>"
            if t.related
            else ""
        )
        + "</div></li>"
        for t in topics
    )
    hero = ""
    if "climate" in features:
        hero += (
            '<section aria-labelledby="kliima">'
            '<h2 id="kliima">Kliima: mis on viimase 35 aastaga muutunud?</h2>'
            '<div class="chart-slot" data-climate="kpis"></div>'
            '<div class="chart-slot" data-climate="annual"></div>'
            '<div class="chart-slot" data-climate="forest"></div>'
            '<p><a href="ilm-ja-kliima.html">Kogu kliimaanalüüs: kuud, jaamad, sademed, äärmused, '
            "andmete kvaliteet →</a></p></section>"
        )
    if "hydro" in features:
        hero += (
            '<section aria-labelledby="vesi">'
            '<h2 id="vesi">Kliima ja vesi: kuidas sademed jõgedesse jõuavad?</h2>'
            '<div class="chart-slot" data-hydro="link"></div>'
            '<p><a href="vesi.html">Kogu hüdroloogia analüüs: režiim, erivool, kestvuskõver, '
            "ekstreemid, veetemperatuur →</a></p></section>"
        )
    body = (
        "<h1>Keskkonnaülevaade</h1>"
        '<p class="lead">Eesti keskkonnaseisundi peamised näitajad teemade kaupa. Arv viib '
        "graafikuni, mille lehel on ka andmeallikas, meetod ja piirangud.</p>"
        + hub.status_html([f for f in hub.DATA if f in features], res)
        + '<h2 class="above">Teemad ja peamised näitajad</h2>'
        f'<ul class="grid above">{cards}</ul>'
        f"{hero}"
    )
    owners = hub.owners(f for f in hub.DATA if f in features)
    charts = features & {"climate", "hydro"}  # only what the hub draws: no other scripts or data
    return layout(
        "Keskkonnaülevaade",
        body,
        topics,
        "",
        "",
        charts,
        owners,
        hub.sources_json(charts, res),
    )


def contents(blocks: list[tuple[str, list[tuple[str, str]]]], views: bool) -> str:
    """In-page navigation: one line per analysis block, its other headings after it."""
    items = ""
    for kind, parts in blocks:
        heads = [(f"{kind}-{key}", heading) for key, heading in parts if heading]
        if not heads:
            continue
        rest = "".join(f'<li><a href="#{i}">{e(h)}</a></li>' for i, h in heads[1:])
        items += (
            f'<li><a href="#{heads[0][0]}">{e(heads[0][1].split(": ")[0])}</a>'
            + (f"<ul>{rest}</ul>" if rest else "")
            + "</li>"
        )
    if views:
        items += '<li><a href="#tableau">Keskkonnaportaali vaated (Tableau)</a></li>'
    cls = "toc above multi" if len(blocks) > 1 else "toc above"
    return f'<nav class="{cls}" aria-label="Sellel lehel"><b>Sellel lehel</b><ul>{items}</ul></nav>'


def topic_blocks(
    slug: str, features: frozenset[str], results: hub.Results
) -> list[tuple[str, list[tuple[str, str]]]]:
    """Analysis blocks of a topic; of the derived questions only those that have an answer."""
    answered = {"intro", *results.get("derived", {}).get("sections", {})}
    out = []
    for kind, parts in ANALYSES.get(slug, []):
        keep = [p for p in parts if kind != "derived" or p[0] in answered]
        if kind in features and (kind != "derived" or len(keep) > 1):
            out.append((kind, keep))
    return out


def render_topic(
    topic: Topic,
    topics: list[Topic],
    features: frozenset[str] = frozenset(),
    results: hub.Results | None = None,
) -> str:
    figs = "".join(
        f'<figure class="viz"><figcaption><h2>{e(v.title)}</h2></figcaption>'
        f'<iframe src="{e(v.embed_url)}" title="{e(v.title)}" loading="lazy"></iframe>'
        f'<p class="muted"><a href="{e(v.open_url)}">Ava vaade Tableau Publicus</a></p></figure>'
        for v in topic.views
    )
    meta_rows = [
        ("Allikas", topic.source),
        ("Andmete päritolu", topic.provenance),
        ("Uuendussagedus", topic.update),
    ]
    meta = "".join(f"<dt>{k}</dt><dd>{e(v)}</dd>" for k, v in meta_rows if v)
    refs = "".join(
        f'<li><a href="{e(r["url"])}">{e(r["tekst"])}</a></li>' for r in topic.references
    )
    related = ""
    if topic.related:
        by_slug = {t.slug: t for t in topics}
        items = "".join(
            f'<li><a href="{s}.html">{e(by_slug[s].title)}</a></li>' for s in topic.related
        )
        related = f"<h2>Seotud teemad</h2><p>{e(topic.related_reason)}</p><ul>{items}</ul>"
    sections = ""
    used: frozenset[str] = frozenset()
    first_slot = True
    blocks = topic_blocks(topic.slug, features, results or {})
    if blocks:
        used = frozenset(k for k, _ in blocks)
        for kind, parts in blocks:
            for key, heading in parts:
                # The first slot stays visible while loading: nothing visible sits below
                # it, so it cannot shift anything, and its content is the earliest paint.
                cls = "chart-slot chart-first" if first_slot else "chart-slot"
                first_slot = False
                sections += (
                    f'<h2 id="{kind}-{key}">{e(heading)}</h2>' if heading else ""
                ) + f'<div class="{cls}" data-{kind}="{key}"></div>'
        sections = contents(blocks, bool(topic.views)) + sections
        figs = '<h2 id="tableau">Keskkonnaportaali vaated (Tableau)</h2>' + figs
    body = (
        f"<h1>{e(topic.title)}</h1>"
        + (f'<p class="lead">{e(topic.summary)}</p>' if topic.summary else "")
        + (f'<dl class="lead">{meta}</dl>' if meta else "")
        + hub.status_html([k for k, _ in blocks], results or {})
        + sections
        + figs
        + related
        + (f"<h2>Viited</h2><ul>{refs}</ul>" if refs else "")
    )
    return layout(
        f"{topic.title} | Keskkonnaülevaade",
        body,
        topics,
        topic.slug,
        "",
        used,
        hub.owners(k for k, _ in blocks),
        hub.sources_json(used, results or {}),
    )


def build(
    topics: list[Topic],
    out: Path,
    climate_json: Path | None = None,
    hydro_json: Path | None = None,
    airenergy_json: Path | None = None,
    waste_json: Path | None = None,
    forest_json: Path | None = None,
    water_json: Path | None = None,
    nature_json: Path | None = None,
    wateruse_json: Path | None = None,
    monitoring_json: Path | None = None,
    energy_json: Path | None = None,
    circular_json: Path | None = None,
) -> list[Path]:
    """Write the site; analysis sections appear only for the JSON inputs that exist."""
    out.mkdir(parents=True, exist_ok=True)
    written = [out / "index.html"]
    inputs = {
        "climate": climate_json,
        "hydro": hydro_json,
        "airenergy": airenergy_json,
        "waste": waste_json,
        "forest": forest_json,
        "water": water_json,
        "nature": nature_json,
        "wateruse": wateruse_json,
        "monitoring": monitoring_json,
        "energy": energy_json,
        "circular": circular_json,
    }
    features: set[str] = set()
    for name, path in inputs.items():
        if path and path.exists():
            (out / "data").mkdir(exist_ok=True)
            shutil.copyfile(path, out / "data" / f"{name}.json")
            features.add(name)
        else:
            LOG.warning("no %s.json: %s analysis sections omitted", name, name)
    if features:
        shutil.copytree(ASSET_DIR, out / "assets", dirs_exist_ok=True)
    results = hub.load(inputs)
    answers = derived_analysis.derive(results)
    if answers["sections"]:
        results["derived"] = answers
        features.add("derived")
        (out / "data" / "derived.json").write_text(
            json.dumps(answers, ensure_ascii=False), encoding="utf-8"
        )
    feats = frozenset(features)
    written[0].write_text(render_index(topics, feats, results), encoding="utf-8")
    for t in topics:
        path = out / f"{t.slug}.html"
        path.write_text(render_topic(t, topics, feats, results), encoding="utf-8")
        written.append(path)
    (out / ".nojekyll").write_text("", encoding="utf-8")
    return written


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--inventory", type=Path, default=Path("data/kaur_viz_inventar.csv"))
    ap.add_argument("--topics", type=Path, default=Path("data/teemad.toml"))
    ap.add_argument("--out", type=Path, default=Path("_site"))
    ap.add_argument("--climate", type=Path, default=None, help="aggregated climate.json to embed")
    ap.add_argument("--hydro", type=Path, default=None, help="aggregated hydro.json to embed")
    ap.add_argument(
        "--airenergy", type=Path, default=None, help="aggregated airenergy.json to embed"
    )
    ap.add_argument("--waste", type=Path, default=None, help="aggregated waste.json to embed")
    ap.add_argument("--forest", type=Path, default=None, help="aggregated forest.json to embed")
    ap.add_argument("--water", type=Path, default=None, help="aggregated water.json to embed")
    ap.add_argument("--nature", type=Path, default=None, help="aggregated nature.json to embed")
    ap.add_argument("--wateruse", type=Path, default=None, help="aggregated wateruse.json to embed")
    ap.add_argument("--monitoring", type=Path, default=None, help="monitoring.json to embed")
    ap.add_argument("--energy", type=Path, default=None, help="energy.json to embed")
    ap.add_argument("--circular", type=Path, default=None, help="circular.json to embed")
    ap.add_argument(
        "--published",
        action="store_true",
        help="use the published results of every analysis; fail if anything is missing",
    )
    args = ap.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    topics = load_topics(args.topics, args.inventory)
    given = {name: getattr(args, name) for name in hub.DATA}
    with tempfile.TemporaryDirectory() as tmp:
        if args.published:
            if any(given.values()):
                ap.error("--published cannot be combined with single result files")
            flows = site_inputs.load_flows()
            given = site_inputs.fetch(flows, Path(tmp))
            if missing := site_inputs.problems(flows, given):
                for text in missing:
                    LOG.error("%s", text)
                raise SystemExit(f"not building: {len(missing)} problem(s) in published results")
            if absent := derived_analysis.missing(derived_analysis.derive(hub.load(given))):
                raise SystemExit(f"not building: no answer for {', '.join(absent)}")
        files = build(topics, args.out, **{f"{name}_json": p for name, p in given.items()})
    LOG.info("wrote %d pages to %s", len(files), args.out)


if __name__ == "__main__":
    main()
