import { apiDelete, apiGet, apiPostJson, apiPutJson, apiSendFormData } from "./client.js";

export function listMountains() {
  return apiGet("/mountains");
}

export function getMountain(mountainId) {
  return apiGet(`/mountains/${mountainId}`);
}

export function createMountain(payload, token) {
  return apiPostJson("/mountains", payload, { token });
}

export function updateMountain(mountainId, payload, token) {
  return apiPutJson(`/mountains/${mountainId}`, payload, { token });
}

export function deleteMountain(mountainId, token) {
  return apiDelete(`/mountains/${mountainId}`, { token });
}

export function setMountainImage(mountainId, file, token) {
  const form = new FormData();
  form.append("file", file);
  return apiSendFormData(`/mountains/${mountainId}/image`, form, { token, method: "PUT" });
}
