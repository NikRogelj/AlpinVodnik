import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { listMountains } from "../api/mountains.js";
import Thumbnail from "../components/Thumbnail.jsx";

export default function HomePage() {
  const [mountains, setMountains] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    listMountains()
      .then(setMountains)
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h1 className="text-3xl font-extrabold tracking-tight text-alpine-900">
          Gorski vrhovi in pristopi
        </h1>
        <p className="mt-1 text-alpine-600">
          Preglej seznam vrhov in njihovih tehničnih pristopov.
        </p>
      </div>

      {isLoading && <p className="mt-6 text-alpine-500">Nalaganje...</p>}

      {error && (
        <p className="mt-6 rounded-md bg-red-50 px-4 py-3 text-red-700">
          Napaka pri nalaganju podatkov: {error}
        </p>
      )}

      {!isLoading && !error && mountains.length === 0 && (
        <p className="mt-6 text-alpine-500">Trenutno ni podatkov o vrhovih.</p>
      )}

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {mountains.map((mountain) => (
          <li key={mountain.id}>
            <Link
              to={`/mountains/${mountain.id}`}
              className="group block overflow-hidden rounded-lg border border-alpine-100 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <Thumbnail src={mountain.image_url} alt={mountain.name} aspect="aspect-[4/3]" />
              <div className="p-4">
                <h2 className="font-semibold text-alpine-800 group-hover:text-alpine-600">
                  {mountain.name}
                </h2>
                <p className="text-sm text-alpine-500">{mountain.elevation_m} m</p>
                {mountain.mountain_group && (
                  <p className="text-sm text-alpine-400">{mountain.mountain_group}</p>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
