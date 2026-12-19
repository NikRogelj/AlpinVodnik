// Pravila izbire termina v koledarju (brez React-a). Strežnik vse še enkrat preveri.
import type { DayAvailability, HutAvailability } from "../types/api";
import { addDays, daysBetween } from "./dates";

export type DaysByDate = Map<string, DayAvailability>;

export interface Stay {
  checkIn: string | null;
  checkOut: string | null;
}

export function indexDays(availability: HutAvailability): DaysByDate {
  return new Map(availability.days.map((day) => [day.date, day]));
}

// Ali je v noči z datumom date dovolj prostora za skupino?
export function nightIsFree(days: DaysByDate, date: string, guests: number): boolean {
  const day = days.get(date);
  return Boolean(day && day.open && day.free_beds >= guests);
}

export function canArrive(
  availability: HutAvailability,
  days: DaysByDate,
  date: string,
  guests: number
): boolean {
  return (
    date >= availability.today &&
    date <= availability.last_check_in &&
    nightIsFree(days, date, guests)
  );
}

// Dan odhoda ni zaseden, zato preverimo samo noči [checkIn, checkOut).
export function canStay(
  availability: HutAvailability,
  days: DaysByDate,
  checkIn: string,
  checkOut: string,
  guests: number
): boolean {
  const nights = daysBetween(checkIn, checkOut);
  if (nights < 1 || nights > availability.max_nights) return false;
  if (!canArrive(availability, days, checkIn, guests)) return false;
  for (let i = 1; i < nights; i++) {
    if (!nightIsFree(days, addDays(checkIn, i), guests)) return false;
  }
  return true;
}

// Kaj se zgodi ob dotiku dneva: prvi dotik = prihod, drugi = odhod.
export function selectDate(
  availability: HutAvailability,
  days: DaysByDate,
  stay: Stay,
  date: string,
  guests: number
): Stay {
  if (stay.checkIn && !stay.checkOut && canStay(availability, days, stay.checkIn, date, guests)) {
    return { checkIn: stay.checkIn, checkOut: date };
  }
  if (date === stay.checkIn && !stay.checkOut) return { checkIn: null, checkOut: null };
  if (canArrive(availability, days, date, guests)) return { checkIn: date, checkOut: null };
  return stay;
}
