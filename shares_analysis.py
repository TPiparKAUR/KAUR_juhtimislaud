"""Official share of renewable energy (Eurostat ``nrg_ind_ren``, the SHARES indicator).

Input: long Parquet of ``eurostat_fetch.py`` with the columns ``nrg_bal``, ``unit``, ``geo``,
``time`` and ``value`` (%; the sector shares relate to the consumption of the sector).  Values are
passed on as published; nothing is recalculated here.
"""

from __future__ import annotations

from typing import Any

import polars as pl

DATASET = "nrg_ind_ren"
PARTS = {
    "REN": "total",
    "REN_ELC": "electricity",
    "REN_HEAT_CL": "heating",
}


def build(df: pl.DataFrame) -> dict[str, Any]:
    """Shares in % per year for Estonia, and the EU total for comparison."""
    d = df.filter(
        pl.col("nrg_bal").is_in(list(PARTS))
        & (pl.col("unit") == "PC")
        & pl.col("value").is_not_null()
    )
    rows: dict[int, dict[str, Any]] = {}
    for r in d.sort("time").iter_rows(named=True):
        part = PARTS[r["nrg_bal"]]
        key = {"EE": part, "EU27_2020": "eu_total" if part == "total" else None}.get(r["geo"])
        if key:
            year = int(r["time"])
            rows.setdefault(year, {"year": year})[key] = r["value"]
    years = [row for row in rows.values() if row.get("total") is not None]
    if not years:
        raise ValueError(f"{DATASET}: no total share for Estonia; have the codes changed?")
    return {"years": years}
