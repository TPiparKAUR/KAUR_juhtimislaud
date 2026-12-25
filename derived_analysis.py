"""Research questions answered by combining the published analysis results.

Nothing is fetched: ``derive`` reads the JSON results that the site already publishes (aggregates
only) and answers one question per section.  ``build_site.py`` runs it for every build, so the
answers always match the results next to them.  A section is left out when an input is missing or
too short; ``missing`` names those sections, and the public site is not built without them.

Units are in the field names: twh, mt (Mt CO2 equivalent), pj, degc, pct, m3_ha.
"""

from __future__ import annotations

import math
from collections.abc import Callable, Iterable, Mapping
from dataclasses import dataclass
from typing import Any

import numpy as np

Row = dict[str, Any]
Results = Mapping[str, dict[str, Any]]
Series = dict[int, float]

SEED = 20261221
REPS = 2000
Z95 = 1.959964
MIN_POINTS = 8  # fewest years for a scatter or a slope

SHALE = "Põlevkivi ja põlevkiviproduktid"
RENEWABLE = ("Tuul", "Päike", "Biomass, biogaas, muu taastuv", "Hüdro")
ENERGY_INDUSTRY = "Energiatööstus (elekter, soojus, rafineerimine)"
DROP_BASE = 2018  # last year before oil-shale generation halved (2019)
BASE_YEARS = range(2013, 2019)  # base years of the sensitivity range
GDP_BASE = (2010, 2011, 2012)  # a mean, because gross available energy peaked in 2010
HEATING_MONTHS = (1, 2, 3, 4, 10, 11, 12)
# Heat production jumps by -16 % and +22 % in these years without a matching change of weather;
# probably a change in the statistics (unconfirmed).  They are shown but not fitted.
HEAT_BREAKS = (2003, 2018)
PINE = "harilik mänd"
STOCK_YEARS = 10
AIR = ("Lämmastikdioksiid", "Peened osakesed (PM 10)", "Eriti peened osakesed (PM 2,5)")
NITRATE_FROM = 2000  # before that the network was smaller and years are missing
NITRATE_MIN_SITES = 100
RIVER_FROM = 2012
RENEWABLE_GOAL = (2030, 65.0)  # Energiamajanduse korralduse seadus § 32¹ (year, % of consumption)
PACE_YEARS = 10
WASTE_SPAN = 3  # years averaged at both ends of a comparison
WASTE_SHOWN = 8
WATER_GROUPS = {"Vooluveekogu": "Jõed", "Järv": "Järved", "Meri": "Rannikumeri"}
KORELA = "41015"  # water temperature shifts in 2017 relative to air: station change suspected
NARVA = 41010  # regulated outflow of a lake, not a natural low flow


# ---- statistics ----------------------------------------------------------------------------


def ranks(a: np.ndarray) -> np.ndarray:
    """Average ranks, ties shared."""
    less = (a[None, :] < a[:, None]).sum(axis=1)
    equal = (a[None, :] == a[:, None]).sum(axis=1)
    return np.asarray(less + (equal + 1) / 2, dtype=float)


def resamples(n: int, block: int) -> np.ndarray:
    """Indices of circular moving-block bootstrap samples, one row per repetition."""
    rng = np.random.default_rng(SEED)
    starts = rng.integers(0, n, (REPS, math.ceil(n / block)))
    return ((starts[:, :, None] + np.arange(block)) % n).reshape(REPS, -1)[:, :n]


def spearman(x: np.ndarray, y: np.ndarray, block: int = 1) -> Row:
    """Rank correlation with a 95 % block-bootstrap interval."""

    def rho(a: np.ndarray, b: np.ndarray) -> float:
        ra, rb = ranks(a), ranks(b)
        if not ra.std() or not rb.std():
            return float("nan")
        return float(np.corrcoef(ra, rb)[0, 1])

    boot = [rho(x[i], y[i]) for i in resamples(len(x), block)]
    lo, hi = np.nanpercentile(boot, [2.5, 97.5])
    return {"rho": rho(x, y), "lo": float(lo), "hi": float(hi), "n": len(x)}


