import { StyleSheet, Text, View } from "react-native";

import { gearRows } from "../constants/gear";
import { colors, radius } from "../theme";
import type { RouteGear } from "../types/api";

// Osnovna oprema (po vrsti smeri) in tehnična oprema za to smer.
export default function RouteGearView({
  basicGear,
  gear,
}: {
  basicGear: string[];
  gear: RouteGear | null;
}) {
  const rows = gear ? gearRows(gear) : [];

  return (
    <View style={styles.wrapper}>
      <Text style={styles.heading}>Osnovna oprema</Text>
      <View style={styles.chips}>
        {basicGear.map((item) => (
          <Text key={item} style={styles.chip}>
            {item}
          </Text>
        ))}
      </View>

      <Text style={styles.heading}>Oprema za to smer</Text>
      <View style={styles.table}>
        {rows.map((row) => (
          <View key={row.label} style={styles.row}>
            <Text style={styles.label}>{row.label}</Text>
            <Text style={styles.value}>{row.value}</Text>
          </View>
        ))}
        {rows.length === 0 && (
          <Text style={styles.empty}>Podatki o tehnični opremi za to smer niso vneseni.</Text>
        )}
        {gear?.note ? <Text style={styles.note}>{gear.note}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 10 },
  heading: { fontSize: 14, fontWeight: "700", color: colors.ink },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.lg,
    overflow: "hidden",
    backgroundColor: "rgba(220,235,250,0.85)",
    fontSize: 13,
    fontWeight: "500",
    color: colors.ink,
  },
  table: {
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 6 },
  label: { fontSize: 14, color: colors.inkAlpha(0.6) },
  value: { flex: 1, textAlign: "right", fontSize: 14, fontWeight: "600", color: colors.ink },
  empty: { paddingVertical: 6, fontSize: 14, color: colors.inkAlpha(0.6) },
  note: { paddingVertical: 6, fontSize: 13, fontStyle: "italic", color: colors.inkAlpha(0.7) },
});
