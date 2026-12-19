"""Testi rezervacij: cena, prosta ležišča, omejitve datumov, lastništvo, preklic."""

import uuid
from datetime import date, timedelta
from decimal import Decimal
from threading import Barrier, Thread

import pytest

from src import models
from src.database import SessionLocal
from src.schemas import ReservationCreate
from src.services import reservations_service

TODAY = reservations_service.today_local()


@pytest.fixture()
def make_hut(db_session):
    def _make(**changes):
        values = dict(
            id=str(uuid.uuid4()),
            name="Koča",
            description="Opis",
            elevation_m=1500,
            capacity=10,
            price_per_night=Decimal("25.50"),
        )
        values.update(changes)
        hut = models.Hut(**values)
        db_session.add(hut)
        db_session.commit()
        return hut

    return _make


def _book(client, hut_id, headers, start=10, nights=2, guests=2, **extra):
    check_in = TODAY + timedelta(days=start)
    return client.post(
        f"/huts/{hut_id}/reservations",
        json={
            "check_in": str(check_in),
            "check_out": str(check_in + timedelta(days=nights)),
            "guests": guests,
            **extra,
        },
        headers=headers,
    )


def _free(client, hut_id, start, days=1):
    first = TODAY + timedelta(days=start)
    resp = client.get(
        f"/huts/{hut_id}/availability",
        params={"from": str(first), "to": str(first + timedelta(days=days - 1))},
    )
    assert resp.status_code == 200, resp.text
    return [day["free_beds"] for day in resp.json()["days"]]


def test_price_is_computed_on_the_server_and_kept(client, db_session, make_hut, regular_user):
    user_id, headers = regular_user
    hut = make_hut()

    resp = _book(client, hut.id, headers, nights=3, guests=2, total_price=1, note="  Pozen prihod ")
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["nights"] == 3
    assert body["price_per_night"] == 25.5
    assert body["total_price"] == 153.0
    assert body["status"] == "confirmed"
    assert body["code"].startswith("AV-")
    assert body["hut_name"] == "Koča"
    assert body["user_id"] == user_id
    assert body["note"] == "Pozen prihod"
    assert body["can_cancel"] is True

    hut.price_per_night = Decimal("99")
    db_session.commit()
    again = client.get(f"/reservations/{body['id']}", headers=headers).json()
    assert again["total_price"] == 153.0


def test_departure_day_is_not_occupied(client, make_hut, regular_user, other_user):
    hut = make_hut(capacity=4)
    _, headers = regular_user
    _, other_headers = other_user

    assert _book(client, hut.id, headers, start=10, nights=2, guests=4).status_code == 201
    assert _free(client, hut.id, 9, days=4) == [4, 0, 0, 4]
    # Nova skupina lahko pride na dan odhoda prejšnje.
    assert _book(client, hut.id, other_headers, start=12, nights=1, guests=4).status_code == 201


def test_cannot_book_more_beds_than_free(client, make_hut, regular_user, other_user):
    hut = make_hut(capacity=5)
    _, headers = regular_user
    _, other_headers = other_user
    assert _book(client, hut.id, headers, guests=3).status_code == 201

    resp = _book(client, hut.id, other_headers, start=11, guests=3)
    assert resp.status_code == 409
    assert _book(client, hut.id, other_headers, start=11, guests=2).status_code == 201
    assert _free(client, hut.id, 11) == [0]


def test_same_user_cannot_overlap_own_reservation(client, make_hut, regular_user):
    hut = make_hut()
    _, headers = regular_user
    assert _book(client, hut.id, headers).status_code == 201
    assert _book(client, hut.id, headers).status_code == 409
    assert _book(client, hut.id, headers, start=12).status_code == 201
    other_hut = make_hut()
    assert _book(client, other_hut.id, headers).status_code == 201


@pytest.mark.parametrize(
    "kwargs",
    [
        {"start": -1},
        {"nights": 0},
        {"nights": -2},
        {"nights": reservations_service.MAX_NIGHTS + 1},
        {"start": reservations_service.MAX_ADVANCE_DAYS + 1},
        {"guests": 0},
        {"guests": reservations_service.MAX_GUESTS + 1},
    ],
)
def test_invalid_reservation_is_rejected(client, make_hut, regular_user, kwargs):
    hut = make_hut(capacity=100)
    _, headers = regular_user
    assert _book(client, hut.id, headers, **kwargs).status_code == 422


