import type { Hut, HutAvailability, HutPayload, Reservation } from "../types/api";
import { apiDelete, apiGet, apiPostJson, apiPutJson } from "./client";

export function listHuts(mountainId?: string): Promise<Hut[]> {
  return apiGet<Hut[]>(mountainId ? `/huts?mountain_id=${encodeURIComponent(mountainId)}` : "/huts");
}

export function getHut(hutId: string): Promise<Hut> {
  return apiGet<Hut>(`/huts/${hutId}`);
}

export function getHutAvailability(hutId: string): Promise<HutAvailability> {
  return apiGet<HutAvailability>(`/huts/${hutId}/availability`);
}

export function createHut(payload: HutPayload, token: string): Promise<Hut> {
  return apiPostJson<Hut>("/huts", payload, { token });
}

export function updateHut(hutId: string, payload: HutPayload, token: string): Promise<Hut> {
  return apiPutJson<Hut>(`/huts/${hutId}`, payload, { token });
}

export function deleteHut(hutId: string, token: string): Promise<void> {
  return apiDelete(`/huts/${hutId}`, { token });
}

export function listHutReservations(hutId: string, token: string): Promise<Reservation[]> {
  return apiGet<Reservation[]>(`/huts/${hutId}/reservations`, { token });
}