def fit_line(x: np.ndarray, y: np.ndarray) -> Row:
    """Least-squares line with a 95 % interval of the slope (years resampled)."""

    def line(a: np.ndarray, b: np.ndarray) -> tuple[float, float]:
        dx = a - a.mean()
        ss = float(dx @ dx)
        slope = float(dx @ (b - b.mean())) / ss if ss else float("nan")
        return slope, float(b.mean() - slope * a.mean())

    slope, intercept = line(x, y)
    boot = [line(x[i], y[i])[0] for i in resamples(len(x), 1)]
    lo, hi = np.nanpercentile(boot, [2.5, 97.5])
    return {
        "slope": slope,
        "intercept": intercept,
        "lo": float(lo),
        "hi": float(hi),
        "r2": float(np.corrcoef(x, y)[0, 1] ** 2),
        "n": len(x),
    }


def wilson(share: float, n: float) -> tuple[float, float]:
    """95 % Wilson interval of a proportion."""
    d = 1 + Z95**2 / n
    centre = (share + Z95**2 / 2 / n) / d
    half = Z95 * math.sqrt(share * (1 - share) / n + Z95**2 / 4 / n**2) / d
    return max(0.0, centre - half), min(1.0, centre + half)


# ---- helpers -------------------------------------------------------------------------------


def series(rows: Iterable[Row], key: str, scale: float = 1.0) -> Series:
    return {r["year"]: r[key] * scale for r in rows if r.get(key) is not None}


def columns(d: Mapping[str, Any], value: str, year: str = "years") -> Series:
    """Series from a result stored as parallel lists."""
    pairs = zip(d[year], d[value], strict=True)
    return {int(y): float(v) for y, v in pairs if v is not None}


def result_year(result: Mapping[str, Any]) -> int:
    """Year in which the analysis ran: its own year is still incomplete."""
    return int(result["meta"]["generated_utc"][:4])


def paired(x: Series, y: Series) -> tuple[list[int], np.ndarray, np.ndarray]:
    years = sorted(set(x) & set(y))
    return years, np.array([x[t] for t in years]), np.array([y[t] for t in years])


def scatter(years: list[int], x: np.ndarray, y: np.ndarray) -> list[Row]:
    return [{"year": t, "x": float(a), "y": float(b)} for t, a, b in zip(years, x, y, strict=True)]


# ---- energy --------------------------------------------------------------------------------


def replacement(res: Results) -> Row | None:
    """Change of electricity generation by source since the last year before the shale drop."""
    rows = {r["year"]: r for r in res["energy"]["electricity"]}
    last = max(rows, default=0)
    if DROP_BASE not in rows or last <= DROP_BASE:
        return None

    def change(key: str, a: int, b: int) -> float:
        return float(((rows[b].get(key) or 0) - (rows[a].get(key) or 0)) / 1000)

    def replaced(a: int, b: int) -> float | None:
        fall = change(SHALE, a, b)
        return -100 * sum(change(k, a, b) for k in RENEWABLE) / fall if fall < 0 else None

    names = (SHALE, *RENEWABLE, "Maagaas", "Muu")
    span = [
        s
        for a in BASE_YEARS
        for b in range(max(last - 2, DROP_BASE + 1), last + 1)
        if a in rows and b in rows and (s := replaced(a, b)) is not None
    ]
    share = replaced(DROP_BASE, last)
    if share is None:
        return None
    return {
        "from": DROP_BASE,
        "to": last,
        "sources": [{"name": n, "change_twh": change(n, DROP_BASE, last)} for n in names],
        "total_change_twh": change("total", DROP_BASE, last),
        "renewable_change_twh": sum(change(k, DROP_BASE, last) for k in RENEWABLE),
        "replaced_pct": share,
        "replaced_range_pct": [min(span), max(span)],
    }


