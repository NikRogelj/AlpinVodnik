import { useEffect, useState } from "react";

import { listRoutes } from "../api/routes.js";
import RouteCard from "../components/RouteCard.jsx";
import RouteFilters from "../components/RouteFilters.jsx";

const PAGE_SIZE = 20;

const EMPTY_FILTERS = {
  q: "",
  route_types: [],
  mountain_group: "",
  requires_winter_gear: "",
  gain_from: "",
  gain_to: "",
  time_from: "",
  time_to: "",
  approach_gain_from: "",
  approach_gain_to: "",
  approach_time_from: "",
  approach_time_to: "",
  approach_length_from: "",
  approach_length_to: "",
  climbing_grade_from: "",
  climbing_grade_to: "",
  winter_grade_from: "",
  winter_grade_to: "",
  ice_grade_from: "",
  ice_grade_to: "",
  ski_grade_from: "",
  ski_grade_to: "",
  avg_slope_from: "",
  avg_slope_to: "",
  max_slope_from: "",
  max_slope_to: "",
  sort_by: "name",
  order: "asc",
};

export default function RoutesPage() {
  const [draftFilters, setDraftFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);
  const [offset, setOffset] = useState(0);

  const [page, setPage] = useState({ items: [], total: 0 });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    setError("");
    listRoutes({ ...appliedFilters, limit: PAGE_SIZE, offset })
      .then(setPage)
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, [appliedFilters, offset]);

  function handleApply() {
    setOffset(0);
    setAppliedFilters(draftFilters);
  }

  function handleReset() {
    setDraftFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setOffset(0);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-green-700">
            Razišči poti
          </span>
          <span className="text-xs font-medium uppercase tracking-wide text-alpine-400">
            Alpinistične smeri
          </span>
        </div>
        <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-alpine-900 sm:text-4xl">
          Vse poti
        </h1>
        <p className="mt-1 text-alpine-500">
          Filtriraj po vrsti smeri, zahtevnosti in dostopu.
        </p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
        <RouteFilters
          filters={draftFilters}
          onChange={setDraftFilters}
          onSubmit={handleApply}
          onReset={handleReset}
        />

        <div>
          {isLoading && <p className="text-alpine-500">Nalaganje...</p>}

          {error && (
            <p className="rounded-md bg-red-50 px-4 py-3 text-red-700">
              Napaka pri nalaganju podatkov: {error}
            </p>
          )}

          {!isLoading && !error && (
            <>
              <div className="flex items-center justify-between rounded-lg border border-alpine-100 bg-white px-4 py-3 shadow-sm">
                <span className="font-medium text-alpine-800">Rezultati iskanja</span>
                <span className="rounded-full border border-green-200 bg-green-50 px-3 py-1 text-sm font-semibold text-green-700">
                  {page.total} rezultatov
                </span>
              </div>

              {page.items.length === 0 ? (
                <p className="mt-6 text-alpine-500">
                  Ni najdenih poti za izbrane kriterije.
                </p>
              ) : (
                <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {page.items.map((route) => (
                    <li key={route.id}>
                      <RouteCard route={route} showMountain />
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={offset === 0}
                  onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                  className="rounded-md border border-alpine-100 bg-white px-3 py-1.5 text-sm font-medium text-alpine-600 shadow-sm hover:bg-alpine-50 disabled:opacity-40"
                >
                  ← Prejšnja
                </button>
                <button
                  type="button"
                  disabled={offset + PAGE_SIZE >= page.total}
                  onClick={() => setOffset(offset + PAGE_SIZE)}
                  className="rounded-md border border-alpine-100 bg-white px-3 py-1.5 text-sm font-medium text-alpine-600 shadow-sm hover:bg-alpine-50 disabled:opacity-40"
                >
                  Naslednja →
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
