"""Headline indicators and data status for the hub and the topic pages of the static site.

The numbers are read from the aggregated analysis JSON files when the site is built, so the hub
works without JavaScript and always agrees with the charts.  A topic whose data are missing
simply has no headline; ``site_inputs.check`` decides whether missing data may be published.
"""

from __future__ import annotations

import html
import json
import logging
from collections.abc import Callable, Iterable, Mapping
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from typing import Any

from derived_analysis import SECTIONS

LOG = logging.getLogger("site_hub")

Results = Mapping[str, dict[str, Any]]
Row = dict[str, Any]


@dataclass(frozen=True)
class Indicator:
    """One headline: ``value`` in large type, ``text`` saying what it is and when."""

    value: str
    text: str
    compare: str
    anchor: str  # id of the section that shows the full series


@dataclass(frozen=True)
class DataInfo:
    """Who publishes the data behind an analysis and what kind of data they are."""

    name: str
    owners: tuple[str, ...]
    kind: str


KAUR = "Keskkonnaagentuur"
OFFICIAL_STATS = ("Statistikaamet", "Eurostat")
DATA: dict[str, DataInfo] = {
    "climate": DataInfo("Kliima", (KAUR,), "avaldatud ilmavaatluste kuu- ja päevakoondid"),
    "hydro": DataInfo("Jõgede vooluhulk", (KAUR,), "avaldatud seireread"),
    "airenergy": DataInfo("Käitiste aruanded", (KAUR,), "käitajate deklareeritud aastaaruanded"),
    "waste": DataInfo("Jäätmed", (KAUR,), "jäätmearuandluse koondid"),
    "forest": DataInfo("Mets", (KAUR,), "statistilise metsainventuuri valimipõhised hinnangud"),
    "water": DataInfo("Veekogumite seisund", (KAUR,), "seisundihinnangud"),
    "nature": DataInfo("Kaitsealad, elupaigad ja liigid", (KAUR,), "registriandmed"),
    "wateruse": DataInfo("Veekasutus ja heitvesi", (KAUR,), "deklareeritud veearuanded"),
    "monitoring": DataInfo("Keskkonnaseire", (KAUR,), "seire mõõtmised ja vaatlused"),
    "energy": DataInfo(
        "Energiabilanss ja heide", OFFICIAL_STATS, "ametlik statistika ja riiklik inventuur"
    ),
    "circular": DataInfo("Ringmajandus", OFFICIAL_STATS, "ametlik statistika"),
}


@dataclass(frozen=True)
class Licence:
    """Reuse terms of a publisher; checked 21.12.2026, see docs/litsentsid.md."""

    name: str
    url: str


LICENCES: dict[str, Licence] = {
    KAUR: Licence("CC BY 4.0", "https://keskkonnaportaal.ee/et/avaandmed"),
    "Statistikaamet": Licence(
        "CC BY-SA 4.0",
        "https://stat.ee/en/statistics-estonia/about-us/strategy/"
        "principles-dissemination-official-statistics",
    ),
    "Eurostat": Licence("CC BY 4.0", "https://ec.europa.eu/eurostat/help/copyright-notice"),
}
# Analyses that mix publishers: which one is behind a chart (first match wins, "" is the rest).
CHART_OWNERS: dict[str, dict[str, str]] = {
    "energy": {
        "enshares": "Eurostat",
        "ghgsec": "Eurostat",
        "ghgen": "Eurostat",
        "ghgidx": "Eurostat",
        "": "Statistikaamet",
    },
    "circular": {"ccmu": "Eurostat", "": "Statistikaamet"},
}


def num(value: float, dec: int = 0) -> str:
    """Estonian number format: decimal comma, no-break space between thousands."""
    text = f"{abs(value):,.{dec}f}".replace(",", "\u00a0").replace(".", ",")
    return f"\u2212{text}" if value < 0 and text.strip("0,") else text


def signed(value: float, dec: int = 0) -> str:
    return num(value, dec) if value < 0 else f"+{num(value, dec)}"


