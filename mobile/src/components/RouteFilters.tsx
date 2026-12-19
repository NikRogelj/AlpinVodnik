import {
  ArrowUpDown,
  ArrowUpRight,
  Clock,
  Gauge,
  MapPin,
  Mountain,
  Ruler,
  Snowflake,
  TrendingUp,
  type LucideIcon,
} from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import type { RouteFilterState } from "../constants/filters";
import {
  GRADE_SCALES_BY_TYPE,
  ROUTE_TYPE_LABELS,
  ROUTE_TYPES,
  SORT_OPTIONS,
} from "../constants/routes";
import { colors, radius } from "../theme";
import Button from "./ui/Button";
import { TextField } from "./ui/Field";
import FullScreenModal from "./ui/FullScreenModal";
import SelectField from "./ui/SelectField";

function FilterField({
  label,
  icon: Icon,
  children,
}: {
  label: string;
  icon?: LucideIcon;
  children: ReactNode;
}) {
  return (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        {Icon && <Icon size={14} strokeWidth={1.75} color={colors.inkAlpha(0.6)} />}
        <Text style={styles.label}>{label}</Text>
      </View>
      {children}
    </View>
  );
}

function RangeInputs({
  fromValue,
  toValue,
  onFromChange,
  onToChange,
  decimal,
}: {
  fromValue: string;
  toValue: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  decimal?: boolean;
}) {
  const keyboardType = decimal ? "decimal-pad" : "number-pad";
  return (
    <View style={styles.rangeRow}>
      <TextField
        style={styles.flex}
        keyboardType={keyboardType}
        value={fromValue}
        onChangeText={onFromChange}
        placeholder="od"
      />
      <Text style={styles.dash}>–</Text>
      <TextField
        style={styles.flex}
        keyboardType={keyboardType}
        value={toValue}
        onChangeText={onToChange}
        placeholder="do"
      />
    </View>
  );
}

function GradeRangeSelect({
  scale,
  label,
  fromValue,
  toValue,
  onFromChange,
  onToChange,
}: {
  scale: string[];
  label: string;
  fromValue: string;
  toValue: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
}) {
  const fromOptions = [{ value: "", label: "od" }, ...scale.map((g) => ({ value: g, label: g }))];
  const toOptions = [{ value: "", label: "do" }, ...scale.map((g) => ({ value: g, label: g }))];
  return (
    <View style={styles.rangeRow}>
      <SelectField flex value={fromValue} options={fromOptions} onChange={onFromChange} title={`${label} - od`} />
      <Text style={styles.dash}>–</Text>
      <SelectField flex value={toValue} options={toOptions} onChange={onToChange} title={`${label} - do`} />
    </View>
  );
}

interface RouteFiltersProps {
  visible: boolean;
  filters: RouteFilterState;
  onChange: (filters: RouteFilterState) => void;
  onApply: () => void;
  onReset: () => void;
  onClose: () => void;
}