def crossover(res: Results) -> Row | None:
    """Oil-shale electricity against wind and solar together."""
    rows = [
        {
            "year": r["year"],
            "shale_twh": r[SHALE] / 1000,
            "wind_solar_twh": ((r.get("Tuul") or 0) + (r.get("Päike") or 0)) / 1000,
        }
        for r in res["energy"]["electricity"]
        if r.get(SHALE) is not None
    ]
    if len(rows) < 2:
        return None
    ahead = [r["year"] for r in rows if r["wind_solar_twh"] > r["shale_twh"]]
    return {"years": rows, "first_ahead": ahead[0] if ahead else None}


def ghg_fall(res: Results) -> Row | None:
    """Which sectors the change of greenhouse gas emissions came from."""
    ghg = res["energy"].get("ghg") or {}
    total = {r["year"]: r for r in ghg.get("sectors", [])}
    energy = {r["year"]: r for r in ghg.get("energy", [])}
    years = sorted(set(total) & set(energy))
    if DROP_BASE not in years or years[-1] <= DROP_BASE:
        return None
    last = years[-1]
    parts = [
        *((energy, k) for k in energy[last] if k not in ("year", "energy")),
        *((total, k) for k in total[last] if k not in ("year", "total", "Energia")),
    ]

    def change(rows: dict[int, Row], key: str, a: int, b: int) -> float:
        return float((rows[b].get(key) or 0) - (rows[a].get(key) or 0))

    def industry_share(a: int, b: int) -> float:
        return 100 * change(energy, ENERGY_INDUSTRY, a, b) / change(total, "total", a, b)

    merged: dict[str, float] = {}
    for rows, key in parts:
        merged[key] = merged.get(key, 0.0) + change(rows, key, DROP_BASE, last)
    all_change = change(total, "total", DROP_BASE, last)
    if all_change >= 0:
        return None
    span = [
        industry_share(a, b)
        for a in BASE_YEARS
        for b in years[-3:]
        if a in years and b > DROP_BASE and change(total, "total", a, b) < 0
    ]
    return {
        "from": DROP_BASE,
        "to": last,
        "sectors": sorted(
            ({"name": k, "change_mt": v} for k, v in merged.items()),
            key=lambda r: float(r["change_mt"]),
        ),
        "total_from_mt": total[DROP_BASE]["total"],
        "total_to_mt": total[last]["total"],
        "total_change_mt": all_change,
        "industry_share_pct": industry_share(DROP_BASE, last),
        "industry_range_pct": [min(span), max(span)],
    }


def energy_gdp(res: Results) -> Row | None:
    """Gross domestic product, final energy and gross available energy as indices."""
    gdp = series(res["circular"]["gdp"], "gdp_meur")
    gae = series(res["energy"]["balance"], "gae")
    final = series(res["energy"]["balance"], "final")
    common = sorted(set(gdp) & set(gae) & set(final))
    if not set(GDP_BASE) <= set(common) or common[-1] <= GDP_BASE[-1]:
        return None

    def index(d: Series, y: int, base: Iterable[int] = GDP_BASE) -> float:
        return 100 * d[y] / float(np.mean([d[t] for t in base]))

    last = common[-1]
    span = [
        index(gae, last, (t,)) - 100 for t in common if GDP_BASE[0] - 2 <= t <= GDP_BASE[-1] + 2
    ]
    return {
        "base": [GDP_BASE[0], GDP_BASE[-1]],
        "years": [
            {"year": y, "gdp": index(gdp, y), "final": index(final, y), "gae": index(gae, y)}
            for y in common
            if y >= GDP_BASE[0]
        ],
        "gae_change_range_pct": [min(span), max(span)],
    }


