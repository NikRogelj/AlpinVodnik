import { useEffect, useState } from "react";

import { ApiError } from "../api/client";
import { getReservation, listMyReservations } from "../api/reservations";
import { useAuth } from "../context/AuthContext";
import type { Reservation } from "../types/api";
import { cacheReservation, cacheReservations, readCachedReservations } from "./reservationCache";
import { useLoad } from "./useLoad";

const OFFLINE_MESSAGE = "Ni povezave s strežnikom – prikazani so podatki, shranjeni na telefonu.";
const EXPIRED_MESSAGE = "Seja je potekla – prikazani so shranjeni podatki. Za osvežitev se znova prijavi.";

function staleMessage(error: string, status: number): string {
  if (status === 401) return EXPIRED_MESSAGE;
  if (status === 0 || status >= 500) return OFFLINE_MESSAGE;
  return error;
}

// Kopijo na telefonu pokažemo takoj, odgovor strežnika jo nato zamenja.
export function useMyReservations() {
  const { user, token } = useAuth();
  const userId = user?.id;
  const [cached, setCached] = useState<{ userId: string; list: Reservation[] } | null>(null);
  const [status, setStatus] = useState(0);

  const { data, error, isLoading, reload } = useLoad(
    async () => {
      try {
        const list = await listMyReservations(token as string);
        await cacheReservations(userId as string, list);
        return { userId: userId as string, list };
      } catch (err) {
        setStatus(err instanceof ApiError ? err.status : -1);
        throw err;
      }
    },
    [token, userId],
    { enabled: Boolean(userId && token), refetchOnFocus: true }
  );

  useEffect(() => {
    if (!userId) return;
    readCachedReservations(userId).then((list) => setCached({ userId, list }));
  }, [userId]);

  // Podatkov prejšnjega uporabnika nikoli ne pokažemo.
  const fresh = data && data.userId === userId ? data.list : null;
  const stored = cached && cached.userId === userId ? cached.list : null;
  // Po napaki ima prednost zadnji odgovor strežnika, nato kopija na telefonu.
  const reservations = fresh ?? stored ?? [];

  return {
    reservations,
    isLoading: isLoading && reservations.length === 0,
    isRefreshing: isLoading && reservations.length > 0,
    warning: error && reservations.length > 0 ? staleMessage(error, status) : "",
    error: error && reservations.length === 0 ? error : "",
    reload,
  };
}

export function useReservation(reservationId: string) {
  const { user, token } = useAuth();
  const userId = user?.id;
  const [cached, setCached] = useState<Reservation | null>(null);
  const [status, setStatus] = useState(0);

  const { data, setData, error, isLoading, reload } = useLoad(
    async () => {
      try {
        const reservation = await getReservation(reservationId, token as string);
        // Na telefon shranimo samo svoje rezervacije (admin lahko gleda tudi tuje).
        if (reservation.user_id === userId) await cacheReservation(userId, reservation);
        return reservation;
      } catch (err) {
        setStatus(err instanceof ApiError ? err.status : -1);
        throw err;
      }
    },
    [reservationId, token, userId],
    { enabled: Boolean(userId && token), refetchOnFocus: true }
  );

  useEffect(() => {
    if (!userId) return;
    readCachedReservations(userId).then((list) =>
      setCached(list.find((r) => r.id === reservationId) ?? null)
    );
  }, [userId, reservationId]);

  const reservation =
    (data && data.id === reservationId ? data : null) ??
    (cached && cached.id === reservationId && cached.user_id === userId ? cached : null);

  return {
    reservation,
    setReservation: setData,
    isLoading: isLoading && !reservation,
    isRefreshing: isLoading && Boolean(reservation),
    warning: error && reservation ? staleMessage(error, status) : "",
    error: error && !reservation ? error : "",
    reload,
  };
}
