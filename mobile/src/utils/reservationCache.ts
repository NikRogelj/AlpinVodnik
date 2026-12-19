import { File, Paths } from "expo-file-system";

import type { Reservation } from "../types/api";

// Kopija mojih rezervacij na telefonu, da je potrdilo vidno tudi brez signala
// (npr. pred kočo). Datoteka je v zasebnem prostoru aplikacije; ob odjavi se izbriše.
const file = () => new File(Paths.document, "my-reservations.json");

interface Cache {
  userId: string;
  reservations: Reservation[];
}

// Zapisi se izvajajo eden za drugim, da se dva hkratna ne prepišeta.
let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task, task);
  queue = next.catch(() => undefined);
  return next;
}

async function read(userId: string): Promise<Reservation[]> {
  try {
    const target = file();
    if (!target.exists) return [];
    const cache = JSON.parse(await target.text()) as Cache;
    return cache.userId === userId ? cache.reservations : [];
  } catch {
    return [];
  }
}

async function write(userId: string, reservations: Reservation[]): Promise<void> {
  try {
    const target = file();
    if (!target.exists) target.create();
    await target.write(JSON.stringify({ userId, reservations } satisfies Cache));
  } catch (err) {
    // Brez kopije aplikacija še vedno deluje, le potrdila ne bo brez povezave.
    console.warn("Shranjevanje rezervacij na telefon ni uspelo:", err);
  }
}

export function readCachedReservations(userId: string): Promise<Reservation[]> {
  return enqueue(() => read(userId));
}

export function cacheReservations(userId: string, reservations: Reservation[]): Promise<void> {
  return enqueue(() => write(userId, reservations));
}

// Doda ali zamenja eno rezervacijo (po rezervaciji, ogledu ali preklicu).
export function cacheReservation(userId: string, reservation: Reservation): Promise<void> {
  return enqueue(async () => {
    const others = (await read(userId)).filter((r) => r.id !== reservation.id);
    await write(userId, [...others, reservation]);
  });
}

export function clearReservationCache(): Promise<void> {
  return enqueue(async () => {
    try {
      const target = file();
      if (target.exists) target.delete();
    } catch (err) {
      console.warn("Brisanje shranjenih rezervacij ni uspelo:", err);
    }
  });
}