def heat_weather(res: Results) -> Row | None:
    """Year-on-year change of heat production against heating-season temperature."""
    heat = series(
        ((res["energy"].get("heat") or {}).get("monthly") or {}).get("annual", []),
        "heat_gwh",
        1 / 1000,
    )
    cells = {(c[0], c[1]): c[2] for c in res["climate"]["temperature"]["monthly_grid"]["cells"]}
    season = {
        y: float(np.mean([cells[y, m] for m in HEATING_MONTHS]))
        for y in {k[0] for k in cells}
        if all(cells.get((y, m)) is not None for m in HEATING_MONTHS)
    }
    years, t, h = paired(season, heat)
    pairs = [i for i in range(1, len(years)) if years[i] == years[i - 1] + 1]
    rows = [
        {
            "year": years[i],
            "x": float(t[i] - t[i - 1]),
            "y": float(h[i] - h[i - 1]),
            "left_out": years[i] in HEAT_BREAKS,
        }
        for i in pairs
    ]
    used = [r for r in rows if not r["left_out"]]
    if len(used) < MIN_POINTS:
        return None
    fit = fit_line(np.array([r["x"] for r in used]), np.array([r["y"] for r in used]))
    return {
        "points": rows,
        "fit": fit,
        "mean_heat_twh": float(np.mean(h)),
        "left_out": [r["year"] for r in rows if r["left_out"]],
    }


# ---- waste ---------------------------------------------------------------------------------


def shale_waste(res: Results) -> Row | None:
    """Mining and thermal-process waste against oil-shale production."""
    shale = series(res["energy"]["production"], "Põlevkivi", 1 / 1000)
    waste = series(res["circular"]["waste"], "mining_energy", 1e-6)
    years, x, y = paired(shale, waste)
    if len(years) < MIN_POINTS:
        return None
    return {
        "points": scatter(years, x, y),
        "fit": fit_line(x, y),
        "spearman": spearman(x, y, 3),
        "change_spearman": spearman(np.diff(x), np.diff(y), 3),
    }


# ---- forest --------------------------------------------------------------------------------


def pine_crown(res: Results) -> Row | None:
    """Share of damaged pines; trees of a plot are treated as fully dependent."""
    rows = ((res["monitoring"].get("crown") or {}).get("species") or {}).get(PINE) or []
    if len(rows) < 6:
        return None
    out = []
    for r in rows:
        lo, hi = wilson(r["share_damaged"], r["plots"])
        out.append(
            {
                "year": r["year"],
                "pct": 100 * r["share_damaged"],
                "lo": 100 * lo,
                "hi": 100 * hi,
                "plots": r["plots"],
                "trees": r["trees"],
            }
        )

    def window(part: list[Row]) -> Row:
        return {
            "from": part[0]["year"],
            "to": part[-1]["year"],
            "pct": float(np.mean([r["pct"] for r in part])),
            "plots": float(np.mean([r["plots"] for r in part])),
        }

    windows = [window(out[i : i + 3]) for i in range(len(out) - 2)]
    low, last = min(windows, key=lambda w: float(w["pct"])), windows[-1]

    def variance(w: Row) -> float:
        p = w["pct"] / 100
        return float(p * (1 - p) / w["plots"])

    return {
        "years": out,
        "low": low,
        "last": last,
        "high": max(windows, key=lambda w: float(w["pct"])),
        "change_pp": last["pct"] - low["pct"],
        "change_err_pp": 100 * Z95 * math.sqrt(variance(low) + variance(last)),
    }


def county_stock(res: Results) -> Row | None:
    """Ten-year change of growing stock per hectare by county, with sampling error."""

    def change(rows: list[Row], a: int, b: int) -> Row | None:
        by = {r["year"]: r for r in rows}
        if a not in by or b not in by:
            return None
        x, y = by[a], by[b]
        err = math.hypot(x["value"] * (x["err"] or 0), y["value"] * (y["err"] or 0))
        d = y["value"] - x["value"]
        return {"change": d, "lo": d - err, "hi": d + err, "from": x["value"], "to": y["value"]}

    last = res["forest"]["meta"]["latest_year"]
    first = last - STOCK_YEARS
    rows = [
        {"name": name, **c}
        for name, v in res["forest"]["counties"].items()
        if (c := change(v["stock_per_ha"], first, last))
    ]
    national = change(res["forest"]["national"]["stock_per_ha"], first, last)
    if len(rows) < 2 or national is None:
        return None
    return {
        "from": first,
        "to": last,
        "counties": sorted(rows, key=lambda r: float(r["change"])),
        "national": national,
        "clear_fall": sum(r["hi"] < 0 for r in rows),
        "clear_rise": sum(r["lo"] > 0 for r in rows),
    }


