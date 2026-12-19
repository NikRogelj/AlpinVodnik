import type { LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, radius } from "../../theme";

// Temno-prosojna ("dark glass") naslovna pasica za vrh strani - nad fotografijo v ozadju.
interface PageHeroProps {
  icon?: LucideIcon;
  badge?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export default function PageHero({ icon: Icon, badge, title, subtitle, actions }: PageHeroProps) {
  return (
    <View style={styles.hero}>
      <View style={styles.row}>
        {Icon && (
          <View style={styles.iconBox}>
            <Icon size={26} strokeWidth={1.5} color={colors.white} />
          </View>
        )}
        <View style={styles.flex}>
          {badge && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{badge}</Text>
            </View>
          )}
          <Text style={styles.title}>{title}</Text>
          {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
      </View>
      {actions && <View style={styles.actions}>{actions}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.whiteAlpha(0.2),
    backgroundColor: colors.inkAlpha(0.45),
    padding: 20,
    gap: 14,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  flex: { flex: 1 },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.whiteAlpha(0.15),
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: colors.mist,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeText: { fontSize: 11, fontWeight: "700", letterSpacing: 0.6, color: colors.ink, textTransform: "uppercase" },
  title: { marginTop: 6, fontSize: 28, fontWeight: "800", color: colors.white },
  subtitle: { marginTop: 2, fontSize: 13, color: colors.whiteAlpha(0.8) },
  actions: { flexDirection: "row", gap: 8 },
});
