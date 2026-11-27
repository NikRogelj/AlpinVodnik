"""
Integracijski testi za /routes: ustvarjanje, validacija ocen glede na
route_type (chk_season_grades), vidnost neperverjenih smeri, potrjevanje,
priljubljene.
"""

from tests.helpers import ski_route_payload, summer_route_payload


def test_create_route_requires_authentication(client, sample_mountain):
    resp = client.post("/routes", json=summer_route_payload(sample_mountain.id))
    assert resp.status_code == 401


def test_create_route_success_is_unverified_by_default(client, regular_user, sample_mountain):
    _, headers = regular_user
    resp = client.post(
        "/routes", json=summer_route_payload(sample_mountain.id), headers=headers
    )
    assert resp.status_code == 201
    body = resp.json()
    assert body["name"] == "Severna smer"
    assert body["verified"] is False


def test_create_route_missing_required_grade_returns_422(client, regular_user, sample_mountain):
    _, headers = regular_user
    payload = summer_route_payload(sample_mountain.id)
    payload["climbing_difficulty"] = None
    resp = client.post("/routes", json=payload, headers=headers)
    assert resp.status_code == 422


def test_create_route_with_unknown_grade_value_returns_422(client, regular_user, sample_mountain):
    _, headers = regular_user
    payload = summer_route_payload(sample_mountain.id)
    payload["climbing_difficulty"] = "99z"  # ni na FRENCH_SCALE
    resp = client.post("/routes", json=payload, headers=headers)
    assert resp.status_code == 422


def test_create_route_with_irrelevant_grade_field_returns_422(client, regular_user, sample_mountain):
    """summer_climbing ne sme imeti nastavljenega winter_grade (ocene vrst se ne smejo mešati)."""
    _, headers = regular_user
    payload = summer_route_payload(sample_mountain.id)
    payload["winter_grade"] = "M4"
    resp = client.post("/routes", json=payload, headers=headers)
    assert resp.status_code == 422


def test_create_route_for_unknown_mountain_returns_404(client, regular_user):
    _, headers = regular_user
    resp = client.post(
        "/routes", json=summer_route_payload("does-not-exist"), headers=headers
    )
    assert resp.status_code == 404


def test_create_ski_route_requires_all_three_grade_fields(client, regular_user, sample_mountain):
    """ski_mountainering ima tri obvezne ocene (ski_grade, avarge_slope, max_slope) - manjka ena."""
    _, headers = regular_user
    payload = ski_route_payload(sample_mountain.id)
    payload["max_slope"] = None
    resp = client.post("/routes", json=payload, headers=headers)
    assert resp.status_code == 422


def test_create_ski_route_success(client, regular_user, sample_mountain):
    _, headers = regular_user
    resp = client.post(
        "/routes", json=ski_route_payload(sample_mountain.id), headers=headers
    )
    assert resp.status_code == 201


def test_unverified_route_hidden_from_public_list(client, regular_user, sample_mountain):
    _, headers = regular_user
    created = client.post(
        "/routes", json=summer_route_payload(sample_mountain.id), headers=headers
    ).json()

    listing = client.get("/routes")
    assert created["id"] not in [r["id"] for r in listing.json()["items"]]


def test_unverified_route_still_visible_by_direct_id(client, regular_user, sample_mountain):
    _, headers = regular_user
    created = client.post(
        "/routes", json=summer_route_payload(sample_mountain.id), headers=headers
    ).json()

    detail = client.get(f"/routes/{created['id']}")
    assert detail.status_code == 200
    assert detail.json()["verified"] is False


def test_get_route_not_found_returns_404(client):
    resp = client.get("/routes/does-not-exist")
    assert resp.status_code == 404


def test_verify_route_requires_admin_role(client, regular_user, sample_mountain):
    _, headers = regular_user
    created = client.post(
        "/routes", json=summer_route_payload(sample_mountain.id), headers=headers
    ).json()

    resp = client.put(f"/routes/{created['id']}/verify", headers=headers)
    assert resp.status_code == 403