# ---- air -----------------------------------------------------------------------------------


def air_levels(res: Results) -> Row | None:
    """Annual means of the stations against the 2030 limit value and the WHO guideline."""
    found = (res["monitoring"].get("air") or {}).get("indicators") or {}
    running = result_year(res["monitoring"])
    rows = []
    for name in AIR:
        d = found.get(name)
        full = [r for r in d["years"] if r["year"] < running] if d else []
        if not d or not full or not d.get("limit2030") or not d.get("who"):
            continue
        r = full[-1]
        rows.append(
            {
                "name": name,
                "unit": d["unit"],
                "limit2030": d["limit2030"],
                "who": d["who"],
                **{k: r[k] for k in ("year", "stations", "median", "min", "max")},
            }
        )
    return {"pollutants": rows} if rows else None


# ---- water ---------------------------------------------------------------------------------


def nitrate_sites(res: Results) -> Row | None:
    """Share of groundwater sites over the nitrate standard with its interval."""
    quality = res["monitoring"].get("water_quality") or {}
    running = result_year(res["monitoring"])
    rows = []
    for r in (quality.get("groundwater_nitrate") or {}).get("years", []):
        if not NITRATE_FROM <= r["year"] < running or r["sites"] < NITRATE_MIN_SITES:
            continue
        lo, hi = wilson(r["site_share_over_limit"], r["sites"])
        rows.append(
            {
                "year": r["year"],
                "pct": 100 * r["site_share_over_limit"],
                "lo": 100 * lo,
                "hi": 100 * hi,
                "sites": r["sites"],
            }
        )
    return {"years": rows} if len(rows) >= 2 else None


def nitrogen_runoff(res: Results) -> Row | None:
    """Median total nitrogen of streams in wet and dry years."""
    quality = res["monitoring"].get("water_quality") or {}
    running = result_year(res["monitoring"])
    tn = {
        r["year"]: r["median"]
        for r in (quality.get("surface") or {}).get("tn", [])
        if r["category"] == "Vooluveekogu" and r["year"] < running
    }
    runoff = columns(res["hydro"]["national_runoff"], "pct_of_mean", "year")
    years, x, y = paired(runoff, tn)
    if len(years) < MIN_POINTS:
        return None
    return {"points": scatter(years, x, y), "spearman": spearman(x, y, 3)}


def summer(res: Results) -> Series:
    return columns(res["climate"]["temperature"]["seasonal"]["JJA"], "mean")


def river_heat(res: Results) -> Row | None:
    """Summer water temperature of rivers against summer air temperature."""
    found = {
        code: columns(v, "summer_mean") for code, v in res["hydro"]["water_temperature"].items()
    }
    air = summer(res)
    years = [y for y in sorted(air) if y >= RIVER_FROM and any(y in s for s in found.values())]
    # The same stations every year, otherwise the mix of rivers would change with the weather.
    use = {c: s for c, s in found.items() if c != KORELA and all(y in s for y in years)}
    if len(years) < MIN_POINTS or len(use) < 3:
        return None
    water = {
        y: float(np.mean([s[y] - np.mean([s[t] for t in years]) for s in use.values()]))
        for y in years
    }
    _, x, y_ = paired(air, water)
    return {"points": scatter(years, x, y_), "fit": fit_line(x, y_), "stations": len(use)}


def low_flow(res: Results) -> Row | None:
    """Lowest seven-day flow of the year (% of the station median) and summer temperature."""
    found = {
        code: columns(v, "q7min")
        for code, v in res["hydro"]["extremes"].items()
        if int(code) != NARVA
    }
    use = {c: s for c, s in found.items() if s and np.median(list(s.values())) > 0}
    air = summer(res)
    flow = {}
    for y in sorted({t for s in use.values() for t in s}):
        values = [100 * s[y] / float(np.median(list(s.values()))) for s in use.values() if y in s]
        if len(values) >= 5:
            flow[y] = float(np.median(values))
    years, x, y_ = paired(air, flow)
    if len(years) < MIN_POINTS:
        return None
    return {"points": scatter(years, x, y_), "spearman": spearman(x, y_), "stations": len(use)}


