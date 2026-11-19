import {
  apiDelete,
  apiGet,
  apiPostJson,
  apiPostNoContent,
  apiPutJson,
  apiSendFormData,
} from "./client.js";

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

export function listUnverifiedRoutes(token) {
  return apiGet("/routes/unverified", { token });
}

export function listMyRoutes(token) {
  return apiGet("/routes/mine", { token });
}

export function listLikedRoutes(token) {
  return apiGet("/routes/liked", { token });
}

export function likeRoute(routeId, token) {
  return apiPostNoContent(`/routes/${routeId}/like`, { token });
}

export function unlikeRoute(routeId, token) {
  return apiDelete(`/routes/${routeId}/like`, { token });
}

export function verifyRoute(routeId, token) {
  return apiPutJson(`/routes/${routeId}/verify`, {}, { token });
}

export function createRoute(payload, token) {
  return apiPostJson("/routes", payload, { token });
}

export function updateRoute(routeId, payload, token) {
  return apiPutJson(`/routes/${routeId}`, payload, { token });
}

export function deleteRoute(routeId, token) {
  return apiDelete(`/routes/${routeId}`, { token });
}

export function setRouteThumbnail(routeId, file, caption, token) {
  const form = new FormData();
  form.append("file", file);
  if (caption) form.append("caption", caption);
  return apiSendFormData(`/routes/${routeId}/images/thumbnail`, form, {
    token,
    method: "PUT",
  });
}

export function addRouteImages(routeId, files, caption, token) {
  const form = new FormData();
  files.forEach((file) => form.append("files", file));
  if (caption) form.append("caption", caption);
  return apiSendFormData(`/routes/${routeId}/images`, form, { token, method: "POST" });
}
