import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { getMountain } from "../api/mountains.js";
import { getRoutesByMountain } from "../api/routes.js";
import RouteCard from "../components/RouteCard.jsx";
import Thumbnail from "../components/Thumbnail.jsx";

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
      <Link
        to="/"
        className="inline-block rounded-md border border-alpine-100 bg-white px-3 py-1.5 text-sm font-medium text-alpine-600 shadow-sm hover:bg-alpine-50"
      >
        ← Nazaj na seznam vrhov
      </Link>

      {isLoading && <p className="mt-6 text-alpine-500">Nalaganje...</p>}

      {error && (
        <p className="mt-6 rounded-md bg-red-50 px-4 py-3 text-red-700">
          Napaka pri nalaganju podatkov: {error}
        </p>
      )}

      {!isLoading && !error && mountain && (
        <div className="mt-4 rounded-xl bg-white p-6 shadow-sm">
          <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
            <div className="lg:sticky lg:top-6 lg:self-start">
              <Thumbnail
                src={mountain.image_url}
                alt={mountain.name}
                aspect="aspect-[4/3]"
                rounded="rounded-lg"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h1 className="text-3xl font-extrabold tracking-tight text-alpine-900">
                  {mountain.name}
                </h1>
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
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
