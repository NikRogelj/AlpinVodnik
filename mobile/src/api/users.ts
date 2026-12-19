import type { User } from "../types/api";
import { apiDelete, apiGet, apiPutJson } from "./client";

export function listUsers(token: string): Promise<User[]> {
  return apiGet<User[]>("/users", { token });
}

export function getUser(userId: string, token: string): Promise<User> {
  return apiGet<User>(`/users/${userId}`, { token });
}

export function updateProfile(
  userId: string,
  payload: { username: string; email: string },
  token: string
): Promise<User> {
  return apiPutJson<User>(`/users/${userId}`, payload, { token });
}

export function updatePassword(
  userId: string,
  payload: { current_password: string | null; new_password: string },
  token: string
): Promise<User> {
  return apiPutJson<User>(`/users/${userId}/password`, payload, { token });
}

export function deleteAccount(userId: string, token: string): Promise<void> {
  return apiDelete(`/users/${userId}`, { token });
}
