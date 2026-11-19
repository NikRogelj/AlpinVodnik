import { Link } from "react-router-dom";
import { Clock, Gauge, Heart, Mountain, MountainSnow, Snowflake, TrendingUp } from "lucide-react";

import { ROUTE_TYPE_SHORT_LABELS, routeDifficulty } from "../constants/routes.js";
import Thumbnail from "./Thumbnail.jsx";

const TYPE_ICONS = {
  summer_climbing: Mountain,
  winter_climbing: MountainSnow,
  ice_climbing: Snowflake,
  ski_mountainering: MountainSnow,
};

export default function RouteCard({ route, showMountain = false }) {
  const difficulty = routeDifficulty(route);
  const TypeIcon = TYPE_ICONS[route.route_type] || Mountain;
  const isHardGrade = route.route_type === "ice_climbing";

  return (
    <Link
      to={`/routes/${route.id}`}
      className="group block overflow-hidden rounded-2xl bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="relative">
        <Thumbnail src={route.thumbnail_url} alt={route.name} />
        <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-ink/70 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
          <TypeIcon size={13} strokeWidth={2} />
          {ROUTE_TYPE_SHORT_LABELS[route.route_type] || route.route_type}
        </span>
        {route.like_count > 0 && (
          <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-ink/70 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
            <Heart size={13} strokeWidth={2} className="fill-red-400 text-red-400" />
            {route.like_count}
          </span>
        )}
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold text-ink transition group-hover:text-accent">{route.name}</h3>
          {difficulty && (
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isHardGrade ? "bg-red-50 text-red-700" : "bg-mist text-ink"
              }`}
            >
              {difficulty}
            </span>
          )}
        </div>

        {showMountain && route.mountain_id && (
          <p className="mt-0.5 text-sm text-slate-500">{route.mountain_id}</p>
        )}

        <div className="mt-3 grid grid-cols-2 gap-x-2 gap-y-1.5 text-xs text-slate-500">
          {difficulty && (
            <span className="flex items-center gap-1.5">
              <Gauge size={14} strokeWidth={1.75} />
              {difficulty}
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <TrendingUp size={14} strokeWidth={1.75} />
            {route.route_elevation_gain_m} m
          </span>
          <span className="flex items-center gap-1.5">
            <Clock size={14} strokeWidth={1.75} />
            {route.estimated_time_min} min
          </span>
          {route.requires_winter_gear && (
            <span className="flex items-center gap-1.5 font-medium text-ink">
              <Snowflake size={14} strokeWidth={1.75} />
              Zimska oprema
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
