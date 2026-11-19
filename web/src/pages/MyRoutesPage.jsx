import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { listMyRoutes } from "../api/routes.js";
import RouteCard from "../components/RouteCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function MyRoutesPage() {
  const { user, token, isLoading: isAuthLoading } = useAuth();

  const [routes, setRoutes] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setIsLoading(true);
    setError("");
    // GET /routes/mine - backend filtrira po prijavljenem uporabniku (created_by),
    // vrne tudi poti, ki še niso potrjene.
    listMyRoutes(token)
      .then(setRoutes)
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, [user, token]);

  if (!isAuthLoading && !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="rounded-xl bg-white p-6 text-center shadow-sm">
          <p className="text-alpine-700">Za pregled svojih poti se moraš prijaviti.</p>
          <Link
            to="/login"
            className="mt-4 inline-block rounded-md bg-alpine-700 px-4 py-2 font-medium text-white hover:bg-alpine-600"
          >
            Prijava
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-alpine-900">
              Moje poti
            </h1>
            <p className="mt-1 text-alpine-500">Poti, ki si jih dodal ti.</p>
          </div>
          <Link
            to="/routes/new"
            className="rounded-md bg-alpine-700 px-4 py-2 text-sm font-medium text-white hover:bg-alpine-600"
          >
            + Dodaj novo pot
          </Link>
        </div>
      </div>

      <div className="mt-6">
        {isLoading && <p className="text-alpine-500">Nalaganje...</p>}

        {error && (
          <p className="rounded-md bg-red-50 px-4 py-3 text-red-700">
            Napaka pri nalaganju podatkov: {error}
          </p>
        )}

        {!isLoading && !error && routes.length === 0 && (
          <p className="rounded-lg border border-dashed border-alpine-200 bg-white px-4 py-8 text-center text-alpine-500 shadow-sm">
            Še nisi dodal nobene poti.
          </p>
        )}

        {!isLoading && !error && routes.length > 0 && (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {routes.map((route) => (
              <li key={route.id} className="relative">
                <RouteCard route={route} showMountain />
                <Link
                  to={`/routes/${route.id}/edit`}
                  className="absolute right-2 top-2 rounded-md bg-white/90 px-2 py-1 text-xs font-medium text-alpine-700 shadow-sm hover:bg-white"
                >
                  Uredi
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
