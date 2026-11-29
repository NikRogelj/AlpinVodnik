"""
Čisti unit testi za pomožne funkcije v routes_service - brez baze, brez API
klicev. Preverjajo pretvorbo ocen v rang (za filtriranje/sortiranje) in
validacijo naklona, ki je osnova za pravilo chk_season_grades.
"""

import pytest
from fastapi import HTTPException

from src.services.routes_service import (
    FRENCH_SCALE,
    ICE_SCALE,
    WINTER_SCALE,
    InvalidFilter,
    _grade_index,
    _require_slope_value,
)


def test_grade_index_known_value_is_case_insensitive_when_lowercased():
    assert _grade_index("4A", FRENCH_SCALE, lower=True) == FRENCH_SCALE.index("4a")


def test_grade_index_unknown_value_raises_invalid_filter():
    with pytest.raises(InvalidFilter):
        _grade_index("99z", FRENCH_SCALE, lower=True)


def test_grade_index_winter_scale_is_uppercased():
    assert _grade_index("m4", WINTER_SCALE, lower=False) == WINTER_SCALE.index("M4")


def test_slope_value_valid_with_degree_symbol_does_not_raise():
    _require_slope_value("avarge_slope", "35°")


def test_slope_value_valid_without_degree_symbol_does_not_raise():
    _require_slope_value("avarge_slope", "35")


def test_slope_value_out_of_range_raises_422():
    with pytest.raises(HTTPException) as exc_info:
        _require_slope_value("avarge_slope", "150")
    assert exc_info.value.status_code == 422


def test_slope_value_non_numeric_raises_422():
    with pytest.raises(HTTPException) as exc_info:
        _require_slope_value("avarge_slope", "zelo strmo")
    assert exc_info.value.status_code == 422


def test_scales_are_ordered_from_easiest_to_hardest():
    # Lestvice se uporabljajo za primerjalne filtre (od-do) in sortiranje po
    # težavnosti, zato je vrstni red elementov pomemben, ne le njihov nabor.
    assert FRENCH_SCALE.index("4a") < FRENCH_SCALE.index("6a") < FRENCH_SCALE.index("8a")
    assert ICE_SCALE.index("WI2") < ICE_SCALE.index("WI5")
