import {
  CreditCard,
  Dog,
  Droplets,
  ShowerHead,
  Snowflake,
  Utensils,
  Wifi,
  Zap,
  type LucideIcon,
} from "lucide-react-native";

import type { Hut } from "../types/api";
import { MONTH_NAMES } from "../utils/dates";

export type AmenityKey =
  | "has_food"
  | "has_water"
  | "has_shower"
  | "has_electricity"
  | "has_wifi"
  | "has_winter_room"
  | "accepts_cards"
  | "dogs_allowed";

export const AMENITIES: { key: AmenityKey; label: string; icon: LucideIcon }[] = [
  { key: "has_food", label: "Hrana", icon: Utensils },
  { key: "has_water", label: "Pitna voda", icon: Droplets },
  { key: "has_shower", label: "Tuš", icon: ShowerHead },
  { key: "has_electricity", label: "Elektrika", icon: Zap },
  { key: "has_wifi", label: "Wi-Fi", icon: Wifi },
  { key: "has_winter_room", label: "Zimska soba", icon: Snowflake },
  { key: "accepts_cards", label: "Plačilo s kartico", icon: CreditCard },
  { key: "dogs_allowed", label: "Psi dovoljeni", icon: Dog },
];

export function seasonLabel(hut: Pick<Hut, "open_from_month" | "open_to_month">): string {
  const { open_from_month: from, open_to_month: to } = hut;
  if (from == null || to == null) return "Odprta vse leto";
  if (from === to) return `Sezona: ${MONTH_NAMES[from - 1]}`;
  return `Sezona: ${MONTH_NAMES[from - 1]} – ${MONTH_NAMES[to - 1]}`;
}

// Enako pravilo kot na strežniku (tudi sezona čez novo leto).
export function isOpenInMonth(
  hut: Pick<Hut, "open_from_month" | "open_to_month">,
  month: number
): boolean {
  const { open_from_month: from, open_to_month: to } = hut;
  if (from == null || to == null) return true;
  return from <= to ? month >= from && month <= to : month >= from || month <= to;
}
