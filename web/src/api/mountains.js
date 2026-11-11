import { apiGet } from "./client.js";

export function listMountains() {
  return apiGet("/mountains");
}

export function getMountain(mountainId) {
  return apiGet(`/mountains/${mountainId}`);
}
