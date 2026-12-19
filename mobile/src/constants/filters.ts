// Stanje filtrov na zaslonu "Vse poti". Vse vrednosti so nizi (kot v spletni različici),
// route_types je seznam izbranih vrst smeri.
export interface RouteFilterState {
  q: string;
  route_types: string[];
  mountain_group: string;
  requires_winter_gear: string;
  gain_from: string;
  gain_to: string;
  time_from: string;
  time_to: string;
  approach_gain_from: string;
  approach_gain_to: string;
  approach_time_from: string;
  approach_time_to: string;
  approach_length_from: string;
  approach_length_to: string;
  climbing_grade_from: string;
  climbing_grade_to: string;
  winter_grade_from: string;
  winter_grade_to: string;
  ice_grade_from: string;
  ice_grade_to: string;
  ski_grade_from: string;
  ski_grade_to: string;
  avg_slope_from: string;
  avg_slope_to: string;
  max_slope_from: string;
  max_slope_to: string;
  sort_by: string;
  order: string;
}

export const EMPTY_FILTERS: RouteFilterState = {
  q: "",
  route_types: [],
  mountain_group: "",
  requires_winter_gear: "",
  gain_from: "",
  gain_to: "",
  time_from: "",
  time_to: "",
  approach_gain_from: "",
  approach_gain_to: "",
  approach_time_from: "",
  approach_time_to: "",
  approach_length_from: "",
  approach_length_to: "",
  climbing_grade_from: "",
  climbing_grade_to: "",
  winter_grade_from: "",
  winter_grade_to: "",
  ice_grade_from: "",
  ice_grade_to: "",
  ski_grade_from: "",
  ski_grade_to: "",
  avg_slope_from: "",
  avg_slope_to: "",
  max_slope_from: "",
  max_slope_to: "",
  sort_by: "name",
  order: "asc",
};

// Število aktivnih filtrov (brez iskalnega niza in razvrščanja) za značko na gumbu.
export function countActiveFilters(filters: RouteFilterState): number {
  let count = 0;
  for (const [key, value] of Object.entries(filters)) {
    if (key === "q" || key === "sort_by" || key === "order") continue;
    if (Array.isArray(value) ? value.length > 0 : value !== "") count += 1;
  }
  return count;
}
