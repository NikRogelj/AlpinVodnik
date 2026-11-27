"""
Namenski avtorizacijski testi: preverjajo lastništvo (created_by) in vloge
(admin) NEPOSREDNO prek klicev na API (ne le prek UI), kot zahteva rubrika
("Roles and ownership enforced and shown by calling the API directly").
"""

from tests.helpers import summer_route_payload


def test_other_user_cannot_update_someone_elses_route(
    client, regular_user, other_user, sample_mountain
):
    _, owner_headers = regular_user
    _, intruder_headers = other_user
    created = client.post(
        "/routes", json=summer_route_payload(sample_mountain.id), headers=owner_headers
    ).json()

    payload = summer_route_payload(sample_mountain.id, name="Vdor")
    resp = client.put(f"/routes/{created['id']}", json=payload, headers=intruder_headers)
    assert resp.status_code == 403


def test_other_user_cannot_delete_someone_elses_route(
    client, regular_user, other_user, sample_mountain
):
    _, owner_headers = regular_user
    _, intruder_headers = other_user
    created = client.post(
        "/routes", json=summer_route_payload(sample_mountain.id), headers=owner_headers
    ).json()

    resp = client.delete(f"/routes/{created['id']}", headers=intruder_headers)
    assert resp.status_code == 403

    # Smer je dejansko še tam - zavrnitev je bila resnična, ne le napačen odziv.
    assert client.get(f"/routes/{created['id']}").status_code == 200


def test_owner_can_update_own_route(client, regular_user, sample_mountain):
    _, headers = regular_user
    created = client.post(
        "/routes", json=summer_route_payload(sample_mountain.id), headers=headers
    ).json()

    payload = summer_route_payload(sample_mountain.id, name="Posodobljeno ime")
    resp = client.put(f"/routes/{created['id']}", json=payload, headers=headers)
    assert resp.status_code == 200
    assert resp.json()["name"] == "Posodobljeno ime"


def test_admin_can_update_any_route(client, regular_user, admin_user, sample_mountain):
    _, owner_headers = regular_user
    _, admin_headers = admin_user
    created = client.post(
        "/routes", json=summer_route_payload(sample_mountain.id), headers=owner_headers
    ).json()

    payload = summer_route_payload(sample_mountain.id, name="Admin je popravil")
    resp = client.put(f"/routes/{created['id']}", json=payload, headers=admin_headers)
    assert resp.status_code == 200


def test_owner_cannot_delete_once_route_is_verified_only_admin_can(
    client, regular_user, admin_user, sample_mountain
):
    _, owner_headers = regular_user
    _, admin_headers = admin_user
    created = client.post(
        "/routes", json=summer_route_payload(sample_mountain.id), headers=owner_headers
    ).json()
    client.put(f"/routes/{created['id']}/verify", headers=admin_headers)

    owner_delete = client.delete(f"/routes/{created['id']}", headers=owner_headers)
    assert owner_delete.status_code == 403

    admin_delete = client.delete(f"/routes/{created['id']}", headers=admin_headers)
    assert admin_delete.status_code == 204


def test_owner_can_delete_own_unverified_route(client, regular_user, sample_mountain):
    _, headers = regular_user
    created = client.post(
        "/routes", json=summer_route_payload(sample_mountain.id), headers=headers
    ).json()

    resp = client.delete(f"/routes/{created['id']}", headers=headers)
    assert resp.status_code == 204
    assert client.get(f"/routes/{created['id']}").status_code == 404


def test_user_cannot_update_someone_elses_profile(client, regular_user, other_user):
    victim_id, _victim_headers = other_user
    _, attacker_headers = regular_user

    resp = client.put(
        f"/users/{victim_id}", json={"username": "prevzeto"}, headers=attacker_headers
    )
    assert resp.status_code == 403


def test_admin_can_update_someone_elses_profile(client, regular_user, admin_user):
    user_id, _ = regular_user
    _, admin_headers = admin_user

    resp = client.put(
        f"/users/{user_id}", json={"username": "admin-je-popravil"}, headers=admin_headers
    )
    assert resp.status_code == 200


def test_user_cannot_delete_someone_elses_account(client, regular_user, other_user):
    victim_id, _victim_headers = other_user
    _, attacker_headers = regular_user

    resp = client.delete(f"/users/{victim_id}", headers=attacker_headers)
    assert resp.status_code == 403


def test_non_admin_cannot_access_unverified_routes_listing(client, regular_user, sample_mountain):
    """GET /routes/unverified je admin-only (uporablja se za moderacijo)."""
    _, headers = regular_user
    client.post("/routes", json=summer_route_payload(sample_mountain.id), headers=headers)

    resp = client.get("/routes/unverified", headers=headers)
    assert resp.status_code == 403


def test_admin_sees_unverified_routes_listing(client, regular_user, admin_user, sample_mountain):
    _, user_headers = regular_user
    _, admin_headers = admin_user
    created = client.post(
        "/routes", json=summer_route_payload(sample_mountain.id), headers=user_headers
    ).json()

    resp = client.get("/routes/unverified", headers=admin_headers)
    assert resp.status_code == 200
    assert created["id"] in [r["id"] for r in resp.json()]
