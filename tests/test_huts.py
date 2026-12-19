"""Testi za koče: javno branje, urejanje samo za admina, brisanje z rezervacijami."""

from datetime import timedelta

import pytest

from src.services import reservations_service

HUT = {
    "name": "Testna koča",
    "description": "Koča za teste.",
    "mountain_group": "Julijske Alpe",
    "elevation_m": 1800,
    "latitude": 46.4,
    "longitude": 13.8,
    "capacity": 20,
    "price_per_night": 25.5,
    "has_food": True,
}


def _create(client, headers, **changes):
    resp = client.post("/huts", json={**HUT, **changes}, headers=headers)
    assert resp.status_code == 201, resp.text
    return resp.json()


def test_admin_creates_hut_and_everyone_can_read_it(client, admin_user):
    _, headers = admin_user
    hut = _create(client, headers)
    assert hut["price_per_night"] == 25.5
    assert hut["has_food"] is True
    assert hut["has_wifi"] is False

    assert client.get(f"/huts/{hut['id']}").json()["name"] == "Testna koča"
    assert [h["id"] for h in client.get("/huts").json()] == [hut["id"]]


def test_list_filters_by_name_group_and_mountain(client, admin_user, sample_mountain):
    _, headers = admin_user
    near = _create(client, headers, name="Koča pod goro", mountain_id=sample_mountain.id)
    _create(client, headers, name="Druga", mountain_group="Karavanke")

    def names(**params):
        return [h["name"] for h in client.get("/huts", params=params).json()]

    assert names(q="pod gor") == ["Koča pod goro"]
    assert names(q="karav") == ["Druga"]
    assert names(mountain_id=sample_mountain.id) == [near["name"]]


def test_only_admin_may_change_huts(client, admin_user, regular_user):
    _, admin_headers = admin_user
    _, user_headers = regular_user
    hut = _create(client, admin_headers)

    assert client.post("/huts", json=HUT).status_code == 401
    assert client.post("/huts", json=HUT, headers=user_headers).status_code == 403
    assert client.put(f"/huts/{hut['id']}", json=HUT).status_code == 401
    assert client.put(f"/huts/{hut['id']}", json=HUT, headers=user_headers).status_code == 403
    assert client.delete(f"/huts/{hut['id']}").status_code == 401
    assert client.delete(f"/huts/{hut['id']}", headers=user_headers).status_code == 403


@pytest.mark.parametrize(
    "changes",
    [
        {"name": ""},
        {"capacity": 0},
        {"price_per_night": -1},
        {"open_from_month": 6},
        {"open_from_month": 0, "open_to_month": 5},
        {"latitude": 120},
        {"website": "javascript:alert(1)"},
        {"mountain_id": "ne-obstaja"},
    ],
)
def test_invalid_hut_is_rejected(client, admin_user, changes):
    _, headers = admin_user
    assert client.post("/huts", json={**HUT, **changes}, headers=headers).status_code == 422


def test_update_and_delete(client, admin_user):
    _, headers = admin_user
    hut = _create(client, headers)

    resp = client.put(
        f"/huts/{hut['id']}", json={**HUT, "name": "Novo ime", "phone": "  "}, headers=headers
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["name"] == "Novo ime"
    assert resp.json()["phone"] is None

    assert client.delete(f"/huts/{hut['id']}", headers=headers).status_code == 204
    assert client.get(f"/huts/{hut['id']}").status_code == 404


def test_hut_with_reservations_cannot_be_deleted_or_shrunk(client, admin_user, regular_user):
    _, admin_headers = admin_user
    _, user_headers = regular_user
    hut = _create(client, admin_headers)
    check_in = reservations_service.today_local() + timedelta(days=5)
    resp = client.post(
        f"/huts/{hut['id']}/reservations",
        json={
            "check_in": str(check_in),
            "check_out": str(check_in + timedelta(days=1)),
            "guests": 8,
        },
        headers=user_headers,
    )
    assert resp.status_code == 201, resp.text

    assert client.delete(f"/huts/{hut['id']}", headers=admin_headers).status_code == 409
    resp = client.put(f"/huts/{hut['id']}", json={**HUT, "capacity": 7}, headers=admin_headers)
    assert resp.status_code == 409
    resp = client.put(f"/huts/{hut['id']}", json={**HUT, "capacity": 8}, headers=admin_headers)
    assert resp.status_code == 200