# ---- species -------------------------------------------------------------------------------


def bird_drivers(res: Results) -> Row | None:
    """How many index points each species adds to the composite bird index."""
    birds = res["monitoring"].get("birds") or {}
    use = [s for s in birds.get("species", []) if not s["extreme"] and s["last"] > 0]
    if len(use) < 12:
        return None
    logs = np.array([math.log(s["last"] / 100) for s in use])
    n = len(logs)
    index = 100 * math.exp(float(logs.mean()))

    def without(drop: np.ndarray) -> float:
        return 100 * math.exp(float(np.delete(logs, drop).mean()))

    order = np.argsort(logs)
    rows = [
        {
            "name": use[i]["name"],
            "index": use[i]["last"],
            "points": index - without(np.array([i])),
        }
        for i in (*order[:5], *order[-5:])
    ]
    return {
        "from": birds["years"][0],
        "to": birds["years"][-1],
        "index": index,
        "species": n,
        "drivers": rows,
        "without_top5": without(order[-5:]),
        "without_bottom5": without(order[:5]),
        "rising": int((logs > 0).sum()),
        "falling": int((logs < 0).sum()),
    }


def renewable_goal(res: Results) -> Row | None:
    """The official renewable share against the legal target: pace so far and pace needed."""
    shares = res["energy"].get("shares")
    if not shares:
        return None
    s = series(shares["years"], "total")
    (goal_year, goal), end = RENEWABLE_GOAL, max(s)
    if end - PACE_YEARS not in s or end >= goal_year:
        return None
    return {
        "years": [{"year": y, "pct": s[y]} for y in sorted(s)],
        "last_year": end,
        "last_pct": s[end],
        "goal_year": goal_year,
        "goal_pct": goal,
        "gap_pp": goal - s[end],
        "needed_pp_per_year": (goal - s[end]) / (goal_year - end),
        "pace_pp_per_year": (s[end] - s[end - PACE_YEARS]) / PACE_YEARS,
        "pace_years": PACE_YEARS,
    }


def transport_ghg(res: Results) -> Row | None:
    """Emissions of transport next to the energy industry and farming, and transport's share."""
    ghg = res["energy"].get("ghg")
    if not ghg:
        return None
    total, farming = (series(ghg["sectors"], k) for k in ("total", "Põllumajandus"))
    transport, industry = (series(ghg["energy"], k) for k in ("Transport", ENERGY_INDUSTRY))
    years = sorted(set(total) & set(farming) & set(transport) & set(industry))
    if len(years) < MIN_POINTS:
        return None
    return {
        "years": [
            {
                "year": y,
                "transport_mt": transport[y],
                "industry_mt": industry[y],
                "farming_mt": farming[y],
                "transport_share_pct": 100 * transport[y] / total[y],
            }
            for y in years
        ]
    }


def waste_change(res: Results) -> Row | None:
    """Which kinds of waste grew most between the first and the last three years."""
    rows, names = (
        res["waste"]["generation_by_chapter"],
        res["waste"]["meta"]["chapter_labels_short"],
    )
    years = sorted({int(r["aasta"]) for r in rows})
    if len(years) < 2 * WASTE_SPAN:
        return None
    first, final = years[:WASTE_SPAN], years[-WASTE_SPAN:]
    sums = {k: {"first": 0.0, "final": 0.0} for k in names}
    for r in rows:
        if r["pohigrupp"] in sums:
            for part, span in (("first", first), ("final", final)):
                sums[r["pohigrupp"]][part] += r["tonnes"] / 1e6 / WASTE_SPAN * (r["aasta"] in span)
    changes = [
        {"name": names[k], "from_mt": v["first"], "to_mt": v["final"]}
        | {"change_mt": v["final"] - v["first"]}
        for k, v in sums.items()
    ]
    shown = sorted(changes, key=lambda r: -abs(r["change_mt"]))[:WASTE_SHOWN]
    return {
        "from": [first[0], first[-1]],
        "to": [final[0], final[-1]],
        "chapters": sorted(shown, key=lambda r: -r["change_mt"]),
        "total_change_mt": sum(r["change_mt"] for r in changes),
    }


