import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { getMountain } from "../api/mountains.js";
import { getRoutesByMountain } from "../api/routes.js";
import RouteCard from "../components/RouteCard.jsx";

export default function MountainDetailPage() {
  const { mountainId } = useParams();

  const [mountain, setMountain] = useState(null);
  const [routes, setRoutes] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    setError("");
    Promise.all([getMountain(mountainId), getRoutesByMountain(mountainId)])
      .then(([mountainData, routesData]) => {
        setMountain(mountainData);
        setRoutes(routesData);
      })
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, [mountainId]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Link to="/" className="text-sm text-alpine-500 hover:underline">
        ← Nazaj na seznam vrhov
      </Link>

      {isLoading && <p className="mt-6 text-alpine-500">Nalaganje...</p>}

      {error && (
        <p className="mt-6 rounded-md bg-red-50 px-4 py-3 text-red-700">
          Napaka pri nalaganju podatkov: {error}
        </p>
      )}

      {!isLoading && !error && mountain && (
        <>
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="text-3xl font-bold text-alpine-900">{mountain.name}</h1>
            <span className="text-lg font-medium text-alpine-500">
              {mountain.elevation_m} m
            </span>
          </div>
          {mountain.mountain_group && (
            <p className="mt-1 text-alpine-500">{mountain.mountain_group}</p>
          )}

          <h2 className="mt-8 text-xl font-semibold text-alpine-800">
            Poti na {mountain.name} ({routes.length})
          </h2>

          {routes.length === 0 ? (
            <p className="mt-4 text-alpine-500">Za to goro še ni vnesenih poti.</p>
          ) : (
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {routes.map((route) => (
                <li key={route.id}>
                  <RouteCard route={route} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
