import { router } from "expo-router";
import { CalendarDays, Minus, Plus } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { ApiError } from "../api/client";
import { createReservation, listMyReservations } from "../api/reservations";
import { useAuth } from "../context/AuthContext";
import { colors, radius } from "../theme";
import type { Hut, HutAvailability, Reservation, ReservationPayload } from "../types/api";
import { canArrive, canStay, indexDays, type Stay } from "../utils/availability";
import { daysBetween, formatDate } from "../utils/dates";
import { formatEur, guestsLabel, nightsLabel } from "../utils/format";
import { cacheReservation } from "../utils/reservationCache";
import AvailabilityCalendar from "./AvailabilityCalendar";
import Button from "./ui/Button";
import { Field, TextField } from "./ui/Field";
import GlassCard from "./ui/GlassCard";
import Notice from "./ui/Notice";

const EMPTY: Stay = { checkIn: null, checkOut: null };

interface Props {
  hut: Hut;
  availability: HutAvailability;
  // Ponovno naloži prosta ležišča (po rezervaciji ali če nas je kdo prehitel).
  onChanged: () => void;
}

export default function BookingCard({ hut, availability, onChanged }: Props) {
  const { user, token } = useAuth();

  const [guests, setGuests] = useState(1);
  const [stay, setStay] = useState<Stay>(EMPTY);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [sessionExpired, setSessionExpired] = useState(false);
  const [isBooking, setIsBooking] = useState(false);

  const days = useMemo(() => indexDays(availability), [availability]);
  const { checkIn, checkOut } = stay;
  const nights = checkIn && checkOut ? daysBetween(checkIn, checkOut) : 0;
  const valid = Boolean(checkIn && checkOut && canStay(availability, days, checkIn, checkOut, guests));
  // Izbira je lahko postala neveljavna (več oseb ali pa je nekdo rezerviral pred nami).
  const stale = Boolean(checkIn && (checkOut ? !valid : !canArrive(availability, days, checkIn, guests)));
  // Računamo v centih, da ni napak pri zaokroževanju.
  const total = (Math.round(hut.price_per_night * 100) * nights * guests) / 100;

  function changeGuests(next: number) {
    setGuests(next);
    setError("");
  }

  async function findExisting(payload: ReservationPayload): Promise<Reservation | null> {
    try {
      const mine = await listMyReservations(token as string);
      return (
        mine.find(
          (r) =>
            r.hut_id === hut.id &&
            r.status === "confirmed" &&
            r.check_in === payload.check_in &&
            r.check_out === payload.check_out &&
            r.guests === payload.guests
        ) ?? null
      );
    } catch {
      return null;
    }
  }

  async function finish(reservation: Reservation) {
    await cacheReservation(reservation.user_id, reservation);
    setStay(EMPTY);
    setNote("");
    onChanged();
    router.push(`/reservation/${reservation.id}?created=1` as never);
  }

  async function book(payload: ReservationPayload) {
    setIsBooking(true);
    setError("");
    setSessionExpired(false);
    try {
      await finish(await createReservation(hut.id, payload, token as string));
    } catch (err) {
      const status = err instanceof ApiError ? err.status : -1;
      if (status === 0) {
        // Odgovor se je lahko izgubil, rezervacija pa vseeno nastala - preverimo.
        const existing = await findExisting(payload);
        if (existing) {
          await finish(existing);
          return;
        }
        setError(
          "Povezava je bila prekinjena. Preden poskusiš znova, preveri »Moje rezervacije« na profilu."
        );
      } else if (status === 401) {
        setSessionExpired(true);
        setError("Seja je potekla. Prijavi se znova.");
      } else {
        setError(err instanceof Error ? err.message : "Rezervacija ni uspela.");
        if (status === 409) onChanged();
      }
    } finally {
      setIsBooking(false);
    }
  }

  function confirm() {
    if (!checkIn || !checkOut || !valid) return;
    const payload: ReservationPayload = {
      check_in: checkIn,
      check_out: checkOut,
      guests,
      note: note.trim() || null,
    };
    Alert.alert(
      "Potrdi rezervacijo",
      `${hut.name}\n${formatDate(checkIn)} – ${formatDate(checkOut)}\n${nightsLabel(nights)}, ${guestsLabel(
        guests
      )}\nSkupaj ${formatEur(total)} (plačilo v koči)`,
      [
        { text: "Nazaj", style: "cancel" },
        { text: "Rezerviraj", onPress: () => book(payload) },
      ]
    );
  }

  return (
    <GlassCard style={styles.card}>
      <View style={styles.titleRow}>
        <CalendarDays size={20} strokeWidth={1.75} color={colors.accent} />
        <Text style={styles.title}>Rezervacija</Text>
      </View>

      <View style={styles.stepperRow}>
        <Text style={styles.stepperLabel}>Število oseb</Text>
        <StepButton
          label="Manj oseb"
          disabled={guests <= 1}
          onPress={() => changeGuests(guests - 1)}
          icon={<Minus size={18} color={colors.ink} />}
        />
        <Text style={styles.stepperValue}>{guests}</Text>
        <StepButton
          label="Več oseb"
          disabled={guests >= availability.max_guests}
          onPress={() => changeGuests(guests + 1)}
          icon={<Plus size={18} color={colors.ink} />}
        />
      </View>

      <Text style={styles.hint}>
        {!checkIn ? "Izberi dan prihoda." : !checkOut ? "Izberi dan odhoda." : "Termin je izbran."}
      </Text>

      <AvailabilityCalendar
        availability={availability}
        guests={guests}
        stay={stay}
        onChange={(next) => {
          setStay(next);
          setError("");
        }}
      />

      {checkIn && (
        <View style={styles.summary}>
          <SummaryRow label="Prihod" value={formatDate(checkIn)} />
          <SummaryRow label="Odhod" value={checkOut ? formatDate(checkOut) : "—"} />
          {valid && (
            <>
              <SummaryRow
                label={`${nightsLabel(nights)} × ${guestsLabel(guests)} × ${formatEur(hut.price_per_night)}`}
                value=""
              />
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Skupaj</Text>
                <Text style={styles.totalValue}>{formatEur(total)}</Text>
              </View>
            </>
          )}
          <Pressable onPress={() => setStay(EMPTY)} hitSlop={8}>
            <Text style={styles.clear}>Počisti izbiro</Text>
          </Pressable>
        </View>
      )}

      <Notice tone="warning">
        {stale ? "V izbranem terminu ni dovolj prostora za toliko oseb. Izberi drug termin." : null}
      </Notice>

      {valid && (
        <Field label="Opomba za kočo (neobvezno)">
          <TextField
            value={note}
            onChangeText={setNote}
            placeholder="npr. pozen prihod"
            autoCapitalize="sentences"
            maxLength={500}
          />
        </Field>
      )}

      <Notice>{error}</Notice>

      {!user ? (
        <Button title="Prijavi se za rezervacijo" onPress={() => router.push("/login?next=back" as never)} />
      ) : (
        <>
          {sessionExpired && (
            <Button
              title="Prijava"
              variant="secondary"
              onPress={() => router.push("/login?next=back" as never)}
            />
          )}
          <Button title="Rezerviraj" onPress={confirm} disabled={!valid} loading={isBooking} />
          <Text style={styles.small}>
            Plačilo v koči. Rezervacijo lahko brezplačno prekličeš do dneva pred prihodom.
          </Text>
        </>
      )}
    </GlassCard>
  );
}

