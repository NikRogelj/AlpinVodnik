import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { fetchText } from "../api/client.js";
import { getRoute } from "../api/routes.js";
import { ROUTE_TYPE_LABELS, routeDifficulty } from "../constants/routes.js";
import RouteImageGallery from "../components/RouteImageGallery.jsx";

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

  const [route, setRoute] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const [fullDescription, setFullDescription] = useState("");
  const [isDescriptionLoading, setIsDescriptionLoading] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    setError("");
    getRoute(routeId)
      .then(setRoute)
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, [routeId]);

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
        <span className="shrink-0 rounded-full bg-alpine-100 px-3 py-1 text-sm font-medium text-alpine-700">
          {ROUTE_TYPE_LABELS[route.route_type] || route.route_type}
        </span>
      </div>

      {route.requires_winter_gear && (
        <p className="mt-2 inline-block rounded-md bg-amber-50 px-3 py-1 text-sm font-medium text-amber-700">
          Zahteva zimsko opremo
        </p>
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
