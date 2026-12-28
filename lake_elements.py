#!/usr/bin/env python3
"""Which part of the ecological status changed in the lakes assessed in 2015 and again later.

Runs on the Parquet files of ``water_fetch.py`` and writes ``lake_elements.json``: counts only, no
lake names.  The lakes are those of ``water_analysis.paired``.  Each element is compared in two
ways, because many element classes are empty:

* ``same_rows``: the class in the 2015 row against the class in the latest later row;
* ``nearest``: the latest class up to 2015 against the latest class after 2015.

Only lakes with a class at both ends are compared, so ``both`` is the sample size to look at first.
"""

from __future__ import annotations

import argparse
import json
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import polars as pl

import water_analysis as wa

ELEMENTS = {
    "seis_ose": "Ökoloogiline seisund kokku",
    "seis_fypla": "Fütoplankton",
    "seis_mafy": "Suurtaimed",
    "seis_fybe": "Põhjavetikad",
    "seis_suse": "Põhjaloomad",
    "seis_kala": "Kalad",
    "seis_fyke": "Vee füüsikalis-keemilised omadused",
    "seis_fyke_nyld": "Üldlämmastik",
    "seis_fyke_pyld": "Üldfosfor",
    "seis_spets": "Vesikonnaspetsiifilised saasteained",
    "seis_hymo": "Hüdromorfoloogia",
}
LAKE = "Järv"


def paired_lakes(cur: pl.DataFrame, year: int = wa.BASELINE_YEAR) -> pl.DataFrame:
    """Lakes with an overall class in ``year`` and in the latest later row, with that row's year."""
    base = cur.filter(
        (pl.col("year") == year) & (pl.col("group") == LAKE) & pl.col("cls").is_not_null()
    )
    later = wa.latest_after(cur, year).filter(pl.col("cls_later").is_not_null())
    return base.select("vkm_id").join(later.select("vkm_id", "year_later"), on="vkm_id")


def tally(j: pl.DataFrame) -> dict[str, int]:
    """Counts of a frame with the classes ``a`` (before) and ``b`` (after); others are null."""
    both = j.filter(pl.col("a").is_not_null() & pl.col("b").is_not_null())
    a, b = both["a"].cast(pl.Int64), both["b"].cast(pl.Int64)
    return {
        "before": int(j["a"].is_not_null().sum()),
        "after": int(j["b"].is_not_null().sum()),
        "after_not_good": int(j["b"].is_in(wa.CLASSES[2:]).sum()),
        "both": both.height,
        "good_before": int(both["a"].is_in(wa.GOOD).sum()),
        "good_after": int(both["b"].is_in(wa.GOOD).sum()),
        "improved": int((b < a).sum()),
        "same": int((b == a).sum()),
        "worsened": int((b > a).sum()),
    }


def compare(cur: pl.DataFrame, lakes: pl.DataFrame, element: str) -> dict[str, dict[str, int]]:
    year = wa.BASELINE_YEAR
    rows = (
        cur.join(lakes, on="vkm_id")
        .with_columns(
            pl.when(pl.col(element).is_in(wa.CLASSES)).then(pl.col(element)).alias("class")
        )
        .sort("year")
    )

    def ends(before: pl.DataFrame, after: pl.DataFrame) -> dict[str, int]:
        a = before.select("vkm_id", pl.col("class").alias("a"))
        b = after.select("vkm_id", pl.col("class").alias("b"))
        return tally(
            lakes.select("vkm_id").join(a, on="vkm_id", how="left").join(b, on="vkm_id", how="left")
        )

    known = rows.filter(pl.col("class").is_not_null())

    def latest(part: pl.Expr) -> pl.DataFrame:
        return known.filter(part).unique(subset=["vkm_id"], keep="last", maintain_order=True)

    return {
        "same_rows": ends(
            rows.filter(pl.col("year") == year),
            rows.filter(pl.col("year") == pl.col("year_later")),
        ),
        "nearest": ends(latest(pl.col("year") <= year), latest(pl.col("year") > year)),
    }


def build(register: pl.DataFrame, states: pl.DataFrame) -> dict[str, Any]:
    cur = wa.valid_states(states, register)
    lakes = paired_lakes(cur)
    years = lakes.group_by("year_later").agg(n=pl.len()).sort("year_later")
    return {
        "meta": {
            "generated_utc": datetime.now(UTC).isoformat(timespec="seconds"),
            "baseline_year": wa.BASELINE_YEAR,
            "lakes": lakes.height,
        },
        "later_years": [{"year": y, "lakes": n} for y, n in years.iter_rows()],
        "elements": [
            {"key": k, "name": name, **compare(cur, lakes, k)} for k, name in ELEMENTS.items()
        ],
    }


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--raw", type=Path, default=Path("out/water"))
    ap.add_argument("--out", type=Path, default=Path("out/water"))
    args = ap.parse_args(argv)
    result = build(
        pl.read_parquet(args.raw / "f_veekogumid.parquet"),
        pl.read_parquet(args.raw / "f_veekogumi_seisundid.parquet"),
    )
    (args.out / "lake_elements.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8"
    )


if __name__ == "__main__":
    main()
