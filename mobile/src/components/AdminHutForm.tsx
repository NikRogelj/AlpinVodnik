import { router } from "expo-router";
import { AlertTriangle, CalendarDays, House, MapPin } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Text, View } from "react-native";

import { createHut, deleteHut, getHut, updateHut } from "../api/huts";
import { listMountains } from "../api/mountains";
import { AMENITIES, type AmenityKey } from "../constants/huts";
import { useAuth } from "../context/AuthContext";
import { colors } from "../theme";
import type { HutPayload, Mountain } from "../types/api";
import { MONTH_NAMES } from "../utils/dates";
import AdminGuard from "./AdminGuard";
import MapPickerModal from "./MapPickerModal";
import Button from "./ui/Button";
import CheckRow from "./ui/CheckRow";
import { Field, TextField } from "./ui/Field";
import GlassCard from "./ui/GlassCard";
import Notice from "./ui/Notice";
import Screen from "./ui/Screen";
import SelectField from "./ui/SelectField";

const TEXT_FIELDS = {
  name: "",
  description: "",
  mountain_group: "",
  mountain_id: "",
  elevation_m: "",
  access_description: "",
  capacity: "",
  price_per_night: "",
  open_from_month: "",
  open_to_month: "",
  phone: "",
  email: "",
  website: "",
};

type TextKey = keyof typeof TEXT_FIELDS;

const NO_AMENITIES = Object.fromEntries(AMENITIES.map((a) => [a.key, false])) as Record<AmenityKey, boolean>;

const MONTH_OPTIONS = [
  { value: "", label: "Vse leto" },
  ...MONTH_NAMES.map((name, i) => ({ value: String(i + 1), label: name })),
];

// Dovoli tudi decimalno vejico; prazen ali neveljaven vnos vrne NaN.
const toNumber = (text: string) => (text.trim() === "" ? NaN : Number(text.trim().replace(",", ".")));

