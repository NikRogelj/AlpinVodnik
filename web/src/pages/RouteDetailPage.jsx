import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Heart } from "lucide-react";

import { fetchText } from "../api/client.js";
import {
  deleteRoute,
  getRoute,
  likeRoute,
  listLikedRoutes,
  unlikeRoute,
  verifyRoute,
} from "../api/routes.js";
import { ROUTE_TYPE_LABELS, routeDifficulty } from "../constants/routes.js";
import RouteImageGallery from "../components/RouteImageGallery.jsx";
import { useAuth } from "../context/AuthContext.jsx";

function Stat({ label, value }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className="rounded-lg bg-alpine-100 px-4 py-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-alpine-600">
        {label}
      </dt>
      <dd className="mt-1 text-lg font-semibold text-alpine-900">{value}</dd>
    </div>
  );
}

export default function RouteDetailPage() {
  const { routeId } = useParams();
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [route, setRoute] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const [fullDescription, setFullDescription] = useState("");
  const [isDescriptionLoading, setIsDescriptionLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState("");
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isTogglingLike, setIsTogglingLike] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    setError("");
    getRoute(routeId)
      .then((data) => {
        setRoute(data);
        setLikeCount(data.like_count || 0);
      })
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, [routeId]);

  useEffect(() => {
    if (!user) {
      setIsLiked(false);
      return;
    }
    listLikedRoutes(token)
      .then((liked) => setIsLiked(liked.some((r) => r.id === routeId)))
      .catch(() => setIsLiked(false));
  }, [user, token, routeId]);

  useEffect(() => {
    if (!route?.route_description_url) return;
    setIsDescriptionLoading(true);
    setFullDescription("");
    fetchText(route.route_description_url)
      .then(setFullDescription)
      .catch(() => setFullDescription(""))
      .finally(() => setIsDescriptionLoading(false));
  }, [route?.route_description_url]);

  if (isLoading) {
    return <p className="mx-auto max-w-4xl px-4 py-8 text-alpine-500">Nalaganje...</p>;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <Link
          to="/routes"
          className="inline-block rounded-md border border-alpine-100 bg-white px-3 py-1.5 text-sm font-medium text-alpine-600 shadow-sm hover:bg-alpine-50"
        >
          ← Nazaj na seznam poti
        </Link>
        <p className="mt-6 rounded-md bg-red-50 px-4 py-3 text-red-700">
          Napaka pri nalaganju podatkov: {error}
        </p>
      </div>
    );
  }

  if (!route) return null;

  const isOwner = user && user.id === route.created_by;
  const isAdmin = user && user.role === "admin";
  const canEdit = isOwner || isAdmin;
  const canDelete = isAdmin || (isOwner && !route.verified);
  const canConfirm = isAdmin && !route.verified;

  async function handleToggleLike() {
    if (!user || isTogglingLike) return;
    setIsTogglingLike(true);
    try {
      if (isLiked) {
        await unlikeRoute(route.id, token);
        setIsLiked(false);
        setLikeCount((c) => Math.max(0, c - 1));
      } else {
        await likeRoute(route.id, token);
        setIsLiked(true);
        setLikeCount((c) => c + 1);
      }
    } catch {
      // Tiho prezremo - stanje všečka ni kritično za delovanje strani.
    } finally {
      setIsTogglingLike(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Si prepričan, da želiš izbrisati pot "${route.name}"? Tega ni mogoče razveljaviti.`)) {
      return;
    }
    setIsDeleting(true);
    setDeleteError("");
    try {
      await deleteRoute(route.id, token);
      navigate(`/mountains/${route.mountain_id}`);
    } catch (err) {
      setDeleteError(err.message || "Brisanje ni uspelo.");
      setIsDeleting(false);
    }
  }

  async function handleVerify() {
    setIsVerifying(true);
    setVerifyError("");
    try {
      const updated = await verifyRoute(route.id, token);
      setRoute(updated);
    } catch (err) {
      setVerifyError(err.message || "Potrditev ni uspela.");
    } finally {
      setIsVerifying(false);
    }
  }

  const difficulty = routeDifficulty(route);
  const isSkiRoute = route.route_type === "ski_mountainering";
  const mandatoryEquipment = route.equipment.filter((e) => e.is_mandatory);
  const optionalEquipment = route.equipment.filter((e) => !e.is_mandatory);
  const hasParkingCoords =
    route.parking_latitude !== null &&
    route.parking_latitude !== undefined &&
    route.parking_longitude !== null &&
    route.parking_longitude !== undefined;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link
        to={`/mountains/${route.mountain_id}`}
        className="inline-block rounded-md border border-alpine-100 bg-white px-3 py-1.5 text-sm font-medium text-alpine-600 shadow-sm hover:bg-alpine-50"
      >
        ← Nazaj na goro
      </Link>

      <div className="mt-4 rounded-xl bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-alpine-900">{route.name}</h1>
        <div className="flex shrink-0 items-center gap-2">
          <span className="rounded-full bg-alpine-100 px-3 py-1 text-sm font-medium text-alpine-700">
            {ROUTE_TYPE_LABELS[route.route_type] || route.route_type}
          </span>
          <button
            type="button"
            onClick={handleToggleLike}
            disabled={!user || isTogglingLike}
            title={user ? (isLiked ? "Odstrani iz priljubljenih" : "Dodaj med priljubljene") : "Prijavi se za všečkanje"}
            className="flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-3 py-1 text-sm font-medium text-ink transition hover:bg-mist/60 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Heart
              size={16}
              strokeWidth={1.75}
              className={isLiked ? "fill-red-500 text-red-500" : "text-ink/50"}
            />
            {likeCount}
          </button>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        {route.requires_winter_gear && (
          <p className="inline-block rounded-md bg-amber-50 px-3 py-1 text-sm font-medium text-amber-700">
            Zahteva zimsko opremo
          </p>
        )}
        {!route.verified && (canEdit || canConfirm) && (
          <p className="inline-block rounded-md bg-amber-50 px-3 py-1 text-sm font-medium text-amber-700">
            Čaka na potrditev
          </p>
        )}
      </div>

      {(canEdit || canDelete || canConfirm) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {canConfirm && (
            <button
              type="button"
              onClick={handleVerify}
              disabled={isVerifying}
              className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent-700 disabled:opacity-60"
            >
              {isVerifying ? "Potrjevanje..." : "Potrdi pot"}
            </button>
          )}
          {canEdit && (
            <Link
              to={`/routes/${route.id}/edit`}
              className="rounded-md border border-alpine-200 px-3 py-1.5 text-sm font-medium text-alpine-700 hover:bg-alpine-50"
            >
              Uredi pot
            </Link>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={isDeleting}
              className="rounded-md border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
            >
              {isDeleting ? "Brisanje..." : "Izbriši pot"}
            </button>
          )}
        </div>
      )}
      {deleteError && (
        <p className="mt-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{deleteError}</p>
      )}
      {verifyError && (
        <p className="mt-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{verifyError}</p>
      )}

      <RouteImageGallery images={route.images} altFallback={route.name} />

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Ocena" value={difficulty} />
        <Stat label="Vzpon smeri" value={`${route.route_elevation_gain_m} m`} />
        <Stat label="Čas smeri" value={`${route.estimated_time_min} min`} />
        {isSkiRoute && <Stat label="Povp. naklon" value={route.avarge_slope} />}
        {isSkiRoute && <Stat label="Max. naklon" value={route.max_slope} />}
      </dl>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-alpine-800">Dostop</h2>
        <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat
            label="Vzpon dostopa"
            value={route.approach_elevation_gain_m ? `${route.approach_elevation_gain_m} m` : null}
          />
          <Stat
            label="Čas dostopa"
            value={route.approach_estimated_time ? `${route.approach_estimated_time} min` : null}
          />
          <Stat
            label="Dolžina dostopa"
            value={route.approach_length_km ? `${route.approach_length_km} km` : null}
          />
          <Stat label="Parkirišče" value={route.parking_approach} />
        </dl>
        {route.approach_description && (
          <p className="mt-4 whitespace-pre-line rounded-lg bg-alpine-50 p-4 text-alpine-800">
            {route.approach_description}
          </p>
        )}
        {hasParkingCoords && (
          <a
            href={`https://www.openstreetmap.org/?mlat=${route.parking_latitude}&mlon=${route.parking_longitude}#map=15/${route.parking_latitude}/${route.parking_longitude}`}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-block text-sm font-medium text-alpine-600 hover:underline"
          >
            Prikaži parkirišče na zemljevidu →
          </a>
        )}
      </section>

      {route.equipment.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-alpine-800">Priporočena oprema</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {mandatoryEquipment.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-alpine-500">Obvezna</h3>
                <ul className="mt-2 space-y-1">
                  {mandatoryEquipment.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-md bg-red-50 px-3 py-1.5 text-sm text-red-700"
                    >
                      {item.equipment_name}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {optionalEquipment.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-alpine-500">Priporočljiva</h3>
                <ul className="mt-2 space-y-1">
                  {optionalEquipment.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-md bg-alpine-50 px-3 py-1.5 text-sm text-alpine-700"
                    >
                      {item.equipment_name}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {route.route_description_url && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-alpine-800">Celoten opis smeri</h2>
          {isDescriptionLoading && (
            <p className="mt-3 text-alpine-500">Nalaganje opisa...</p>
          )}
          {!isDescriptionLoading && fullDescription && (
            <p className="mt-3 whitespace-pre-line rounded-lg bg-alpine-50 p-4 text-alpine-800">
              {fullDescription}
            </p>
          )}
          {!isDescriptionLoading && !fullDescription && (
            <p className="mt-3 text-alpine-500">Opisa trenutno ni mogoče prikazati.</p>
          )}
        </section>
      )}
      </div>
    </div>
  );
}
