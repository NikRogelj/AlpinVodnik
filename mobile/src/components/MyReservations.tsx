import { router } from "expo-router";
import { Ticket } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "../theme";
import type { useMyReservations } from "../utils/useReservations";
import ReservationCard, { isUpcoming } from "./ReservationCard";
import Button from "./ui/Button";
import GlassCard from "./ui/GlassCard";
import Notice from "./ui/Notice";

// Razdelek "Moje rezervacije" na profilu.
export default function MyReservations({
  state,
}: {
  state: ReturnType<typeof useMyReservations>;
}) {
  const { reservations, isLoading, warning, error } = state;
  const [showPast, setShowPast] = useState(false);

  const upcoming = reservations
    .filter(isUpcoming)
    .sort((a, b) => a.check_in.localeCompare(b.check_in));
  const past = reservations
    .filter((r) => !isUpcoming(r))
    .sort((a, b) => b.check_in.localeCompare(a.check_in));

  return (
    <GlassCard style={styles.card}>
      <View style={styles.titleRow}>
        <Ticket size={20} strokeWidth={1.75} color={colors.accent} />
        <Text style={styles.title}>Moje rezervacije</Text>
      </View>

      <Notice tone="warning">{warning}</Notice>
      {error ? <Notice>{`Napaka pri nalaganju rezervacij: ${error}`}</Notice> : null}
      {isLoading && <ActivityIndicator color={colors.ink} />}

      {!isLoading && !error && upcoming.length === 0 && (
        <>
          <Text style={styles.empty}>Nimaš prihajajočih rezervacij.</Text>
          <Button title="Poišči kočo" variant="secondary" onPress={() => router.push("/huts" as never)} />
        </>
      )}
      {upcoming.map((reservation) => (
        <ReservationCard key={reservation.id} reservation={reservation} />
      ))}

      {past.length > 0 && (
        <>
          <Pressable onPress={() => setShowPast(!showPast)} hitSlop={8} accessibilityRole="button">
            <Text style={styles.toggle}>
              {showPast ? "Skrij" : "Pokaži"} pretekle in preklicane ({past.length})
            </Text>
          </Pressable>
          {showPast && past.map((r) => <ReservationCard key={r.id} reservation={r} />)}
        </>
      )}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontSize: 19, fontWeight: "700", color: colors.ink },
  empty: { fontSize: 14, color: colors.inkAlpha(0.6) },
  toggle: { fontSize: 14, fontWeight: "600", color: colors.accent },
});