def test_limits_are_inclusive(client, make_hut, regular_user):
    hut = make_hut(capacity=100)
    _, headers = regular_user
    resp = _book(client, hut.id, headers, start=0, nights=reservations_service.MAX_NIGHTS, guests=10)
    assert resp.status_code == 201, resp.text
    resp = _book(client, hut.id, headers, start=reservations_service.MAX_ADVANCE_DAYS, nights=1)
    assert resp.status_code == 201, resp.text


def test_guests_limited_by_small_capacity(client, make_hut, regular_user):
    hut = make_hut(capacity=3)
    _, headers = regular_user
    assert _book(client, hut.id, headers, guests=4).status_code == 422


@pytest.mark.parametrize(
    "start, end, day, expected",
    [
        (None, None, date(2027, 1, 5), True),
        (6, 9, date(2027, 6, 1), True),
        (6, 9, date(2027, 9, 30), True),
        (6, 9, date(2027, 10, 1), False),
        (12, 4, date(2027, 1, 15), True),
        (12, 4, date(2027, 12, 1), True),
        (12, 4, date(2027, 5, 1), False),
    ],
)
def test_season(start, end, day, expected):
    hut = models.Hut(open_from_month=start, open_to_month=end)
    assert reservations_service.is_open(hut, day) is expected


def test_closed_hut_cannot_be_booked(client, make_hut, regular_user):
    closed_month = (TODAY + timedelta(days=40)).month
    month = closed_month % 12 + 1  # sezona je samo mesec po izbranem
    hut = make_hut(open_from_month=month, open_to_month=month)
    _, headers = regular_user

    assert _book(client, hut.id, headers, start=40, nights=1).status_code == 422
    day = TODAY + timedelta(days=40)
    days = client.get(
        f"/huts/{hut.id}/availability", params={"from": str(day), "to": str(day)}
    ).json()["days"]
    assert days == [{"date": str(day), "open": False, "free_beds": 10}]


def test_availability_defaults_and_limits(client, make_hut):
    hut = make_hut()
    body = client.get(f"/huts/{hut.id}/availability").json()
    assert body["today"] == str(TODAY)
    assert body["days"][0]["date"] == str(TODAY)
    last = TODAY + timedelta(
        days=reservations_service.MAX_ADVANCE_DAYS + reservations_service.MAX_NIGHTS
    )
    assert body["days"][-1]["date"] == str(last)
    assert body["max_guests"] == 10

    url = f"/huts/{hut.id}/availability"
    assert client.get(url, params={"from": "2027-02-02", "to": "2027-02-01"}).status_code == 422
    assert client.get(url, params={"from": "2027-01-01", "to": "2029-01-01"}).status_code == 422
    assert client.get("/huts/ne-obstaja/availability").status_code == 404


def test_login_required_and_hut_must_exist(client, make_hut, regular_user):
    hut = make_hut()
    _, headers = regular_user
    assert _book(client, hut.id, headers=None).status_code == 401
    assert _book(client, "ne-obstaja", headers).status_code == 404
    assert client.get("/reservations/mine").status_code == 401
    assert client.get("/reservations/nekaj").status_code == 401
    assert client.put("/reservations/nekaj/cancel").status_code == 401
    assert client.get("/reservations/nekaj", headers=headers).status_code == 404


def test_only_owner_or_admin_sees_and_cancels(
    client, make_hut, regular_user, other_user, admin_user
):
    hut = make_hut()
    _, headers = regular_user
    _, other_headers = other_user
    _, admin_headers = admin_user
    reservation_id = _book(client, hut.id, headers).json()["id"]

    url = f"/reservations/{reservation_id}"
    assert client.get(url, headers=other_headers).status_code == 403
    assert client.put(f"{url}/cancel", headers=other_headers).status_code == 403
    assert client.get(url, headers=admin_headers).status_code == 200

    mine = client.get("/reservations/mine", headers=headers).json()
    assert [r["id"] for r in mine] == [reservation_id]
    assert client.get("/reservations/mine", headers=other_headers).json() == []

    hut_url = f"/huts/{hut.id}/reservations"
    assert client.get(hut_url).status_code == 401
    assert client.get(hut_url, headers=headers).status_code == 403
    assert [r["id"] for r in client.get(hut_url, headers=admin_headers).json()] == [reservation_id]


