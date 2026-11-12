import { Link } from "react-router-dom";

import { ROUTE_TYPE_SHORT_LABELS, routeDifficulty } from "../constants/routes.js";
import Thumbnail from "./Thumbnail.jsx";

export default function RouteCard({ route, showMountain = false }) {
  const difficulty = routeDifficulty(route);

  return (
    <Link
      to={`/routes/${route.id}`}
      className="group block overflow-hidden rounded-lg border border-alpine-100 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <Thumbnail src={route.thumbnail_url} alt={route.name} />

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-alpine-800 group-hover:text-alpine-600">
            {route.name}
          </h3>
          <span className="shrink-0 rounded-full bg-alpine-100 px-2.5 py-0.5 text-xs font-medium text-alpine-700">
            {ROUTE_TYPE_SHORT_LABELS[route.route_type] || route.route_type}
          </span>
        </div>

        {showMountain && route.mountain_id && (
          <p className="mt-0.5 text-xs text-alpine-400">{route.mountain_id}</p>
        )}

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-alpine-600">
          {difficulty && (
            <span>
              <span className="text-alpine-400">Ocena:</span> {difficulty}
            </span>
          )}
          <span>
            <span className="text-alpine-400">Vzpon:</span> {route.route_elevation_gain_m} m
          </span>
          <span>
            <span className="text-alpine-400">Čas:</span> {route.estimated_time_min} min
          </span>
          {route.requires_winter_gear && (
            <span className="font-medium text-alpine-700">Zimska oprema</span>
          )}
        </div>
      </div>
    </Link>
  );
}
