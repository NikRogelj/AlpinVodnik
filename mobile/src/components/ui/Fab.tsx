import { Plus } from "lucide-react-native";
import { Pressable, StyleSheet, Text } from "react-native";

import { colors, shadow } from "../../theme";

// Plavajoči gumb "Dodaj pot" (v spletni različici je bil v navigaciji).
export default function Fab({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.fab, pressed && { backgroundColor: colors.accent700 }]}
    >
      <Plus size={18} strokeWidth={2.2} color={colors.white} />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    right: 16,
    bottom: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 14,
    ...shadow.glass,
  },
  label: { fontSize: 14, fontWeight: "700", color: colors.white },
});