// Filtri so na telefonu v celozaslonskem oknu (na webu so bili stranska vrstica).
export default function RouteFilters({
  visible,
  filters,
  onChange,
  onApply,
  onReset,
  onClose,
}: RouteFiltersProps) {
  function set<K extends keyof RouteFilterState>(key: K, value: RouteFilterState[K]) {
    onChange({ ...filters, [key]: value });
  }

  function setText(key: keyof RouteFilterState) {
    return (value: string) => onChange({ ...filters, [key]: value });
  }

  function toggleRouteType(type: string) {
    const current = filters.route_types;
    set(
      "route_types",
      current.includes(type) ? current.filter((t) => t !== type) : [...current, type]
    );
  }

  return (
    <FullScreenModal visible={visible} title="Filtri in razvrščanje" onClose={onClose}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <FilterField label="Vrsta smeri" icon={Mountain}>
          <View style={styles.chips}>
            {ROUTE_TYPES.map((type) => {
              const active = filters.route_types.includes(type);
              return (
                <Pressable
                  key={type}
                  onPress={() => toggleRouteType(type)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {ROUTE_TYPE_LABELS[type]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </FilterField>

        <FilterField label="Gorska skupina" icon={MapPin}>
          <TextField
            value={filters.mountain_group}
            onChangeText={setText("mountain_group")}
            placeholder="npr. Kamniško-Savinjske Alpe"
          />
        </FilterField>

        <FilterField label="Zimska oprema" icon={Snowflake}>
          <SelectField
            value={filters.requires_winter_gear}
            onChange={setText("requires_winter_gear")}
            title="Zimska oprema"
            options={[
              { value: "", label: "Ni pomembno" },
              { value: "true", label: "Zahtevana" },
              { value: "false", label: "Ni zahtevana" },
            ]}
          />
        </FilterField>

        <FilterField label="Višinska razlika smeri [m]" icon={TrendingUp}>
          <RangeInputs
            fromValue={filters.gain_from}
            toValue={filters.gain_to}
            onFromChange={setText("gain_from")}
            onToChange={setText("gain_to")}
          />
        </FilterField>

        <FilterField label="Čas smeri [min]" icon={Clock}>
          <RangeInputs
            fromValue={filters.time_from}
            toValue={filters.time_to}
            onFromChange={setText("time_from")}
            onToChange={setText("time_to")}
          />
        </FilterField>

        <FilterField label="Višinska razlika dostopa [m]" icon={TrendingUp}>
          <RangeInputs
            fromValue={filters.approach_gain_from}
            toValue={filters.approach_gain_to}
            onFromChange={setText("approach_gain_from")}
            onToChange={setText("approach_gain_to")}
          />
        </FilterField>

        <FilterField label="Čas dostopa [min]" icon={Clock}>
          <RangeInputs
            fromValue={filters.approach_time_from}
            toValue={filters.approach_time_to}
            onFromChange={setText("approach_time_from")}
            onToChange={setText("approach_time_to")}
          />
        </FilterField>

        <FilterField label="Dolžina dostopa [km]" icon={Ruler}>
          <RangeInputs
            decimal
            fromValue={filters.approach_length_from}
            toValue={filters.approach_length_to}
            onFromChange={setText("approach_length_from")}
            onToChange={setText("approach_length_to")}
          />
        </FilterField>

        {Object.entries(GRADE_SCALES_BY_TYPE).map(([type, { scale, label, fromKey, toKey }]) => (
          <FilterField key={type} label={label} icon={Gauge}>
            <GradeRangeSelect
              scale={scale}
              label={label}
              fromValue={filters[fromKey as keyof RouteFilterState] as string}
              toValue={filters[toKey as keyof RouteFilterState] as string}
              onFromChange={setText(fromKey as keyof RouteFilterState)}
              onToChange={setText(toKey as keyof RouteFilterState)}
            />
          </FilterField>
        ))}

        <FilterField label="Povprečni naklon [°] (turno smučanje)" icon={ArrowUpRight}>
          <RangeInputs
            fromValue={filters.avg_slope_from}
            toValue={filters.avg_slope_to}
            onFromChange={setText("avg_slope_from")}
            onToChange={setText("avg_slope_to")}
          />
        </FilterField>

        <FilterField label="Maksimalni naklon [°] (turno smučanje)" icon={ArrowUpRight}>
          <RangeInputs
            fromValue={filters.max_slope_from}
            toValue={filters.max_slope_to}
            onFromChange={setText("max_slope_from")}
            onToChange={setText("max_slope_to")}
          />
        </FilterField>

        <FilterField label="Razvrsti po" icon={ArrowUpDown}>
          <SelectField
            value={filters.sort_by}
            onChange={setText("sort_by")}
            title="Razvrsti po"
            options={SORT_OPTIONS}
          />
          <SelectField
            value={filters.order}
            onChange={setText("order")}
            title="Vrstni red"
            options={[
              { value: "asc", label: "Naraščajoče" },
              { value: "desc", label: "Padajoče" },
            ]}
          />
        </FilterField>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="Išči poti"
          variant="dark"
          style={styles.flex}
          onPress={() => {
            onApply();
            onClose();
          }}
        />
        <Button title="Počisti" variant="secondary" onPress={onReset} />
      </View>
    </FullScreenModal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, gap: 18, paddingBottom: 24 },
  field: { gap: 8 },
  labelRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  label: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    color: colors.inkAlpha(0.6),
  },
  rangeRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  dash: { color: colors.inkAlpha(0.3) },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: colors.inkAlpha(0.2),
    backgroundColor: colors.white,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontSize: 13, color: colors.inkAlpha(0.8) },
  chipTextActive: { color: colors.white, fontWeight: "600" },
  footer: {
    flexDirection: "row",
    gap: 10,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: colors.inkAlpha(0.1),
    backgroundColor: colors.white,
  },
});