export default function AdminHutForm({ hutId }: { hutId?: string }) {
  const isEditMode = Boolean(hutId);
  const { token } = useAuth();

  const [form, setForm] = useState(TEXT_FIELDS);
  const [amenities, setAmenities] = useState(NO_AMENITIES);
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [mountains, setMountains] = useState<Mountain[]>([]);
  const [mapOpen, setMapOpen] = useState(false);

  const [isLoading, setIsLoading] = useState(isEditMode);
  const [loadError, setLoadError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const set = (key: TextKey, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  useEffect(() => {
    listMountains()
      .then(setMountains)
      .catch(() => undefined); // brez seznama gora se koča še vedno da urejati
  }, []);

  useEffect(() => {
    if (!hutId) return;
    let cancelled = false;
    getHut(hutId)
      .then((hut) => {
        if (cancelled) return;
        setForm({
          name: hut.name,
          description: hut.description,
          mountain_group: hut.mountain_group ?? "",
          mountain_id: hut.mountain_id ?? "",
          elevation_m: String(hut.elevation_m),
          access_description: hut.access_description ?? "",
          capacity: String(hut.capacity),
          price_per_night: String(hut.price_per_night),
          open_from_month: hut.open_from_month ? String(hut.open_from_month) : "",
          open_to_month: hut.open_to_month ? String(hut.open_to_month) : "",
          phone: hut.phone ?? "",
          email: hut.email ?? "",
          website: hut.website ?? "",
        });
        setAmenities(
          Object.fromEntries(AMENITIES.map((a) => [a.key, hut[a.key]])) as Record<AmenityKey, boolean>
        );
        if (hut.latitude != null && hut.longitude != null) {
          setLocation({ latitude: hut.latitude, longitude: hut.longitude });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : "Prišlo je do napake.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [hutId]);

  async function handleSubmit() {
    if (!token) return;
    setSaveError("");

    const elevation = toNumber(form.elevation_m);
    const capacity = toNumber(form.capacity);
    const price = toNumber(form.price_per_night);
    if (!form.name.trim() || !form.description.trim()) {
      setSaveError("Ime in opis koče sta obvezna.");
      return;
    }
    if (!Number.isInteger(elevation) || elevation < 0) {
      setSaveError("Vnesi veljavno nadmorsko višino.");
      return;
    }
    if (!Number.isInteger(capacity) || capacity < 1) {
      setSaveError("Vnesi število ležišč (vsaj 1).");
      return;
    }
    if (!(price >= 0)) {
      setSaveError("Vnesi ceno nočitve.");
      return;
    }
    if (Boolean(form.open_from_month) !== Boolean(form.open_to_month)) {
      setSaveError("Za sezono izberi oba meseca ali pri obeh »Vse leto«.");
      return;
    }

    const payload: HutPayload = {
      name: form.name.trim(),
      description: form.description.trim(),
      mountain_group: form.mountain_group.trim() || null,
      mountain_id: form.mountain_id || null,
      elevation_m: elevation,
      latitude: location?.latitude ?? null,
      longitude: location?.longitude ?? null,
      access_description: form.access_description.trim() || null,
      capacity,
      price_per_night: Math.round(price * 100) / 100,
      open_from_month: form.open_from_month ? Number(form.open_from_month) : null,
      open_to_month: form.open_to_month ? Number(form.open_to_month) : null,
      ...amenities,
      phone: form.phone.trim() || null,
      email: form.email.trim() || null,
      website: form.website.trim() || null,
    };

    setIsSaving(true);
    try {
      if (hutId) await updateHut(hutId, payload, token);
      else await createHut(payload, token);
      router.back();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Shranjevanje ni uspelo.");
      setIsSaving(false);
    }
  }

  function handleDelete() {
    if (!hutId || !token) return;
    Alert.alert(
      "Izbris koče",
      `Si prepričan, da želiš izbrisati kočo "${form.name}"? Tega ni mogoče razveljaviti.`,
      [
        { text: "Prekliči", style: "cancel" },
        {
          text: "Izbriši",
          style: "destructive",
          onPress: async () => {
            setIsDeleting(true);
            setDeleteError("");
            try {
              await deleteHut(hutId, token);
              // Nazaj na seznam koč: zaslon izbrisane koče pod tem ne obstaja več.
              router.dismissTo("/admin/huts" as never);
            } catch (err) {
              setDeleteError(err instanceof Error ? err.message : "Brisanje ni uspelo.");
              setIsDeleting(false);
            }
          },
        },
      ]
    );
  }

  return (
    <AdminGuard>
      {isLoading ? (
        <Screen scroll>
          <ActivityIndicator color={colors.white} />
        </Screen>
      ) : loadError ? (
        <Screen scroll>
          <Notice>{`Napaka pri nalaganju: ${loadError}`}</Notice>
        </Screen>
      ) : (
        <Screen scroll>
          {hutId && (
            <Button
              title="Rezervacije te koče"
              variant="secondary"
              icon={<CalendarDays size={16} color={colors.ink} />}
              onPress={() => router.push(`/admin/huts/${hutId}/reservations` as never)}
            />
          )}

          <GlassCard style={styles.card}>
            <View style={styles.titleRow}>
              <House size={22} color={colors.accent} />
              <Text style={styles.title}>{isEditMode ? "Uredi kočo" : "Dodaj novo kočo"}</Text>
            </View>

            <Field label="Ime koče" required>
              <TextField autoCapitalize="words" value={form.name} onChangeText={(v) => set("name", v)} />
            </Field>
            <Field label="Opis" required>
              <TextField
                multiline
                autoCapitalize="sentences"
                value={form.description}
                onChangeText={(v) => set("description", v)}
              />
            </Field>
            <Field label="Ležišč" required>
              <TextField keyboardType="number-pad" value={form.capacity} onChangeText={(v) => set("capacity", v)} />
            </Field>
            <Field label="Cena na osebo na noč [€]" required>
              <TextField
                keyboardType="decimal-pad"
                value={form.price_per_night}
                onChangeText={(v) => set("price_per_night", v)}
              />
            </Field>
            <Field label="Nadmorska višina [m]" required>
              <TextField
                keyboardType="number-pad"
                value={form.elevation_m}
                onChangeText={(v) => set("elevation_m", v)}
              />
            </Field>
            <Field label="Gorska skupina">
              <TextField
                autoCapitalize="words"
                value={form.mountain_group}
                onChangeText={(v) => set("mountain_group", v)}
                placeholder="npr. Julijske Alpe"
              />
            </Field>
            <Field label="Bližnja gora" hint="Koča se prikaže na strani te gore.">
              <SelectField
                title="Bližnja gora"
                value={form.mountain_id}
                onChange={(v) => set("mountain_id", v)}
                placeholder="Brez"
                options={[
                  { value: "", label: "Brez" },
                  ...mountains.map((m) => ({ value: m.id, label: m.name })),
                ]}
              />
            </Field>

            <Field label="Sezona od">
              <SelectField
                title="Odprta od"
                value={form.open_from_month}
                onChange={(v) => set("open_from_month", v)}
                options={MONTH_OPTIONS}
              />
            </Field>
            <Field label="Sezona do">
              <SelectField
                title="Odprta do"
                value={form.open_to_month}
                onChange={(v) => set("open_to_month", v)}
                options={MONTH_OPTIONS}
              />
            </Field>

            <Field label="Lokacija">
              <Text style={styles.coords}>
                {location
                  ? `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}`
                  : "Lokacija ni izbrana."}
              </Text>
              <Button
                title="Izberi na zemljevidu"
                variant="secondary"
                icon={<MapPin size={16} color={colors.ink} />}
                onPress={() => setMapOpen(true)}
              />
              {location && <Button title="Odstrani lokacijo" variant="danger" onPress={() => setLocation(null)} />}
            </Field>
            <Field label="Dostop">
              <TextField
                multiline
                autoCapitalize="sentences"
                value={form.access_description}
                onChangeText={(v) => set("access_description", v)}
                placeholder="Izhodišče in čas hoje"
              />
            </Field>

            <Field label="V koči">
              {AMENITIES.map(({ key, label }) => (
                <CheckRow
                  key={key}
                  label={label}
                  value={amenities[key]}
                  onValueChange={(value) => setAmenities((prev) => ({ ...prev, [key]: value }))}
                />
              ))}
            </Field>

            <Field label="Telefon">
              <TextField keyboardType="phone-pad" value={form.phone} onChangeText={(v) => set("phone", v)} />
            </Field>
            <Field label="E-pošta">
              <TextField keyboardType="email-address" value={form.email} onChangeText={(v) => set("email", v)} />
            </Field>
            <Field label="Spletna stran">
              <TextField
                keyboardType="url"
                value={form.website}
                onChangeText={(v) => set("website", v)}
                placeholder="https://"
              />
            </Field>

            <Notice>{saveError}</Notice>
            <Button
              title={isSaving ? "Shranjevanje..." : isEditMode ? "Shrani spremembe" : "Dodaj kočo"}
              onPress={handleSubmit}
              loading={isSaving}
            />
          </GlassCard>

          {isEditMode && (
            <GlassCard style={[styles.card, { borderColor: colors.red200 }]}>
              <View style={styles.titleRow}>
                <AlertTriangle size={20} strokeWidth={1.75} color={colors.red600} />
                <Text style={styles.dangerTitle}>Nevarno območje</Text>
              </View>
              <Text style={styles.dangerText}>Koče, ki ima rezervacije, ni mogoče izbrisati.</Text>
              <Notice>{deleteError}</Notice>
              <Button title="Izbriši kočo" variant="danger" onPress={handleDelete} loading={isDeleting} />
            </GlassCard>
          )}

          <MapPickerModal
            visible={mapOpen}
            subject="koče"
            latitude={location?.latitude ?? null}
            longitude={location?.longitude ?? null}
            onClose={() => setMapOpen(false)}
            onConfirm={(latitude, longitude) => {
              setLocation({ latitude, longitude });
              setMapOpen(false);
            }}
          />
        </Screen>
      )}
    </AdminGuard>
  );
}

const styles = StyleSheet.create({
  card: { gap: 16 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontSize: 22, fontWeight: "800", color: colors.ink },
  coords: { fontSize: 14, color: colors.inkAlpha(0.7) },
  dangerTitle: { fontSize: 19, fontWeight: "700", color: colors.red700 },
  dangerText: { fontSize: 14, color: colors.inkAlpha(0.6) },
});
