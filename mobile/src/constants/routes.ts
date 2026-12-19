import type { RouteSummary, RouteType } from "../types/api";

export const ROUTE_TYPE_LABELS: Record<RouteType, string> = {
  summer_climbing: "Poletna plezalna smer",
  winter_climbing: "Zimska smer",
  ice_climbing: "Ledna smer",
  ski_mountainering: "Turno smučanje",
};

export const ROUTE_TYPE_SHORT_LABELS: Record<RouteType, string> = {
  summer_climbing: "Poletna",
  winter_climbing: "Zimska",
  ice_climbing: "Ledna",
  ski_mountainering: "Turno smučanje",
};

export const ROUTE_TYPES = Object.keys(ROUTE_TYPE_LABELS) as RouteType[];

// Lestvice ocen, usklajene s src/services/routes_service.py (GRADE_SYSTEMS).
export const FRENCH_SCALE = [
  "1", "2", "3a", "3b", "3c", "4a", "4b", "4c", "5a", "5b", "5c",
  "6a", "6a+", "6b", "6b+", "6c", "6c+", "7a", "7a+", "7b", "7b+",
  "7c", "7c+", "8a", "8a+", "8b", "8b+", "8c", "8c+", "9a", "9a+",
  "9b", "9b+", "9c",
];
export const WINTER_SCALE = [
  "I", "II", "III", "IV", "V", "VI",
  ...Array.from({ length: 12 }, (_, i) => `M${i + 1}`),
];
export const ICE_SCALE = Array.from({ length: 7 }, (_, i) => `WI${i + 1}`);
export const SKI_SCALE = Array.from({ length: 6 }, (_, i) => `S${i + 1}`);

export const GRADE_SCALES_BY_TYPE: Record<
  RouteType,
  { scale: string[]; label: string; fromKey: string; toKey: string }
> = {
  summer_climbing: { scale: FRENCH_SCALE, label: "Plezalna ocena (franc.)", fromKey: "climbing_grade_from", toKey: "climbing_grade_to" },
  winter_climbing: { scale: WINTER_SCALE, label: "Zimska ocena", fromKey: "winter_grade_from", toKey: "winter_grade_to" },
  ice_climbing: { scale: ICE_SCALE, label: "Ledna ocena", fromKey: "ice_grade_from", toKey: "ice_grade_to" },
  ski_mountainering: { scale: SKI_SCALE, label: "Smučarska ocena", fromKey: "ski_grade_from", toKey: "ski_grade_to" },
};

export type GradeField =
  | "climbing_difficulty"
  | "winter_grade"
  | "ice_climbing_grade"
  | "ski_grade";

// Polje z oceno za izbrano vrsto smeri (uporabljeno v obrazcu za dodajanje/urejanje poti).
export const GRADE_FIELD_BY_TYPE: Record<
  RouteType,
  { field: GradeField; scale: string[]; label: string }
> = {
  summer_climbing: { field: "climbing_difficulty", scale: FRENCH_SCALE, label: "Plezalna ocena (franc.)" },
  winter_climbing: { field: "winter_grade", scale: WINTER_SCALE, label: "Zimska ocena" },
  ice_climbing: { field: "ice_climbing_grade", scale: ICE_SCALE, label: "Ledna ocena" },
  ski_mountainering: { field: "ski_grade", scale: SKI_SCALE, label: "Smučarska ocena" },
};

// Vsa polja ocen/naklona - backend zahteva, da so polja drugih vrst smeri prazna.
export const ALL_GRADE_FIELDS = [
  "climbing_difficulty",
  "winter_grade",
  "ice_climbing_grade",
  "ski_grade",
  "avarge_slope",
  "max_slope",
] as const;

export const SORT_OPTIONS = [
  { value: "name", label: "Ime" },
  { value: "difficulty", label: "Težavnost" },
  { value: "elevation_gain", label: "Višinska razlika smeri" },
  { value: "time", label: "Čas smeri" },
  { value: "approach_gain", label: "Višinska razlika dostopa" },
  { value: "approach_time", label: "Čas dostopa" },
  { value: "approach_length", label: "Dolžina dostopa" },
  { value: "mountain_elevation", label: "Nadmorska višina gore" },
  { value: "created_at", label: "Datum dodajanja" },
];

export const ROLE_LABELS: Record<string, string> = {
  uporabnik: "Uporabnik",
  admin: "Administrator",
  moderator: "Moderator",
};

export function routeDifficulty(route: RouteSummary): string | null | undefined {
  switch (route.route_type) {
    case "summer_climbing":
      return route.climbing_difficulty;
    case "winter_climbing":
      return route.winter_grade;
    case "ice_climbing":
      return route.ice_climbing_grade;
    case "ski_mountainering":
      return route.ski_grade;
    default:
      return null;
  }
}
