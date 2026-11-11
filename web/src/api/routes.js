import { apiGet } from "./client.js";

function buildQuery(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      value.forEach((item) => search.append(key, item));
    } else {
      search.append(key, value);
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export function listRoutes(filters = {}) {
  return apiGet(`/routes${buildQuery(filters)}`);
}

export function getRoute(routeId) {
  return apiGet(`/routes/${routeId}`);
}

export function getRoutesByMountain(mountainId) {
  return apiGet(`/routes/mountain/${mountainId}`);
}
