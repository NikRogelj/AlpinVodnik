import type { RouteGear, RouteProtection, RouteType } from "../types/api";

export const PROTECTION_LABELS: Record<RouteProtection, string> = {
  bolted: "Opremljena",
  partial: "Delno opremljena",
  unprotected: "Neopremljena",
};

export type GearFlag =
  | "needs_quickdraws"
  | "needs_cams"
  | "needs_nuts"
  | "needs_slings"
  | "needs_pitons"
  | "needs_ice_screws"
  | "needs_crampons_axe";

export const GEAR_FLAG_LABELS: Record<GearFlag, string> = {
  needs_quickdraws: "Kompleti",
  needs_cams: "Metulji",
  needs_nuts: "Zatiči",
  needs_slings: "Trakovi",
  needs_pitons: "Klini in kladivo",
  needs_ice_screws: "Ledni vijaki",
  needs_crampons_axe: "Dereze in cepin",
};

const ROCK_FLAGS: GearFlag[] = ["needs_quickdraws", "needs_cams", "needs_nuts", "needs_slings", "needs_pitons"];

// Enaka pravila kot na strežniku (routes_service.GEAR_FIELDS_BY_TYPE).
export const GEAR_FLAGS_BY_TYPE: Record<RouteType, GearFlag[]> = {
  summer_climbing: ROCK_FLAGS,
  winter_climbing: [...ROCK_FLAGS, "needs_ice_screws"],
  ice_climbing: [...ROCK_FLAGS, "needs_ice_screws"],
  ski_mountainering: ["needs_crampons_axe"],
};

// Turna smuka nima podatka o opremljenosti smeri.
export const hasProtectionState = (routeType: RouteType) => routeType !== "ski_mountainering";

export interface GearForm {
  rope_length_m: string; // "" = ni vneseno
  flags: GearFlag[];
  protection: string;
  note: string;
}

export const EMPTY_GEAR_FORM: GearForm = { rope_length_m: "", flags: [], protection: "", note: "" };

export function gearFormFrom(gear: RouteGear | null | undefined): GearForm {
  if (!gear) return EMPTY_GEAR_FORM;
  return {
    rope_length_m: gear.rope_length_m?.toString() ?? "",
    flags: (Object.keys(GEAR_FLAG_LABELS) as GearFlag[]).filter((flag) => gear[flag]),
    protection: gear.protection ?? "",
    note: gear.note ?? "",
  };
}

export function validateGear(form: GearForm): string | null {
  const text = form.rope_length_m.trim();
  if (text === "") return null;
  const value = Number(text);
  if (!Number.isInteger(value) || (value !== 0 && (value < 10 || value > 100))) {
    return "Dolžina vrvi mora biti od 10 do 100 m (ali 0, če vrvi ne potrebuješ).";
  }
  return null;
}

/** Podatki za strežnik: samo to, kar spada k vrsti smeri; null, če ni nič vneseno. */
export function buildGear(form: GearForm, routeType: RouteType): RouteGear | null {
  const allowed = GEAR_FLAGS_BY_TYPE[routeType];
  const has = (flag: GearFlag) => allowed.includes(flag) && form.flags.includes(flag);
  const protection = hasProtectionState(routeType) ? form.protection : "";
  const gear: RouteGear = {
    rope_length_m: form.rope_length_m.trim() === "" ? null : Number(form.rope_length_m.trim()),
    needs_quickdraws: has("needs_quickdraws"),
    needs_cams: has("needs_cams"),
    needs_nuts: has("needs_nuts"),
    needs_slings: has("needs_slings"),
    needs_pitons: has("needs_pitons"),
    needs_ice_screws: has("needs_ice_screws"),
    needs_crampons_axe: has("needs_crampons_axe"),
    protection: (protection || null) as RouteProtection | null,
    note: form.note.trim() || null,
  };
  return Object.values(gear).some((value) => value !== null && value !== false) ? gear : null;
}

/** Vrstice za prikaz na strani smeri. Kar ni vneseno, se ne izpiše. */
export function gearRows(gear: RouteGear): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  if (gear.rope_length_m !== null) {
    rows.push({ label: "Vrv", value: gear.rope_length_m === 0 ? "Ni potrebna" : `${gear.rope_length_m} m` });
  }
  const needed = (Object.keys(GEAR_FLAG_LABELS) as GearFlag[]).filter((flag) => gear[flag]);
  if (needed.length > 0) {
    rows.push({ label: "Potrebuješ", value: needed.map((flag) => GEAR_FLAG_LABELS[flag]).join(", ") });
  }
  if (gear.protection !== null) {
    rows.push({ label: "Opremljenost smeri", value: PROTECTION_LABELS[gear.protection] });
  }
  return rows;
}
