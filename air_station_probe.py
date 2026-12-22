#!/usr/bin/env python3
"""Does the station register say which air-quality stations are urban, traffic or background?

Reads the codes of the air-quality stations from ``f_keskkonnaseire`` (one summer week per year)
and looks them up in ``f_seirejaamad``.  Only counts of the type columns are written: no codes,
names or coordinates.  Output: ``air_station_probe.json``.

Usage
-----
    uv run python air_station_probe.py --out out/monitoring
"""

from __future__ import annotations

import argparse
import json
import logging
from collections import Counter
from pathlib import Path
from typing import Any

from air_analysis import GROUP
from data_years import LAST_YEAR
from postgrest import BASE_URL, Client

LOG = logging.getLogger("air_station_probe")
MEASUREMENTS = "f_keskkonnaseire"
REGISTER = "f_seirejaamad"
TYPE_COLUMNS = ("tyyp", "seirejaam_tyyp_selg", "seiretyyp", "seiretyyp_selg", "sj_tase_nimi")
FIRST_YEAR = 2001
MAX_ROWS = 5000


def station_codes(client: Client, years: range) -> set[str]:
    codes: set[str] = set()
    for year in years:
        rows = client.rows(
            MEASUREMENTS,
            select="seirekoht_kood",
            filters={
                "naitaja_grupp_selg": f"eq.{GROUP}",
                "and": f"(seireaeg_algus.gte.{year}-06-01,seireaeg_algus.lt.{year}-06-08)",
            },
            limit=MAX_ROWS,
        )
        codes |= {r["seirekoht_kood"] for r in rows if r["seirekoht_kood"]}
    return codes


def probe(client: Client, years: range) -> dict[str, Any]:
    codes = station_codes(client, years)
    if not codes:
        raise ValueError("no air-quality stations found; has the indicator group been renamed?")
    found = client.rows(
        REGISTER,
        select=",".join(("kkr_kood", *TYPE_COLUMNS)),
        filters={"kkr_kood": f"in.({','.join(sorted(codes))})"},
        limit=MAX_ROWS,
    )
    return {
        "stations_measured": len(codes),
        "stations_in_register": len({r["kkr_kood"] for r in found}),
        "types": {c: dict(Counter(str(r[c]) for r in found)) for c in TYPE_COLUMNS},
    }


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out", type=Path, default=Path("out/monitoring"))
    ap.add_argument("--base-url", default=BASE_URL)
    args = ap.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    result = probe(Client(base_url=args.base_url), range(FIRST_YEAR, LAST_YEAR + 1))
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / "air_station_probe.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8"
    )
    LOG.info("%s", result)


if __name__ == "__main__":
    main()
