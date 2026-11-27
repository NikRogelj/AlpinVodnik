"""Integracijski testi za /mountains - javno branje, admin-only pisanje."""

import uuid

from src.models import Mountain, Route


def test_list_mountains_is_public(client, sample_mountain):
    resp = client.get("/mountains")
    assert resp.status_code == 200
    ids = [m["id"] for m in resp.json()]
    assert sample_mountain.id in ids


def test_get_mountain_by_id(client, sample_mountain):
    resp = client.get(f"/mountains/{sample_mountain.id}")
    assert resp.status_code == 200
    assert resp.json()["name"] == sample_mountain.name


def test_get_mountain_not_found_returns_404(client):
    resp = client.get("/mountains/does-not-exist")
    assert resp.status_code == 404


def test_create_mountain_requires_authentication(client):
    resp = client.post("/mountains", json={"name": "Triglav", "elevation_m": 2864})
    assert resp.status_code == 401


def test_create_mountain_requires_admin_role(client, regular_user):
    _, headers = regular_user
    resp = client.post(
        "/mountains", json={"name": "Triglav", "elevation_m": 2864}, headers=headers
    )
    assert resp.status_code == 403


def test_admin_can_create_mountain(client, admin_user):
    _, headers = admin_user
    resp = client.post(
        "/mountains", json={"name": "Skuta", "elevation_m": 2532}, headers=headers
    )
    assert resp.status_code == 201
    assert resp.json()["name"] == "Skuta"


def test_create_mountain_rejects_negative_elevation(client, admin_user):
    _, headers = admin_user
    resp = client.post(
        "/mountains", json={"name": "Pod morjem", "elevation_m": -5}, headers=headers
    )
    assert resp.status_code == 422


def test_admin_can_update_mountain(client, admin_user, sample_mountain):
    _, headers = admin_user
    resp = client.put(
        f"/mountains/{sample_mountain.id}",
        json={"name": "Novo ime", "elevation_m": 2100},
        headers=headers,
    )
    assert resp.status_code == 200
    assert resp.json()["name"] == "Novo ime"


def test_delete_mountain_blocked_while_routes_exist(client, admin_user, sample_mountain, db_session):
    _, headers = admin_user
    route = Route(
        id=str(uuid.uuid4()),
        name="Testna smer",
        mountain_id=sample_mountain.id,
        route_type="summer_climbing",
        climbing_difficulty="4a",
        route_elevation_gain_m=500,
        estimated_time_min=120,
        route_description_url="http://example.com/desc.txt",
        approach_description="Opis dostopa.",
    )
    db_session.add(route)
    db_session.commit()

    resp = client.delete(f"/mountains/{sample_mountain.id}", headers=headers)
    assert resp.status_code == 409


def test_admin_can_delete_mountain_without_routes(client, admin_user, db_session):
    mountain = Mountain(id=str(uuid.uuid4()), name="Samostojna gora", elevation_m=1000)
    db_session.add(mountain)
    db_session.commit()

    _, headers = admin_user
    resp = client.delete(f"/mountains/{mountain.id}", headers=headers)
    assert resp.status_code == 204

    assert client.get(f"/mountains/{mountain.id}").status_code == 404
