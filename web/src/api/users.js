import { apiDelete, apiGet, apiPutJson } from "./client.js";

export function listUsers(token) {
  return apiGet("/users", { token });
}

export function getUser(userId, token) {
  return apiGet(`/users/${userId}`, { token });
}

export function updateProfile(userId, payload, token) {
  return apiPutJson(`/users/${userId}`, payload, { token });
}

export function updatePassword(userId, payload, token) {
  return apiPutJson(`/users/${userId}/password`, payload, { token });
}

export function deleteAccount(userId, token) {
  return apiDelete(`/users/${userId}`, { token });
}
