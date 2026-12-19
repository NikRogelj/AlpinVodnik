import type {
  PickedImage,
  RouteDetail,
  RouteImage,
  RoutePage,
  RoutePayload,
  RouteSummary,
} from "../types/api";
import {
  apiDelete,
  apiGet,
  apiPostJson,
  apiPostNoContent,
  apiPutJson,
  apiSendFormData,
  appendImage,
} from "./client";

export type QueryValue = string | number | boolean | string[] | undefined | null;

function buildQuery(params: Record<string, QueryValue>): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    const items = Array.isArray(value) ? value : [value];
    for (const item of items) {
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(item))}`);
    }
  }
  return parts.length ? `?${parts.join("&")}` : "";
}

export function listRoutes(filters: Record<string, QueryValue> = {}): Promise<RoutePage> {
  return apiGet<RoutePage>(`/routes${buildQuery(filters)}`);
}

export function getRoute(routeId: string): Promise<RouteDetail> {
  return apiGet<RouteDetail>(`/routes/${routeId}`);
}

export function getRoutesByMountain(mountainId: string): Promise<RouteSummary[]> {
  return apiGet<RouteSummary[]>(`/routes/mountain/${mountainId}`);
}

export function listUnverifiedRoutes(token: string): Promise<RouteSummary[]> {
  return apiGet<RouteSummary[]>("/routes/unverified", { token });
}

export function listMyRoutes(token: string): Promise<RouteSummary[]> {
  return apiGet<RouteSummary[]>("/routes/mine", { token });
}

export function listLikedRoutes(token: string): Promise<RouteSummary[]> {
  return apiGet<RouteSummary[]>("/routes/liked", { token });
}

export function likeRoute(routeId: string, token: string): Promise<void> {
  return apiPostNoContent(`/routes/${routeId}/like`, { token });
}

export function unlikeRoute(routeId: string, token: string): Promise<void> {
  return apiDelete(`/routes/${routeId}/like`, { token });
}

export function verifyRoute(routeId: string, token: string): Promise<RouteDetail> {
  return apiPutJson<RouteDetail>(`/routes/${routeId}/verify`, {}, { token });
}

export function createRoute(payload: RoutePayload, token: string): Promise<RouteDetail> {
  return apiPostJson<RouteDetail>("/routes", payload, { token });
}

export function updateRoute(routeId: string, payload: RoutePayload, token: string): Promise<RouteDetail> {
  return apiPutJson<RouteDetail>(`/routes/${routeId}`, payload, { token });
}

export function deleteRoute(routeId: string, token: string): Promise<void> {
  return apiDelete(`/routes/${routeId}`, { token });
}

export function setRouteThumbnail(
  routeId: string,
  file: PickedImage,
  caption: string | null,
  token: string
): Promise<RouteImage> {
  const form = new FormData();
  appendImage(form, "file", file);
  if (caption) form.append("caption", caption);
  return apiSendFormData<RouteImage>(`/routes/${routeId}/images/thumbnail`, form, {
    token,
    method: "PUT",
  });
}

export function addRouteImages(
  routeId: string,
  files: PickedImage[],
  caption: string | null,
  token: string
): Promise<RouteImage[]> {
  const form = new FormData();
  files.forEach((file) => appendImage(form, "files", file));
  if (caption) form.append("caption", caption);
  return apiSendFormData<RouteImage[]>(`/routes/${routeId}/images`, form, { token, method: "POST" });
}
