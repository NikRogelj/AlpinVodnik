import type { Reservation, ReservationPayload } from "../types/api";
import { apiGet, apiPostJson, apiPutJson } from "./client";

export function createReservation(
  hutId: string,
  payload: ReservationPayload,
  token: string
): Promise<Reservation> {
  return apiPostJson<Reservation>(`/huts/${hutId}/reservations`, payload, { token });
}

export function listMyReservations(token: string): Promise<Reservation[]> {
  return apiGet<Reservation[]>("/reservations/mine", { token });
}

export function getReservation(reservationId: string, token: string): Promise<Reservation> {
  return apiGet<Reservation>(`/reservations/${reservationId}`, { token });
}

export function cancelReservation(reservationId: string, token: string): Promise<Reservation> {
  return apiPutJson<Reservation>(`/reservations/${reservationId}/cancel`, {}, { token });
}
