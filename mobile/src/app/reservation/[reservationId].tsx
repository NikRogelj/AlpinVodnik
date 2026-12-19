import { router, useLocalSearchParams } from "expo-router";
import { CheckCircle2 } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Text, View } from "react-native";

import { ApiError } from "../../api/client";
import { cancelReservation } from "../../api/reservations";
import { StatusBadge } from "../../components/ReservationCard";
import Button from "../../components/ui/Button";
import GlassCard from "../../components/ui/GlassCard";
import LoginPrompt from "../../components/ui/LoginPrompt";
import Notice from "../../components/ui/Notice";
import Screen from "../../components/ui/Screen";
import { useAuth } from "../../context/AuthContext";
import { colors, radius } from "../../theme";
import { formatDate } from "../../utils/dates";
import { formatEur, guestsLabel, nightsLabel } from "../../utils/format";
import { cacheReservation } from "../../utils/reservationCache";
import { useReservation } from "../../utils/useReservations";

// Potrdilo o rezervaciji (vidno tudi brez povezave).
export default function ReservationScreen() {
  const { reservationId, created } = useLocalSearchParams<{ reservationId: string; created?: string }>();
  const { user, token } = useAuth();
  const { reservation, setReservation, isLoading, isRefreshing, warning, error, reload } =
    useReservation(reservationId);

  const [cancelError, setCancelError] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);

  if (!user || !token) {
    return <LoginPrompt message="Za ogled rezervacije se moraš prijaviti." />;
  }

  async function cancel() {
    setIsCancelling(true);
    setCancelError("");
    try {
      const updated = await cancelReservation(reservationId, token as string);
      if (updated.user_id === user?.id) await cacheReservation(updated.user_id, updated);
      setReservation(updated);
    } catch (err) {
      setCancelError(
        err instanceof ApiError && err.status === 401
          ? "Seja je potekla. Prijavi se znova."
          : err instanceof Error
            ? err.message
            : "Preklic ni uspel."
      );
      reload();
    } finally {
      setIsCancelling(false);
    }
  }

  function confirmCancel() {
    Alert.alert("Preklic rezervacije", "Si prepričan, da želiš preklicati to rezervacijo?", [
      { text: "Ne", style: "cancel" },
      { text: "Prekliči rezervacijo", style: "destructive", onPress: cancel },
    ]);
  }

  return (
    <Screen scroll refreshing={isRefreshing} onRefresh={reload}>
      {isLoading && <ActivityIndicator color={colors.white} />}
      {error ? <Notice>{`Napaka pri nalaganju rezervacije: ${error}`}</Notice> : null}
      <Notice tone="warning">{warning}</Notice>
      {created && reservation?.status === "confirmed" ? (
        <Notice tone="success">Rezervacija je potrjena. Najdeš jo tudi na svojem profilu.</Notice>
      ) : null}

      {reservation && (
        <GlassCard style={styles.card}>
          <View style={styles.head}>
            <CheckCircle2
              size={28}
              color={reservation.status === "cancelled" ? colors.inkAlpha(0.3) : colors.green700}
            />
            <Text style={styles.heading}>Potrdilo o rezervaciji</Text>
          </View>

          <View style={styles.codeBox}>
            <Text style={styles.codeLabel}>Koda rezervacije</Text>
            <Text selectable style={styles.code}>
              {reservation.code}
            </Text>
            <StatusBadge reservation={reservation} />
          </View>

          <Text style={styles.hut}>{reservation.hut_name}</Text>
          <Text style={styles.sub}>{reservation.hut_elevation_m} m</Text>

          <Row label="Gost" value={reservation.username} />
          <Row label="Prihod" value={formatDate(reservation.check_in)} />
          <Row label="Odhod" value={formatDate(reservation.check_out)} />
          <Row label="Trajanje" value={nightsLabel(reservation.nights)} />
          <Row label="Število oseb" value={guestsLabel(reservation.guests)} />
          <Row label="Cena na osebo na noč" value={formatEur(reservation.price_per_night)} />
          {reservation.note ? <Row label="Opomba" value={reservation.note} /> : null}

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Skupaj (plačilo v koči)</Text>
            <Text style={styles.total}>{formatEur(reservation.total_price)}</Text>
          </View>

          {reservation.created_at ? (
            <Text style={styles.sub}>
              Rezervirano {new Date(reservation.created_at).toLocaleDateString("sl-SI")}
            </Text>
          ) : null}
          {reservation.cancelled_at ? (
            <Text style={styles.sub}>
              Preklicano {new Date(reservation.cancelled_at).toLocaleDateString("sl-SI")}
            </Text>
          ) : null}

          <Button
            title="Poglej kočo"
            variant="secondary"
            onPress={() => router.push(`/hut/${reservation.hut_id}` as never)}
          />
          <Notice>{cancelError}</Notice>
          {reservation.can_cancel && (
            <Button
              title="Prekliči rezervacijo"
              variant="danger"
              onPress={confirmCancel}
              loading={isCancelling}
            />
          )}
        </GlassCard>
      )}
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10 },
  head: { flexDirection: "row", alignItems: "center", gap: 10 },
  heading: { flex: 1, fontSize: 20, fontWeight: "800", color: colors.ink },
  codeBox: {
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.mist,
    borderRadius: radius.md,
    paddingVertical: 16,
  },
  codeLabel: { fontSize: 11, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase", color: colors.inkAlpha(0.55) },
  code: { fontSize: 30, fontWeight: "800", letterSpacing: 3, color: colors.ink },
  hut: { fontSize: 18, fontWeight: "700", color: colors.alpine[900] },
  sub: { fontSize: 13, color: colors.alpine[500] },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.inkAlpha(0.15),
    paddingTop: 8,
  },
  label: { fontSize: 14, color: colors.inkAlpha(0.6) },
  value: { flexShrink: 1, textAlign: "right", fontSize: 14, fontWeight: "600", color: colors.ink },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: 12,
    borderTopWidth: 2,
    borderTopColor: colors.ink,
    paddingTop: 10,
  },
  totalLabel: { flexShrink: 1, fontSize: 15, fontWeight: "700", color: colors.ink },
  total: { fontSize: 24, fontWeight: "800", color: colors.ink },
});
