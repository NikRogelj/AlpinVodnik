"""Tehnična oprema smeri (route_gear) in osnovna oprema po vrsti smeri."""

import pytest

from src import models
from src.routers import dev_router

from tests.helpers import ski_route_payload, summer_route_payload

ROCK_GEAR = {
    "rope_length_m": 50,
    "needs_quickdraws": True,
    "needs_cams": True,
    "needs_pitons": True,
    "protection": "partial",
    "note": "Dva spusta po 25 m.",
}
NOT_NEEDED = {
    "needs_nuts": False,
    "needs_slings": False,
    "needs_ice_screws": False,
    "needs_crampons_axe": False,
}


def _create(client, headers, payload):
    resp = client.post("/routes", json=payload, headers=headers)
    assert resp.status_code == 201, resp.text
    return resp.json()


def test_create_route_with_gear_and_read_it_back(client, regular_user, sample_mountain):
    _, headers = regular_user
    created = _create(client, headers, {**summer_route_payload(sample_mountain.id), "gear": ROCK_GEAR})

    body = client.get(f"/routes/{created['id']}").json()
    assert body["gear"] == {**ROCK_GEAR, **NOT_NEEDED}
    assert body["basic_gear"] == ["Čelada", "Plezalni pas", "Plezalniki", "Varovalni pripomoček"]
    assert "equipment" not in body


def test_route_without_gear_returns_null(client, regular_user, sample_mountain):
    _, headers = regular_user
    created = _create(client, headers, {**summer_route_payload(sample_mountain.id), "gear": {"note": "  "}})

    assert created["gear"] is None
    assert created["basic_gear"]


def test_basic_gear_depends_on_route_type(client, regular_user, sample_mountain):
    _, headers = regular_user
    created = _create(client, headers, ski_route_payload(sample_mountain.id))

    assert "Lavinska žolna" in created["basic_gear"]
    assert "Plezalni pas" not in created["basic_gear"]


@pytest.mark.parametrize(
    "gear",
    [
        {"rope_length_m": -1},
        {"rope_length_m": 5},
        {"rope_length_m": 500},
        {"needs_cams": "morda"},
        {"protection": "nekaj"},
        {"needs_ice_screws": True},  # ni za poletno plezanje
        {"needs_crampons_axe": True},  # samo za turno smuko
    ],
)
def test_invalid_gear_is_rejected(client, regular_user, sample_mountain, gear):
    _, headers = regular_user
    resp = client.post(
        "/routes", json={**summer_route_payload(sample_mountain.id), "gear": gear}, headers=headers
    )
    assert resp.status_code == 422, resp.text


def test_ski_route_rejects_climbing_gear(client, regular_user, sample_mountain):
    _, headers = regular_user
    resp = client.post(
        "/routes", json={**ski_route_payload(sample_mountain.id), "gear": {"needs_quickdraws": True}}, headers=headers
    )
    assert resp.status_code == 422
    assert "needs_quickdraws" in resp.json()["detail"]


def test_update_replaces_and_removes_gear(client, regular_user, sample_mountain, db_session):
    _, headers = regular_user
    payload = summer_route_payload(sample_mountain.id)
    created = _create(client, headers, {**payload, "gear": ROCK_GEAR})

    updated = client.put(
        f"/routes/{created['id']}", json={**payload, "gear": {"needs_slings": True}}, headers=headers
    ).json()
    assert updated["gear"]["needs_slings"] is True
    assert updated["gear"]["needs_cams"] is False
    assert updated["gear"]["rope_length_m"] is None

    cleared = client.put(f"/routes/{created['id']}", json=payload, headers=headers).json()
    assert cleared["gear"] is None
    assert db_session.get(models.RouteGear, created["id"]) is None


@pytest.mark.parametrize("editor", ["owner", "admin"])
def test_edit_of_gear_requires_new_verification(client, regular_user, admin_user, sample_mountain, editor):
    _, owner = regular_user
    _, admin = admin_user
    payload = summer_route_payload(sample_mountain.id)
    created = _create(client, owner, payload)
    verified = client.put(f"/routes/{created['id']}/verify", headers=admin)
    assert verified.json()["verified"] is True

    headers = owner if editor == "owner" else admin
    resp = client.put(f"/routes/{created['id']}", json={**payload, "gear": ROCK_GEAR}, headers=headers)

    assert resp.status_code == 200, resp.text
    assert resp.json()["verified"] is False
    assert resp.json()["gear"]["rope_length_m"] == 50


def test_other_user_cannot_change_gear(client, regular_user, other_user, sample_mountain):
    _, owner = regular_user
    _, stranger = other_user
    payload = summer_route_payload(sample_mountain.id)
    created = _create(client, owner, {**payload, "gear": ROCK_GEAR})

    resp = client.put(f"/routes/{created['id']}", json=payload, headers=stranger)

    assert resp.status_code == 403
    assert client.get(f"/routes/{created['id']}").json()["gear"]["needs_cams"] is True


def test_deleting_route_deletes_gear(client, regular_user, admin_user, sample_mountain, db_session):
    _, owner = regular_user
    _, admin = admin_user
    created = _create(client, owner, {**summer_route_payload(sample_mountain.id), "gear": ROCK_GEAR})

    assert client.delete(f"/routes/{created['id']}", headers=admin).status_code == 204
    db_session.expire_all()
    assert db_session.get(models.RouteGear, created["id"]) is None


def test_seed_gear_matches_rules_and_does_not_overwrite(db_session):
    """Testni podatki morajo ustrezati pravilom, ki veljajo tudi za uporabnike."""
    from src.schemas import RouteGearData
    from src.services import routes_service

    types = {r["id"]: r["route_type"] for r in dev_router.ROUTES_SEED}
    assert set(dev_router.GEAR_SEED) == set(types)
    for route_id, fields in dev_router.GEAR_SEED.items():
        gear = RouteGearData(**fields)
        entered = set(gear.model_dump(exclude_defaults=True))
        allowed = routes_service.GEAR_FIELDS_BY_TYPE[models.RouteType(types[route_id])]
        assert entered <= allowed, route_id

    dev_router.seed_all(db_session)
    route_id = "triglav-slovenska"
    db_session.get(models.RouteGear, route_id).rope_length_m = 30
    db_session.delete(db_session.get(models.RouteGear, "krn-smuk"))
    db_session.commit()

    assert dev_router.seed_gear_only(db_session) == {"route_gear": 1}
    assert db_session.get(models.RouteGear, route_id).rope_length_m == 30


def test_rope_length_zero_means_not_needed_and_is_stored(client, regular_user, sample_mountain):
    _, headers = regular_user
    created = _create(
        client, headers, {**ski_route_payload(sample_mountain.id), "gear": {"rope_length_m": 0}}
    )
    assert created["gear"]["rope_length_m"] == 0