def last(rows: list[Row]) -> Row | None:
    return rows[-1] if rows else None


def at(rows: Iterable[Row], year: int) -> Row | None:
    return next((r for r in rows if r["year"] == year), None)


def earlier(row: Row | None, show: Callable[[Row], str]) -> str:
    return f"{row['year']}: {show(row)}" if row else ""


def good_share(row: Row) -> float:
    return 100 * float(row["counts"]["1"] + row["counts"]["2"]) / float(row["rated"])


def climate(res: Results) -> list[Indicator]:
    annual = res["climate"]["temperature"]["annual"]
    t = annual["trend"]
    if t["slope_per_decade"] is None:
        return []
    span = f"{annual['years'][0]}\u2013{annual['years'][-1]}"
    return [
        Indicator(
            f"{signed(t['slope_per_decade'], 2)} °C",
            f"õhutemperatuuri tõus kümnendi kohta, {span}",
            f"95% vahemik {num(t['lo'], 2)}\u2026{num(t['hi'], 2)} °C",
            "climate-findings",
        )
    ]


def energy(res: Results) -> list[Indicator]:
    d, out = res["energy"], []
    if e := last(d["electricity"]):
        out.append(
            Indicator(
                f"{num(e['renewable_share_pct'])}%",
                f"elektritoodangust taastuvatest allikatest, {e['year']}",
                earlier(
                    at(d["electricity"], e["year"] - 10),
                    lambda r: f"{num(r['renewable_share_pct'])}%",
                ),
                "energy-enelec",
            )
        )
    sectors = (d.get("ghg") or {}).get("sectors") or []
    if g := last(sectors):
        out.append(
            Indicator(
                f"{num(g['total'], 1)} Mt CO₂e",
                f"kasvuhoonegaaside heide ilma maakasutuseta, {g['year']}",
                earlier(at(sectors, 1990), lambda r: f"{num(r['total'], 1)}"),
                "energy-ghgsec",
            )
        )
    return out


def air(res: Results) -> list[Indicator]:
    mon = res["monitoring"]
    pm10 = ((mon.get("air") or {}).get("indicators") or {}).get("Peened osakesed (PM 10)")
    running = int(mon["meta"]["generated_utc"][:4])
    rows = [r for r in pm10["years"] if r["year"] < running and r["stations"] >= 3] if pm10 else []
    r = last(rows)
    if not r:
        return []
    return [
        Indicator(
            f"{num(r['over50_max'])} päeva",
            f"üle PM10 päevanormi halvimas seirejaamas, {r['year']} ({r['stations']} jaama)",
            "lubatud kuni 35 päeva aastas",
            "monitoring-afindings",
        )
    ]


def forest(res: Results) -> list[Indicator]:
    nat, out = res["forest"]["national"], []
    ratio = nat["felling_to_increment_5y"]
    if r := last(ratio):
        err = (
            f" (±{num(100 * r['err'] * r['value'])} protsendipunkti)"
            if r["err"] is not None
            else ""
        )
        out.append(
            Indicator(
                f"{num(100 * r['value'])}%",
                f"juurdekasvust raiuti, {r['year']}{err}",
                earlier(at(ratio, r["year"] - 10), lambda x: f"{num(100 * x['value'])}%"),
                "forest-balance",
            )
        )
    change = (res["forest"]["changes"].get("stock") or {}).get("last_10_years")
    if (s := last(nat["stock"])) and change:
        verdict = "ületab" if change["distinguishable"] else "ei ületa"
        out.append(
            Indicator(
                f"{num(s['value'] / 1000)} mln m³",
                f"kasvavate puude tagavara, {s['year']}",
                f"{signed(100 * change['pct'], 1)}% aastast {change['from']} ({verdict} veapiiri)",
                "forest-stock",
            )
        )
    return out


def species(res: Results) -> list[Indicator]:
    v = last(res["nature"]["species_stats"]["per_version"])
    if not v or not v["rated"]:
        return []
    return [
        Indicator(
            f"{num(good_share(v))}%",
            f"hinnatud Natura liigikirjetest on märgitud heaks või eeskujulikuks, {v['version']}",
            f"{num(100 * (1 - v['rated'] / v['records']))}% kirjetest on hindamata",
            "nature-findings",
        )
    ]


