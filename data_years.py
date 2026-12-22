#!/usr/bin/env python3
"""The last data year of the analyses, and the lists of years that the workflows read.

Raise ``LAST_YEAR`` by hand when the year is complete at the source.  It does not follow the
calendar on purpose: annual reports arrive during the next year, and a half-filled year would look
like a fall on the site.  ``refresh.py`` reminds when it is behind.

    python3 data_years.py 2004        # [2025, 2024, ..., 2004], a workflow matrix
    python3 data_years.py 1995 --earlier  # the same and 0 = everything before 1995
"""

from __future__ import annotations

import argparse
import json
from collections.abc import Sequence

LAST_YEAR = 2025


def years(first: int, earlier: bool = False) -> list[int]:
    """Newest first, so that the year most likely to fail is known early."""
    return [*range(LAST_YEAR, first - 1, -1), *([0] if earlier else [])]


def main(argv: Sequence[str] | None = None) -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawTextHelpFormatter)
    ap.add_argument("first", type=int)
    ap.add_argument("--earlier", action="store_true", help="add 0 = all years before the first")
    args = ap.parse_args(argv)
    print(json.dumps(years(args.first, args.earlier)))


if __name__ == "__main__":
    main()
