import { router } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radius } from "../theme";
import type { Reservation } from "../types/api";
import { formatDate, todayIso } from "../utils/dates";
import { formatEur, guestsLabel, nightsLabel } from "../utils/format";

export function reservationState(reservation: Reservation) {
  if (reservation.status === "cancelled") {
    return { label: "Preklicana", bg: colors.red100, fg: colors.red800 };
  }
  if (reservation.check_out <= todayIso()) {
    return { label: "Zaključena", bg: colors.inkAlpha(0.08), fg: colors.inkAlpha(0.7) };
  }
  return { label: "Potrjena", bg: "#DCFCE7", fg: colors.green700 };
}

export function isUpcoming(reservation: Reservation): boolean {
  return reservation.status === "confirmed" && reservation.check_out > todayIso();
}

export function StatusBadge({ reservation }: { reservation: Reservation }) {
  const state = reservationState(reservation);
  return (
    <View style={[styles.badge, { backgroundColor: state.bg }]}>
      <Text style={[styles.badgeText, { color: state.fg }]}>{state.label}</Text>
    </View>
  );
}

interface Props {
  reservation: Reservation;
  // V admin pregledu koče namesto imena koče pokažemo uporabnika.
  showUser?: boolean;
}

export default function ReservationCard({ reservation, showUser }: Props) {
  return (
    <Pressable
      onPress={() => router.push(`/reservation/${reservation.id}` as never)}
      style={({ pressed }) => [styles.card, pressed && { backgroundColor: colors.mist }]}
    >
      <View style={styles.flex}>
        <Text style={styles.title}>{showUser ? reservation.username : reservation.hut_name}</Text>
        <Text style={styles.dates}>
          {formatDate(reservation.check_in)} – {formatDate(reservation.check_out)}
        </Text>
        <Text style={styles.sub}>
          {nightsLabel(reservation.nights)} · {guestsLabel(reservation.guests)} ·{" "}
          {formatEur(reservation.total_price)}
        </Text>
        <View style={styles.bottom}>
          <StatusBadge reservation={reservation} />
          <Text style={styles.code}>{reservation.code}</Text>
        </View>
      </View>
      <ChevronRight size={20} color={colors.inkAlpha(0.3)} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.inkAlpha(0.12),
    borderRadius: radius.md,
    padding: 14,
  },
  title: { fontSize: 15, fontWeight: "700", color: colors.ink },
  dates: { fontSize: 14, color: colors.ink },
  sub: { fontSize: 13, color: colors.inkAlpha(0.6) },
  bottom: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6 },
  badge: { borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { fontSize: 11, fontWeight: "700" },
  code: { fontSize: 13, fontWeight: "700", letterSpacing: 1, color: colors.inkAlpha(0.7) },
});