def ecosystems(res: Results) -> list[Indicator]:
    hab = res["nature"]["habitats"]
    v, p = last(hab["per_version"]), hab["paired"]
    if not v or not v["rated"]:
        return []
    return [
        Indicator(
            f"{num(good_share(v))}%",
            f"Natura elupaigakirjetest on säilinud hästi või väga hästi, {v['version']}",
            f"aastast {p['from']} paranes {num(p['improved'])}, halvenes {num(p['worsened'])}",
            "nature-habgroups",
        )
    ]


def water(res: Results) -> list[Indicator]:
    out: list[Indicator] = []
    if "water" in res:
        years = res["water"]["by_year"]
        most = max((r["n"] for r in years), default=0)
        full = [r for r in years if r["n"] >= 0.7 * most]  # other years assess only a part
        if r := last(full):
            out.append(
                Indicator(
                    f"{num(100 * r['share_good'])}%",
                    f"pinnaveekogumitest heas seisundis, {r['year']} (viimane täielik hinnang)",
                    earlier(
                        full[0] if len(full) > 1 else None,
                        lambda x: f"{num(100 * x['share_good'])}%",
                    ),
                    "water-status",
                )
            )
    mon = res.get("monitoring") or {}
    nitrate = (mon.get("water_quality") or {}).get("groundwater_nitrate")
    if nitrate:
        running = int(mon["meta"]["generated_utc"][:4])
        rows = [r for r in nitrate["years"] if r["year"] < running and r["samples"] >= 30]
        if r := last(rows):
            out.append(
                Indicator(
                    f"{num(100 * r['site_share_over_limit'], 1)}%",
                    f"põhjavee seirekohtadest üle nitraadinormi, {r['year']}",
                    earlier(
                        at(rows, r["year"] - 10),
                        lambda x: f"{num(100 * x['site_share_over_limit'], 1)}%",
                    )
                    + "; seirekohad muutuvad",
                    "monitoring-wqfindings",
                )
            )
    return out


def soil(res: Results) -> list[Indicator]:
    ind = ((res["monitoring"].get("soil") or {}).get("indicators") or {}).get("Orgaaniline süsinik")
    r = last(ind["periods"]) if ind else None
    if not r:
        return []
    return [
        Indicator(
            f"{num(r['median'], 1)}%",
            f"orgaanilist süsinikku mullas (mediaan), {r['period'].replace('-', chr(0x2013))}",
            f"{num(r['plots'])} prooviala; muutust ei hinnata, sest meetod on vahetunud",
            "monitoring-sfindings",
        )
    ]


def waste(res: Results) -> list[Indicator]:
    d, out = res["circular"], []
    if r := last([x for x in d["cmu"] if x["ee"] is not None]):
        eu = f"EL27: {num(r['eu'], 1)}%" if r["eu"] is not None else ""
        out.append(
            Indicator(
                f"{num(r['ee'], 1)}%",
                f"materjalikasutusest on ringlusse võetud materjal, {r['year']}",
                eu,
                "circular-ccmu",
            )
        )
    rows = [x for x in d["materials"] if x["resource_productivity"] is not None]
    if m := last(rows):
        out.append(
            Indicator(
                f"{num(m['resource_productivity'], 2)} €/kg",
                f"ressursitootlikkus (SKP materjalitarbimise kohta), {m['year']}",
                earlier(rows[0], lambda x: num(x["resource_productivity"], 2)),
                "circular-cmat",
            )
        )
    return out


# Topic slug -> (analyses that must be present, function).
HEADLINES: dict[str, tuple[tuple[str, ...], Callable[[Results], list[Indicator]]]] = {
    "ilm-ja-kliima": (("climate",), climate),
    "energeetika": (("energy",), energy),
    "valisohk": (("monitoring",), air),
    "mets": (("forest",), forest),
    "liigid": (("nature",), species),
    "okosusteemid": (("nature",), ecosystems),
    "vesi": ((), water),
    "muld-ja-maahoive": (("monitoring",), soil),
    "jaatmed": (("circular",), waste),
}


