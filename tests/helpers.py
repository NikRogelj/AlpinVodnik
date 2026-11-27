"""Pomožni podatki za teste smeri - deljeno med test_routes.py in test_authorization.py."""


def summer_route_payload(mountain_id: str, name: str = "Severna smer") -> dict:
    """Veljaven RouteCreate payload za route_type=summer_climbing (edina obvezna ocena: climbing_difficulty)."""
    return {
        "name": name,
        "mountain_id": mountain_id,
        "route_type": "summer_climbing",
        "climbing_difficulty": "4a",
        "route_elevation_gain_m": 600,
        "estimated_time_min": 180,
        "description": "Lep opis smeri za teste.",
        "approach_description": "Kratek dostop od parkirišča.",
    }


def ski_route_payload(mountain_id: str, name: str = "Turna smer") -> dict:
    """Veljaven RouteCreate payload za route_type=ski_mountainering (ski_grade + avarge_slope + max_slope)."""
    return {
        "name": name,
        "mountain_id": mountain_id,
        "route_type": "ski_mountainering",
        "ski_grade": "S3",
        "avarge_slope": "30°",
        "max_slope": "35°",
        "route_elevation_gain_m": 900,
        "estimated_time_min": 240,
        "description": "Opis turnosmučarske smeri.",
        "approach_description": "Dostop po gozdni cesti.",
    }
