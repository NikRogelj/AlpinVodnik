import { router } from "expo-router";
import {
  Clock,
  Gauge,
  Heart,
  Mountain,
  MountainSnow,
  Snowflake,
  TrendingUp,
  type LucideIcon,
} from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { ROUTE_TYPE_SHORT_LABELS, routeDifficulty } from "../constants/routes";
import { colors, radius, shadow } from "../theme";
import type { RouteSummary, RouteType } from "../types/api";
import Thumbnail from "./ui/Thumbnail";

const TYPE_ICONS: Record<RouteType, LucideIcon> = {
  summer_climbing: Mountain,
  winter_climbing: MountainSnow,
  ice_climbing: Snowflake,
  ski_mountainering: MountainSnow,
};

function Stat({ icon: Icon, text, bold }: { icon: LucideIcon; text: string; bold?: boolean }) {
  return (
    <View style={styles.stat}>
      <Icon size={14} strokeWidth={1.75} color={bold ? colors.ink : colors.slate500} />
      <Text style={[styles.statText, bold && { color: colors.ink, fontWeight: "600" }]}>{text}</Text>
    </View>
  );
}

export default function RouteCard({
  route,
  showMountain = false,
  onEdit,
}: {
  route: RouteSummary;
  showMountain?: boolean;
  // Če je podan, se na sliki prikaže gumb "Uredi" (Moje poti).
  onEdit?: () => void;
}) {
  const difficulty = routeDifficulty(route);
  const TypeIcon = TYPE_ICONS[route.route_type] ?? Mountain;
  const isIce = route.route_type === "ice_climbing";

  return (
    <Pressable
      onPress={() => router.push(`/route/${route.id}` as never)}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}
    >
      <View>
        <Thumbnail src={route.thumbnail_url} />
        <View style={[styles.pill, { left: 8 }]}>
          <TypeIcon size={13} strokeWidth={2} color={colors.white} />
          <Text style={styles.pillText}>
            {ROUTE_TYPE_SHORT_LABELS[route.route_type] || route.route_type}
          </Text>
        </View>
        {route.like_count > 0 && (
          <View style={[styles.pill, { right: onEdit ? 64 : 8 }]}>
            <Heart size={13} strokeWidth={2} color={colors.red400} fill={colors.red400} />
            <Text style={styles.pillText}>{route.like_count}</Text>
          </View>
        )}
        {onEdit && (
          <Pressable onPress={onEdit} style={styles.editButton} hitSlop={8}>
            <Text style={styles.editText}>Uredi</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{route.name}</Text>
          {difficulty ? (
            <View style={[styles.grade, isIce && { backgroundColor: colors.red50 }]}>
              <Text style={[styles.gradeText, isIce && { color: colors.red700 }]}>{difficulty}</Text>
            </View>
          ) : null}
        </View>

        {showMountain && route.mountain_id ? (
          <Text style={styles.mountain}>{route.mountain_id}</Text>
        ) : null}

        <View style={styles.stats}>
          {difficulty ? <Stat icon={Gauge} text={difficulty} /> : null}
          <Stat icon={TrendingUp} text={`${route.route_elevation_gain_m} m`} />
          <Stat icon={Clock} text={`${route.estimated_time_min} min`} />
          {route.requires_winter_gear ? <Stat icon={Snowflake} text="Zimska oprema" bold /> : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    overflow: "hidden",
    ...shadow.sm,
  },
  pill: {
    position: "absolute",
    top: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.inkAlpha(0.7),
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillText: { fontSize: 12, fontWeight: "600", color: colors.white },
  editButton: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: "rgba(255,255,255,0.92)",
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  editText: { fontSize: 12, fontWeight: "600", color: colors.alpine[700] },
  body: { padding: 14 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 },
  title: { flex: 1, fontSize: 16, fontWeight: "700", color: colors.ink },
  grade: {
    backgroundColor: colors.mist,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  gradeText: { fontSize: 12, fontWeight: "700", color: colors.ink },
  mountain: { marginTop: 2, fontSize: 13, color: colors.slate500 },
  stats: { marginTop: 10, flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 6 },
  stat: { flexDirection: "row", alignItems: "center", gap: 5 },
  statText: { fontSize: 12, color: colors.slate500 },
});