def load(paths: Mapping[str, Path | None]) -> dict[str, dict[str, Any]]:
    """Read the analysis results that exist."""
    return {
        name: json.loads(path.read_text(encoding="utf-8"))
        for name, path in paths.items()
        if path and path.exists()
    }


def headlines(slug: str, res: Results) -> list[Indicator]:
    if slug not in HEADLINES:
        return []
    needs, make = HEADLINES[slug]
    if not all(n in res for n in needs):
        return []
    found = make(res)
    if not found:
        LOG.warning("topic %s has no headline indicator", slug)
    return found


def headlines_html(slug: str, res: Results) -> str:
    items = "".join(
        f'<li><a href="{slug}.html#{i.anchor}"><b>{html.escape(i.value)}</b> '
        f"<span>{html.escape(i.text)}</span></a>"
        + (f'<span class="muted">{html.escape(i.compare)}</span>' if i.compare else "")
        + "</li>"
        for i in headlines(slug, res)
    )
    return f'<ul class="headlines">{items}</ul>' if items else ""


def owners(features: Iterable[str]) -> list[str]:
    """Publishers of the data behind the given analyses, without repeats."""
    return list(dict.fromkeys(o for f in features if f in DATA for o in DATA[f].owners))


def analysis_day(result: dict[str, Any]) -> date:
    return date.fromisoformat(result["meta"]["generated_utc"][:10])


def day_span(days: Iterable[date]) -> str:
    a, *rest = sorted(days)
    return f"{a:%d.%m.%Y}" + (f"\u2013{rest[-1]:%d.%m.%Y}" if rest and rest[-1] != a else "")


def sources_json(features: Iterable[str], res: Results) -> str:
    """Publisher, licence and date of every analysis on a page, read by the chart footers."""
    out: dict[str, Any] = {
        f: {
            "owners": CHART_OWNERS.get(f, {"": " ja ".join(DATA[f].owners)}),
            "day": f"{analysis_day(res[f]):%d.%m.%Y}",
        }
        for f in sorted(features)
        if f in res and f in DATA
    }
    if "derived" in features and "derived" in res:
        keys = {k: SECTIONS[k] for k in res["derived"]["sections"]}
        out["derived"] = {
            "owners": {k: " ja ".join(s.owners) for k, s in keys.items()},
            "days": {k: day_span(analysis_day(res[n]) for n in s.needs) for k, s in keys.items()},
        }
    data = {
        "analyses": out,
        "licences": {k: {"name": v.name, "url": v.url} for k, v in LICENCES.items()},
    }
    return json.dumps(data, ensure_ascii=False).replace("<", "\\u003c")


def run_link(result: dict[str, Any]) -> str:
    """Link to the log of the run that made the result (see publish_result.py)."""
    run = result["meta"].get("run")
    if not run:
        return ""
    return f' (<a href="{html.escape(run["url"])}">arvutuskäik {html.escape(run["id"])}</a>)'


def status_html(features: list[str], res: Results) -> str:
    """One line on whose data a page shows and how old the analyses are; details on request."""
    known = [f for f in dict.fromkeys(features) if f in res and f in DATA]
    if not known:
        return ""
    span = day_span(analysis_day(res[f]) for f in known)
    rows = "".join(
        f"<li>{html.escape(DATA[f].name)}: {html.escape(' ja '.join(DATA[f].owners))}, "
        f"{html.escape(DATA[f].kind)}; analüüsitud {analysis_day(res[f]):%d.%m.%Y}"
        f"{run_link(res[f])}</li>"
        for f in known
    )
    return (
        '<details class="status above"><summary>Andmed: '
        f"{html.escape(', '.join(owners(known)))} · analüüsitud {span} · "
        f"valdkonnaeksperdi ülevaatuseta</summary><ul>{rows}</ul></details>"
    )
