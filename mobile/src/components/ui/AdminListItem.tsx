import { router } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radius } from "../../theme";

// Vrstica v admin seznamih (poti/uporabniki/gore) - dotik vodi do urejanja.
export default function AdminListItem({
  href,
  title,
  subtitle,
  badge,
  badgeStyle,
}: {
  href: string;
  title: string;
  subtitle?: string;
  badge?: string;
  badgeStyle?: "default" | "warning" | "accent";
}) {
  const badgeColors =
    badgeStyle === "warning"
      ? { bg: colors.amber50, fg: colors.amber700 }
      : badgeStyle === "accent"
        ? { bg: "rgba(37, 99, 235, 0.1)", fg: colors.accent }
        : { bg: colors.mist, fg: colors.ink };

  return (
    <Pressable
      onPress={() => router.push(href as never)}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.mist }]}
    >
      <View style={styles.texts}>
        <Text numberOfLines={1} style={styles.title}>
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.right}>
        {badge ? (
          <View style={[styles.badge, { backgroundColor: badgeColors.bg }]}>
            <Text style={[styles.badgeText, { color: badgeColors.fg }]}>{badge}</Text>
          </View>
        ) : null}
        <ChevronRight size={18} color={colors.inkAlpha(0.3)} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.inkAlpha(0.15),
  },
  texts: { flex: 1 },
  title: { fontSize: 15, fontWeight: "600", color: colors.ink },
  subtitle: { fontSize: 13, color: colors.inkAlpha(0.55) },
  right: { flexDirection: "row", alignItems: "center", gap: 8 },
  badge: { borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 11, fontWeight: "700" },
});