function StepButton({
  label,
  icon,
  disabled,
  onPress,
}: {
  label: string;
  icon: React.ReactNode;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.step, disabled && styles.stepDisabled]}
    >
      {icon}
    </Pressable>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 14 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontSize: 19, fontWeight: "700", color: colors.ink },
  stepperRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  stepperLabel: { flex: 1, fontSize: 15, color: colors.ink },
  stepperValue: { minWidth: 28, textAlign: "center", fontSize: 18, fontWeight: "800", color: colors.ink },
  step: {
    width: 40,
    height: 40,
    borderRadius: radius.sm + 2,
    backgroundColor: colors.mist,
    alignItems: "center",
    justifyContent: "center",
  },
  stepDisabled: { opacity: 0.35 },
  hint: { fontSize: 14, fontWeight: "600", color: colors.accent },
  summary: { gap: 6, backgroundColor: colors.mist, borderRadius: radius.md, padding: 14 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  summaryLabel: { fontSize: 14, color: colors.inkAlpha(0.7) },
  summaryValue: { fontSize: 14, fontWeight: "600", color: colors.ink },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    borderTopWidth: 1,
    borderTopColor: colors.inkAlpha(0.12),
    paddingTop: 8,
  },
  totalLabel: { fontSize: 16, fontWeight: "700", color: colors.ink },
  totalValue: { fontSize: 22, fontWeight: "800", color: colors.ink },
  clear: { fontSize: 13, fontWeight: "600", color: colors.accent },
  small: { fontSize: 12, textAlign: "center", color: colors.inkAlpha(0.55) },
});
