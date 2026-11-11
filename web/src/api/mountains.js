import { apiGet } from "./client.js";

export function listMountains() {
  return apiGet("/mountains");
}