def water_goal(res: Results) -> Row | None:
    """How far rivers, lakes and the coastal sea are from the goal that all are in good status."""
    w = res["water"]
    base, again = w["baseline_distribution"], w["paired"]["all"]
    if not base["classified"] or not again["n"]:
        return None
    return {
        "year": w["paired"]["baseline_year"],
        "groups": [
            {
                "name": WATER_GROUPS[g["group"]],
                "n": g["classified"],
                "good_pct": 100 * g["share_good"],
            }
            for g in w["by_group_baseline"]
            if g["group"] in WATER_GROUPS and g["classified"]
        ],
        "all": {"n": base["classified"], "good_pct": 100 * base["share_good"]},
        "not_good_pct": 100 * (1 - base["share_good"]),
        "again_before_pct": 100 * again["good_before"] / again["n"],
        "again_after_pct": 100 * again["good_after"] / again["n"],
    }


# ---- all sections --------------------------------------------------------------------------


@dataclass(frozen=True)
class Section:
    """One question: the analyses it needs, whose data they are, and the function."""

    needs: tuple[str, ...]
    owners: tuple[str, ...]
    make: Callable[[Results], Row | None]


KAUR, STAT, EUROSTAT = "Keskkonnaagentuur", "Statistikaamet", "Eurostat"
SECTIONS: dict[str, Section] = {
    "replacement": Section(("energy",), (STAT,), replacement),
    "crossover": Section(("energy",), (STAT,), crossover),
    "ghgfall": Section(("energy",), (EUROSTAT,), ghg_fall),
    "energygdp": Section(("energy", "circular"), (STAT,), energy_gdp),
    "heatweather": Section(("energy", "climate"), (STAT, KAUR), heat_weather),
    "shalewaste": Section(("energy", "circular"), (STAT,), shale_waste),
    "pinecrown": Section(("monitoring",), (KAUR,), pine_crown),
    "countystock": Section(("forest",), (KAUR,), county_stock),
    "airlevels": Section(("monitoring",), (KAUR,), air_levels),
    "nitratesites": Section(("monitoring",), (KAUR,), nitrate_sites),
    "nitrogenrunoff": Section(("monitoring", "hydro"), (KAUR,), nitrogen_runoff),
    "riverheat": Section(("hydro", "climate"), (KAUR,), river_heat),
    "lowflow": Section(("hydro", "climate"), (KAUR,), low_flow),
    "birddrivers": Section(("monitoring",), (KAUR,), bird_drivers),
    "renewgoal": Section(("energy",), (EUROSTAT,), renewable_goal),
    "transportghg": Section(("energy",), (EUROSTAT,), transport_ghg),
    "wastechange": Section(("waste",), (KAUR,), waste_change),
    "watergoal": Section(("water",), (KAUR,), water_goal),
}


def rounded(value: Any) -> Any:
    """Five significant digits are more than the data carry and keep the file small."""
    if isinstance(value, bool | int | str) or value is None:
        return value
    if isinstance(value, float):
        return float(f"{value:.5g}") if math.isfinite(value) else None
    if isinstance(value, dict):
        return {k: rounded(v) for k, v in value.items()}
    return [rounded(v) for v in value]


def derive(res: Results) -> dict[str, Any]:
    """Every section whose inputs exist."""
    sections = {}
    for key, s in SECTIONS.items():
        if all(n in res for n in s.needs) and (made := s.make(res)) is not None:
            sections[key] = rounded(made)
    return {"sections": sections}


def missing(derived: Mapping[str, Any]) -> list[str]:
    return [k for k in SECTIONS if k not in derived["sections"]]
