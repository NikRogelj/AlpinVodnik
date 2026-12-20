export type RouteType =
  | "summer_climbing"
  | "winter_climbing"
  | "ice_climbing"
  | "ski_mountainering";

export type UserRole = "uporabnik" | "admin" | "moderator";

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  created_at?: string | null;
}

export interface Token {
  access_token: string;
  token_type: string;
}

export interface Mountain {
  id: string;
  name: string;
  elevation_m: number;
  mountain_group?: string | null;
  image_url?: string | null;
  created_at?: string | null;
}

export interface MountainPayload {
  name: string;
  elevation_m: number;
  mountain_group: string | null;
}

export type RouteProtection = "bolted" | "partial" | "unprotected";

// Oprema smeri. rope_length_m: null = ni vneseno, 0 = vrv ni potrebna.
export interface RouteGear {
  rope_length_m: number | null;
  needs_quickdraws: boolean;
  needs_cams: boolean;
  needs_nuts: boolean;
  needs_slings: boolean;
  needs_pitons: boolean;
  needs_ice_screws: boolean;
  needs_crampons_axe: boolean;
  protection: RouteProtection | null;
  note: string | null;
}

export interface RouteImage {
  id: string;
  image_url: string;
  caption?: string | null;
  order_number: number;
}

export interface RouteSummary {
  id: string;
  name: string;
  mountain_id: string;
  route_type: RouteType;
  climbing_difficulty?: string | null;
  winter_grade?: string | null;
  ice_climbing_grade?: string | null;
  // Imena polj sledijo backendu (vključno s tipkarsko napako "avarge").
  avarge_slope?: string | null;
  max_slope?: string | null;
  ski_grade?: string | null;
  requires_winter_gear?: boolean | null;
  route_elevation_gain_m: number;
  estimated_time_min: number;
  route_description_url: string;
  thumbnail_url?: string | null;
  parking_approach?: string | null;
  parking_latitude?: number | null;
  parking_longitude?: number | null;
  approach_elevation_gain_m?: number | null;
  approach_estimated_time?: number | null;
  approach_length_km?: number | null;
  approach_description: string;
  created_by?: string | null;
  created_at?: string | null;
  like_count: number;
}

export interface RouteDetail extends RouteSummary {
  verified: boolean;
  gear: RouteGear | null;
  basic_gear: string[];
  images: RouteImage[];
}

export interface RoutePage {
  items: RouteSummary[];
  total: number;
  limit: number;
  offset: number;
}

export interface RoutePayload {
  name: string;
  mountain_id: string;
  route_type: RouteType;
  climbing_difficulty: string | null;
  winter_grade: string | null;
  ice_climbing_grade: string | null;
  avarge_slope: string | null;
  max_slope: string | null;
  ski_grade: string | null;
  requires_winter_gear: boolean;
  route_elevation_gain_m: number;
  estimated_time_min: number;
  description: string;
  parking_approach: string | null;
  parking_latitude: number | null;
  parking_longitude: number | null;
  approach_elevation_gain_m: number | null;
  approach_estimated_time: number | null;
  approach_length_km: number | null;
  approach_description: string;
  gear: RouteGear | null;
}

export interface HutPayload {
  name: string;
  description: string;
  mountain_group: string | null;
  mountain_id: string | null;
  elevation_m: number;
  latitude: number | null;
  longitude: number | null;
  access_description: string | null;
  capacity: number;
  price_per_night: number;
  // Meseci 1-12; oboje null = odprta vse leto.
  open_from_month: number | null;
  open_to_month: number | null;
  has_food: boolean;
  has_water: boolean;
  has_shower: boolean;
  has_electricity: boolean;
  has_wifi: boolean;
  has_winter_room: boolean;
  accepts_cards: boolean;
  dogs_allowed: boolean;
  phone: string | null;
  email: string | null;
  website: string | null;
}

export interface Hut extends HutPayload {
  id: string;
  created_at?: string | null;
}

export interface DayAvailability {
  date: string; // LLLL-MM-DD
  open: boolean;
  free_beds: number;
}

export interface HutAvailability {
  hut_id: string;
  capacity: number;
  today: string;
  last_check_in: string;
  max_nights: number;
  max_guests: number;
  days: DayAvailability[];
}

export interface ReservationPayload {
  check_in: string;
  check_out: string;
  guests: number;
  note: string | null;
}

export interface Reservation {
  id: string;
  code: string;
  hut_id: string;
  hut_name: string;
  hut_elevation_m: number;
  user_id: string;
  username: string;
  check_in: string;
  check_out: string;
  nights: number;
  guests: number;
  price_per_night: number;
  total_price: number;
  status: "confirmed" | "cancelled";
  note?: string | null;
  created_at?: string | null;
  cancelled_at?: string | null;
  can_cancel: boolean;
}

// Datoteka, izbrana iz galerije ali posneta s kamero (za nalaganje slik).
export interface PickedImage {
  uri: string;
  name: string;
  type: string;
}
