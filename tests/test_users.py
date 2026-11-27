"""Integracijski testi za /users - registracija, prijava, profil."""


def test_signup_creates_user_with_default_role(client):
    resp = client.post(
        "/users/signup",
        json={"username": "janez123", "email": "janez@example.com", "password": "geslo1234"},
    )
    assert resp.status_code == 201
    body = resp.json()
    assert body["username"] == "janez123"
    assert body["role"] == "uporabnik"
    assert "password" not in body
    assert "password_hash" not in body


def test_signup_duplicate_email_is_rejected(client):
    payload = {"username": "ana1", "email": "ana@example.com", "password": "geslo1234"}
    first = client.post("/users/signup", json=payload)
    assert first.status_code == 201

    duplicate = client.post("/users/signup", json={**payload, "username": "ana2"})
    assert duplicate.status_code == 400


def test_signup_duplicate_username_is_rejected(client):
    payload = {"username": "tomaz1", "email": "tomaz1@example.com", "password": "geslo1234"}
    first = client.post("/users/signup", json=payload)
    assert first.status_code == 201

    duplicate = client.post(
        "/users/signup",
        json={**payload, "email": "drug-email@example.com"},
    )
    assert duplicate.status_code == 400


def test_login_success_returns_bearer_token(client):
    client.post(
        "/users/signup",
        json={"username": "marko1", "email": "marko@example.com", "password": "geslo1234"},
    )
    resp = client.post(
        "/users/login", data={"username": "marko@example.com", "password": "geslo1234"}
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]


def test_login_with_wrong_password_is_rejected(client):
    client.post(
        "/users/signup",
        json={"username": "petra1", "email": "petra@example.com", "password": "geslo1234"},
    )
    resp = client.post(
        "/users/login", data={"username": "petra@example.com", "password": "napacno-geslo"}
    )
    assert resp.status_code == 401


def test_login_with_unknown_email_is_rejected(client):
    resp = client.post(
        "/users/login", data={"username": "ne-obstaja@example.com", "password": "karkoli123"}
    )
    assert resp.status_code == 401


def test_me_requires_authentication(client):
    resp = client.get("/users/me")
    assert resp.status_code == 401


def test_me_with_invalid_token_is_rejected(client):
    resp = client.get("/users/me", headers={"Authorization": "Bearer totally-not-a-jwt"})
    assert resp.status_code == 401


def test_me_returns_current_user(client, regular_user):
    user_id, headers = regular_user
    resp = client.get("/users/me", headers=headers)
    assert resp.status_code == 200
    assert resp.json()["id"] == user_id


def test_list_users_requires_admin_role(client, regular_user):
    _, headers = regular_user
    resp = client.get("/users", headers=headers)
    assert resp.status_code == 403


def test_list_users_allowed_for_admin(client, admin_user):
    _, headers = admin_user
    resp = client.get("/users", headers=headers)
    assert resp.status_code == 200
    assert isinstance(resp.json(), list)


def test_update_profile_requires_at_least_one_field(client, regular_user):
    user_id, headers = regular_user
    resp = client.put(f"/users/{user_id}", json={}, headers=headers)
    assert resp.status_code == 422


def test_update_profile_changes_username(client, regular_user):
    user_id, headers = regular_user
    resp = client.put(f"/users/{user_id}", json={"username": "novo-ime"}, headers=headers)
    assert resp.status_code == 200
    assert resp.json()["username"] == "novo-ime"


def test_password_change_requires_current_password(client, regular_user):
    user_id, headers = regular_user
    resp = client.put(
        f"/users/{user_id}/password",
        json={"new_password": "novogeslo123"},
        headers=headers,
    )
    assert resp.status_code == 401


def test_password_change_with_wrong_current_password_is_rejected(client, regular_user):
    user_id, headers = regular_user
    resp = client.put(
        f"/users/{user_id}/password",
        json={"current_password": "ni-pravo", "new_password": "novogeslo123"},
        headers=headers,
    )
    assert resp.status_code == 401


def test_password_change_with_correct_current_password_succeeds(client, make_user):
    user_id, headers = make_user(password="staro-geslo1")
    resp = client.put(
        f"/users/{user_id}/password",
        json={"current_password": "staro-geslo1", "new_password": "novo-geslo1"},
        headers=headers,
    )
    assert resp.status_code == 200


def test_delete_own_account(client, regular_user):
    user_id, headers = regular_user
    resp = client.delete(f"/users/{user_id}", headers=headers)
    assert resp.status_code == 204

    # Po brisanju tudi /me ne deluje več (uporabnik iz tokena ne obstaja).
    again = client.get("/users/me", headers=headers)
    assert again.status_code == 401