def test_cancel_frees_beds(client, make_hut, regular_user):
    hut = make_hut(capacity=2)
    _, headers = regular_user
    reservation_id = _book(client, hut.id, headers, guests=2).json()["id"]
    assert _free(client, hut.id, 10) == [0]

    resp = client.put(f"/reservations/{reservation_id}/cancel", headers=headers)
    assert resp.status_code == 200, resp.text
    assert resp.json()["status"] == "cancelled"
    assert resp.json()["cancelled_at"] is not None
    assert resp.json()["can_cancel"] is False
    assert _free(client, hut.id, 10) == [2]

    # Ponoven preklic ni mogoč, isti termin pa se da spet rezervirati.
    assert client.put(f"/reservations/{reservation_id}/cancel", headers=headers).status_code == 409
    assert _book(client, hut.id, headers, guests=2).status_code == 201


def test_cannot_cancel_on_arrival_day_but_admin_can(client, make_hut, regular_user, admin_user):
    hut = make_hut()
    _, headers = regular_user
    _, admin_headers = admin_user
    created = _book(client, hut.id, headers, start=0).json()
    assert created["can_cancel"] is False

    url = f"/reservations/{created['id']}/cancel"
    assert client.put(url, headers=headers).status_code == 409
    assert client.put(url, headers=admin_headers).status_code == 200


def test_deleting_user_removes_reservations(client, db_session, make_hut, regular_user):
    hut = make_hut()
    user_id, headers = regular_user
    assert _book(client, hut.id, headers).status_code == 201

    assert client.delete(f"/users/{user_id}", headers=headers).status_code == 204
    assert db_session.query(models.Reservation).count() == 0


def test_two_simultaneous_bookings_cannot_overbook():
    """
    Prave vzporedne povezave (ne testna transakcija): dva uporabnika hkrati
    rezervirata zadnje ležišče - uspeti mora natanko en.
    """
    suffix = uuid.uuid4().hex[:8]
    hut_id = f"race-{suffix}"
    user_ids = [f"race-user-{suffix}-{i}" for i in range(2)]
    with SessionLocal() as db:
        db.add(
            models.Hut(
                id=hut_id, name="Race", description="x", elevation_m=1, capacity=1,
                price_per_night=Decimal("10"),
            )
        )
        for user_id in user_ids:
            db.add(
                models.User(
                    id=user_id, username=user_id, email=f"{user_id}@example.com",
                    password_hash="x", role="uporabnik",
                )
            )
        db.commit()

    request = ReservationCreate(
        check_in=TODAY + timedelta(days=3), check_out=TODAY + timedelta(days=4), guests=1
    )
    barrier = Barrier(2)
    results: list[int] = []

    def book(user_id):
        with SessionLocal() as db:
            user = db.get(models.User, user_id)
            barrier.wait(timeout=10)
            try:
                reservations_service.create_reservation(db, hut_id, user, request)
                results.append(201)
            except Exception as error:  # noqa: BLE001 - rezultat preverimo spodaj
                results.append(getattr(error, "status_code", 500))

    try:
        for _ in range(5):
            threads = [Thread(target=book, args=(user_id,)) for user_id in user_ids]
            for thread in threads:
                thread.start()
            for thread in threads:
                thread.join(timeout=20)
            assert sorted(results) == [201, 409]

            results.clear()
            barrier.reset()
            with SessionLocal() as db:
                db.query(models.Reservation).filter_by(hut_id=hut_id).delete()
                db.commit()
    finally:
        with SessionLocal() as db:
            db.query(models.Reservation).filter_by(hut_id=hut_id).delete()
            db.query(models.Hut).filter_by(id=hut_id).delete()
            db.query(models.User).filter(models.User.id.in_(user_ids)).delete()
            db.commit()
