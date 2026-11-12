"""
ZAČASNI razvojni skript: generira placeholder opise smeri kot navaden
besedilni zapis (testni podatki), do katerih kaže Route.route_description_url.

Datoteke se shranijo v static/routes/<route_id>.txt. Pot mora ustrezati
tisti, ki jo dev_router._route() sestavi iz MEDIA_BASE_URL
(f"{MEDIA_BASE_URL}/routes/{id_}.txt").

Zagon: python -m scripts.generate_dev_route_descriptions
"""

from pathlib import Path

from src.routers.dev_router import MOUNTAINS_SEED, ROUTES_SEED

OUT_DIR = Path(__file__).resolve().parent.parent / "static" / "routes"

MOUNTAIN_NAMES = {id_: name for id_, name, *_ in MOUNTAINS_SEED}

ROUTE_TYPE_LABELS = {
    "summer_climbing": "Poletno plezanje",
    "winter_climbing": "Zimsko/mešano plezanje",
    "ice_climbing": "Ledno plezanje",
    "ski_mountainering": "Turno smučanje",
}


def _grade_line(route: dict) -> str:
    t = route["route_type"]
    if t == "summer_climbing":
        return f"Težavnost: {route['climbing_difficulty']}"
    if t == "winter_climbing":
        return f"Zimska ocena: {route['winter_grade']}"
    if t == "ice_climbing":
        return f"Ledna ocena: {route['ice_climbing_grade']}"
    if t == "ski_mountainering":
        return (
            f"Smučarska ocena: {route['ski_grade']} "
            f"(povprečni naklon {route['avarge_slope']}, največji {route['max_slope']})"
        )
    return ""


def render_text(route: dict) -> str:
    mountain_name = MOUNTAIN_NAMES.get(route["mountain_id"], route["mountain_id"])
    type_label = ROUTE_TYPE_LABELS.get(route["route_type"], route["route_type"])

    lines = [
        route["name"],
        "(Začasen opis smeri - testni podatki za razvoj, ne za produkcijo.)",
        "",
        f"Gora: {mountain_name}",
        f"Vrsta smeri: {type_label}",
        _grade_line(route),
        f"Višinska razlika smeri: {route['route_elevation_gain_m']} m",
        f"Predviden čas smeri: {route['estimated_time_min']} min",
        f"Potrebna zimska oprema: {'da' if route['requires_winter_gear'] else 'ne'}",
        "",
        f"Parkirišče: {route['parking_approach']}",
        f"Višinska razlika dostopa: {route['approach_elevation_gain_m']} m",
        f"Čas dostopa: {route['approach_estimated_time']} min",
        f"Dolžina dostopa: {route['approach_length_km']} km",
        route["approach_description"],
    ]
    return "\n".join(lines) + "\n"


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    created = 0
    for route in ROUTES_SEED:
        out_path = OUT_DIR / f"{route['id']}.txt"
        out_path.write_text(render_text(route), encoding="utf-8")
        created += 1
    print(f"Ustvarjenih {created} opisnih datotek v {OUT_DIR}")


if __name__ == "__main__":
    main()
