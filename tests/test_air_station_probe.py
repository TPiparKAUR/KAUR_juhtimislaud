"""Tests for the probe of the station types."""

from __future__ import annotations

import json
import urllib.parse
from collections.abc import Mapping

import pytest

import air_station_probe as ap
from postgrest import Client, PgResponse


def client(codes: list[str], urls: list[str]) -> Client:
    def transport(url: str, headers: Mapping[str, str]) -> PgResponse:
        urls.append(urllib.parse.unquote_plus(url))
        if ap.REGISTER in url:
            row = {**dict.fromkeys(ap.TYPE_COLUMNS), "kkr_kood": "S1", "tyyp": "OHK"}
            return PgResponse(200, json.dumps([row]).encode())
        return PgResponse(200, json.dumps([{"seirekoht_kood": c} for c in codes]).encode())

    return Client(transport, delay=0, sleep=lambda _: None)


def test_only_counts_of_the_types_leave_the_probe() -> None:
    urls: list[str] = []
    result = ap.probe(client(["S1", "S2", "S1"], urls), range(2020, 2022))
    assert result["stations_measured"] == 2 and result["stations_in_register"] == 1
    assert result["types"]["tyyp"] == {"OHK": 1} and result["types"]["seiretyyp"] == {"None": 1}
    assert "S1" not in json.dumps(result)
    assert len(urls) == 3 and "in.(S1,S2)" in urls[-1]


def test_no_stations_is_an_error() -> None:
    with pytest.raises(ValueError, match="indicator group"):
        ap.probe(client([], []), range(2020, 2021))