def test_verified_route_appears_in_public_list(client, regular_user, admin_user, sample_mountain):
    _, user_headers = regular_user
    _, admin_headers = admin_user
    created = client.post(
        "/routes", json=summer_route_payload(sample_mountain.id), headers=user_headers
    ).json()

    verify_resp = client.put(f"/routes/{created['id']}/verify", headers=admin_headers)
    assert verify_resp.status_code == 200
    assert verify_resp.json()["verified"] is True

    listing = client.get("/routes")
    assert created["id"] in [r["id"] for r in listing.json()["items"]]


def test_updating_a_verified_route_resets_verified_to_false(
    client, regular_user, admin_user, sample_mountain
):
    _, user_headers = regular_user
    _, admin_headers = admin_user
    created = client.post(
        "/routes", json=summer_route_payload(sample_mountain.id), headers=user_headers
    ).json()
    client.put(f"/routes/{created['id']}/verify", headers=admin_headers)

    update_payload = summer_route_payload(sample_mountain.id, name="Spremenjeno ime")
    updated = client.put(
        f"/routes/{created['id']}", json=update_payload, headers=user_headers
    )
    assert updated.status_code == 200
    assert updated.json()["verified"] is False


def test_like_then_unlike_route(client, regular_user, admin_user, sample_mountain):
    _, user_headers = regular_user
    _, admin_headers = admin_user
    created = client.post(
        "/routes", json=summer_route_payload(sample_mountain.id), headers=user_headers
    ).json()
    client.put(f"/routes/{created['id']}/verify", headers=admin_headers)

    like_resp = client.post(f"/routes/{created['id']}/like", headers=user_headers)
    assert like_resp.status_code == 204
    liked = client.get("/routes/liked", headers=user_headers).json()
    assert created["id"] in [r["id"] for r in liked]

    unlike_resp = client.delete(f"/routes/{created['id']}/like", headers=user_headers)
    assert unlike_resp.status_code == 204
    liked_after = client.get("/routes/liked", headers=user_headers).json()
    assert created["id"] not in [r["id"] for r in liked_after]


def test_like_route_is_idempotent(client, regular_user, admin_user, sample_mountain):
    _, user_headers = regular_user
    _, admin_headers = admin_user
    created = client.post(
        "/routes", json=summer_route_payload(sample_mountain.id), headers=user_headers
    ).json()
    client.put(f"/routes/{created['id']}/verify", headers=admin_headers)

    assert client.post(f"/routes/{created['id']}/like", headers=user_headers).status_code == 204
    assert client.post(f"/routes/{created['id']}/like", headers=user_headers).status_code == 204

    liked = client.get("/routes/liked", headers=user_headers).json()
    assert [r["id"] for r in liked].count(created["id"]) == 1


def test_my_routes_includes_unverified_own_routes(client, regular_user, sample_mountain):
    _, headers = regular_user
    created = client.post(
        "/routes", json=summer_route_payload(sample_mountain.id), headers=headers
    ).json()

    mine = client.get("/routes/mine", headers=headers)
    assert mine.status_code == 200
    assert created["id"] in [r["id"] for r in mine.json()]


def test_routes_pagination_respects_limit(client, regular_user, admin_user, sample_mountain):
    _, user_headers = regular_user
    _, admin_headers = admin_user
    for i in range(3):
        created = client.post(
            "/routes",
            json=summer_route_payload(sample_mountain.id, name=f"Smer {i}"),
            headers=user_headers,
        ).json()
        client.put(f"/routes/{created['id']}/verify", headers=admin_headers)

    page = client.get("/routes", params={"limit": 2, "offset": 0})
    assert page.status_code == 200
    body = page.json()
    assert len(body["items"]) == 2
    assert body["total"] >= 3
    assert body["limit"] == 2
    assert body["offset"] == 0
