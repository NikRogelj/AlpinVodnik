import { router } from "expo-router";
import { MapPin, Trash2, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View } from "react-native";

import { fetchText } from "../api/client";
import { listMountains } from "../api/mountains";
import { addRouteImages, createRoute, getRoute, setRouteThumbnail, updateRoute } from "../api/routes";
import {
  ALL_GRADE_FIELDS,
  GRADE_FIELD_BY_TYPE,
  ROUTE_TYPE_LABELS,
  ROUTE_TYPES,
  type GradeField,
} from "../constants/routes";
import { useAuth } from "../context/AuthContext";
import { colors, radius } from "../theme";
import type { Mountain, PickedImage, RoutePayload, RouteType } from "../types/api";
import { useLoad } from "../utils/useLoad";
import ImagePickerField from "./ImagePickerField";
import MapPickerModal from "./MapPickerModal";
import Button from "./ui/Button";
import CheckRow from "./ui/CheckRow";
import { Field, TextField } from "./ui/Field";
import GlassCard from "./ui/GlassCard";
import LoginPrompt from "./ui/LoginPrompt";
import Notice from "./ui/Notice";
import Screen from "./ui/Screen";
import SelectField from "./ui/SelectField";

interface FormState {
  name: string;
  mountain_id: string;
  route_type: RouteType;
  climbing_difficulty: string;
  winter_grade: string;
  ice_climbing_grade: string;
  ski_grade: string;
  avarge_slope: string;
  max_slope: string;
  requires_winter_gear: boolean;
  route_elevation_gain_m: string;
  estimated_time_min: string;
  description: string;
  parking_approach: string;
  parking_latitude: number | null;
  parking_longitude: number | null;
  approach_elevation_gain_m: string;
  approach_estimated_time: string;
  approach_length_km: string;
  approach_description: string;
}

interface EquipmentRow {
  equipment_name: string;
  is_mandatory: boolean;
}

const EMPTY_FORM: FormState = {
  name: "",
  mountain_id: "",
  route_type: "summer_climbing",
  climbing_difficulty: "",
  winter_grade: "",
  ice_climbing_grade: "",
  ski_grade: "",
  avarge_slope: "",
  max_slope: "",
  requires_winter_gear: false,
  route_elevation_gain_m: "",
  estimated_time_min: "",
  description: "",
  parking_approach: "",
  parking_latitude: null,
  parking_longitude: null,
  approach_elevation_gain_m: "",
  approach_estimated_time: "",
  approach_length_km: "",
  approach_description: "",
};

function normalizeSlope(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.endsWith("°") ? trimmed : `${trimmed}°`;
}

function stripDegree(value: string | null | undefined): string {
  return value ? String(value).replace("°", "") : "";
}

// Število iz besedila; podpira tudi decimalno vejico (slovenska tipkovnica).
function toNumber(value: string): number {
  return Number(value.trim().replace(",", "."));
}

function toNullableNumber(value: string): number | null {
  return value.trim() === "" ? null : toNumber(value);
}

function buildPayload(form: FormState, equipment: EquipmentRow[]): RoutePayload {
  const payload: RoutePayload = {
    name: form.name.trim(),
    mountain_id: form.mountain_id,
    route_type: form.route_type,
    climbing_difficulty: null,
    winter_grade: null,
    ice_climbing_grade: null,
    avarge_slope: null,
    max_slope: null,
    ski_grade: null,
    requires_winter_gear: form.requires_winter_gear,
    route_elevation_gain_m: toNumber(form.route_elevation_gain_m),
    estimated_time_min: toNumber(form.estimated_time_min),
    description: form.description.trim(),
    parking_approach: form.parking_approach.trim() || null,
    parking_latitude: form.parking_latitude,
    parking_longitude: form.parking_longitude,
    approach_elevation_gain_m: toNullableNumber(form.approach_elevation_gain_m),
    approach_estimated_time: toNullableNumber(form.approach_estimated_time),
    approach_length_km: toNullableNumber(form.approach_length_km),
    approach_description: form.approach_description.trim(),
    equipment: equipment
      .filter((item) => item.equipment_name.trim())
      .map((item) => ({
        equipment_name: item.equipment_name.trim(),
        is_mandatory: item.is_mandatory,
      })),
  };

  // Backend zahteva, da so polja ocen drugih vrst smeri prazna.
  for (const field of ALL_GRADE_FIELDS) {
    payload[field] = null;
  }

  if (form.route_type === "ski_mountainering") {
    payload.ski_grade = form.ski_grade || null;
    payload.avarge_slope = normalizeSlope(form.avarge_slope);
    payload.max_slope = normalizeSlope(form.max_slope);
  } else {
    const { field } = GRADE_FIELD_BY_TYPE[form.route_type];
    payload[field] = form[field] || null;
  }

  return payload;
}

function validate(form: FormState): string | null {
  if (!form.name.trim()) return "Ime poti je obvezno.";
  if (!form.mountain_id) return "Izberi goro.";
  if (form.route_type === "ski_mountainering") {
    if (!form.ski_grade) return "Izberi smučarsko oceno.";
    if (!form.avarge_slope.trim() || !form.max_slope.trim()) {
      return "Vnesi povprečni in maksimalni naklon.";
    }
    for (const slope of [form.avarge_slope, form.max_slope]) {
      const n = toNumber(slope);
      if (Number.isNaN(n) || n < 0 || n > 90) return "Naklon mora biti med 0° in 90°.";
    }
  } else if (!form[GRADE_FIELD_BY_TYPE[form.route_type].field]) {
    return "Izberi oceno.";
  }
  const gain = toNumber(form.route_elevation_gain_m);
  if (form.route_elevation_gain_m.trim() === "" || Number.isNaN(gain) || gain < 0) {
    return "Vnesi višinsko razliko smeri.";
  }
  const time = toNumber(form.estimated_time_min);
  if (form.estimated_time_min.trim() === "" || Number.isNaN(time) || time < 0) {
    return "Vnesi predviden čas smeri.";
  }
  if (!form.description.trim()) return "Opis smeri je obvezen.";
  if (!form.approach_description.trim()) return "Opis dostopa je obvezen.";
  for (const value of [form.approach_elevation_gain_m, form.approach_estimated_time, form.approach_length_km]) {
    if (value.trim() !== "" && (Number.isNaN(toNumber(value)) || toNumber(value) < 0)) {
      return "Podatki o dostopu morajo biti nenegativna števila.";
    }
  }
  return null;
}

export default function RouteForm({ routeId }: { routeId?: string }) {
  const isEditMode = Boolean(routeId);
  const { user, token } = useAuth();

  const { data: mountains } = useLoad<Mountain[]>(listMountains, []);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [equipment, setEquipment] = useState<EquipmentRow[]>([]);
  const [hasExistingThumbnail, setHasExistingThumbnail] = useState(false);
  const [thumbnail, setThumbnail] = useState<PickedImage[]>([]);
  const [gallery, setGallery] = useState<PickedImage[]>([]);
  const [mapOpen, setMapOpen] = useState(false);

  const [isLoading, setIsLoading] = useState(isEditMode);
  const [loadError, setLoadError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [imageWarning, setImageWarning] = useState("");

  useEffect(() => {
    if (!routeId) return;
    let cancelled = false;
    setIsLoading(true);
    getRoute(routeId)
      .then(async (route) => {
        // Backend hrani celoten opis v datoteki - naložimo ga, da ga je mogoče urejati.
        let description = "";
        try {
          description = await fetchText(route.route_description_url);
        } catch {
          description = "";
        }
        if (cancelled) return;
        setForm({
          name: route.name,
          mountain_id: route.mountain_id,
          route_type: route.route_type,
          climbing_difficulty: route.climbing_difficulty ?? "",
          winter_grade: route.winter_grade ?? "",
          ice_climbing_grade: route.ice_climbing_grade ?? "",
          ski_grade: route.ski_grade ?? "",
          avarge_slope: stripDegree(route.avarge_slope),
          max_slope: stripDegree(route.max_slope),
          requires_winter_gear: Boolean(route.requires_winter_gear),
          route_elevation_gain_m: String(route.route_elevation_gain_m),
          estimated_time_min: String(route.estimated_time_min),
          description,
          parking_approach: route.parking_approach ?? "",
          parking_latitude: route.parking_latitude ?? null,
          parking_longitude: route.parking_longitude ?? null,
          approach_elevation_gain_m: route.approach_elevation_gain_m?.toString() ?? "",
          approach_estimated_time: route.approach_estimated_time?.toString() ?? "",
          approach_length_km: route.approach_length_km?.toString() ?? "",
          approach_description: route.approach_description ?? "",
        });
        setHasExistingThumbnail(route.images.some((img) => img.order_number === 0));
        setEquipment(
          route.equipment.map((item) => ({
            equipment_name: item.equipment_name,
            is_mandatory: item.is_mandatory ?? true,
          }))
        );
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
  }, [routeId]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  if (!user || !token) {
    return <LoginPrompt message="Za dodajanje ali urejanje poti se moraš najprej prijaviti." />;
  }

  if (isLoading) {
    return (
      <Screen scroll>
        <ActivityIndicator color={colors.white} />
      </Screen>
    );
  }

  if (loadError) {
    return (
      <Screen scroll>
        <Notice>{`Napaka pri nalaganju podatkov: ${loadError}`}</Notice>
      </Screen>
    );
  }

  const authToken = token;
  const gradeInfo = GRADE_FIELD_BY_TYPE[form.route_type];
  const isSki = form.route_type === "ski_mountainering";
  const gradeOptions = [
    { value: "", label: "Izberi oceno" },
    ...gradeInfo.scale.map((grade) => ({ value: grade, label: grade })),
  ];

  async function handleSubmit() {
    setSubmitError("");
    setImageWarning("");

    const problem = validate(form);
    if (problem) {
      setSubmitError(problem);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = buildPayload(form, equipment);
      const route = routeId
        ? await updateRoute(routeId, payload, authToken)
        : await createRoute(payload, authToken);

      const warnings: string[] = [];

      if (thumbnail.length > 0) {
        try {
          await setRouteThumbnail(route.id, thumbnail[0], null, authToken);
        } catch (err) {
          warnings.push(`Naslovna slika ni bila naložena: ${err instanceof Error ? err.message : ""}`);
        }
      }

      if (gallery.length > 0) {
        if (thumbnail.length === 0 && !hasExistingThumbnail) {
          warnings.push("Dodatne slike niso bile naložene: najprej je treba naložiti naslovno sliko.");
        } else {
          try {
            await addRouteImages(route.id, gallery, null, authToken);
          } catch (err) {
            warnings.push(`Dodatne slike niso bile naložene: ${err instanceof Error ? err.message : ""}`);
          }
        }
      }

      if (warnings.length > 0) {
        setImageWarning(warnings.join(" "));
        setIsSubmitting(false);
        return;
      }

      if (isEditMode) {
        router.back();
      } else {
        router.replace(`/route/${route.id}` as never);
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Shranjevanje ni uspelo.");
      setIsSubmitting(false);
    }
  }

  const mountainOptions = [
    { value: "", label: "Izberi goro" },
    ...(mountains ?? []).map((m) => ({ value: m.id, label: m.name })),
  ];

  const hasParking = form.parking_latitude !== null && form.parking_longitude !== null;

  return (
    <Screen scroll>
      <GlassCard style={styles.card}>
        <Text style={styles.title}>{isEditMode ? "Uredi pot" : "Dodaj novo pot"}</Text>

        <Field label="Ime poti" required>
          <TextField autoCapitalize="sentences" value={form.name} onChangeText={(v) => set("name", v)} />
        </Field>

        <Field label="Gora" required>
          <SelectField
            value={form.mountain_id}
            options={mountainOptions}
            onChange={(v) => set("mountain_id", v)}
            placeholder="Izberi goro"
            title="Gora"
          />
        </Field>

        <Field label="Vrsta smeri" required>
          <SelectField
            value={form.route_type}
            options={ROUTE_TYPES.map((type) => ({ value: type, label: ROUTE_TYPE_LABELS[type] }))}
            onChange={(v) => set("route_type", v as RouteType)}
            title="Vrsta smeri"
          />
        </Field>

        <Field label={gradeInfo.label} required>
          <SelectField
            value={form[gradeInfo.field as GradeField]}
            options={gradeOptions}
            onChange={(v) => set(gradeInfo.field, v)}
            placeholder="Izberi oceno"
            title={gradeInfo.label}
          />
        </Field>

        {isSki && (
          <View style={styles.row}>
            <View style={styles.flex}>
              <Field label="Povprečni naklon [°]" required>
                <TextField
                  keyboardType="decimal-pad"
                  value={form.avarge_slope}
                  onChangeText={(v) => set("avarge_slope", v)}
                />
              </Field>
            </View>
            <View style={styles.flex}>
              <Field label="Maksimalni naklon [°]" required>
                <TextField
                  keyboardType="decimal-pad"
                  value={form.max_slope}
                  onChangeText={(v) => set("max_slope", v)}
                />
              </Field>
            </View>
          </View>
        )}

        <CheckRow
          label="Zahteva zimsko opremo"
          value={form.requires_winter_gear}
          onValueChange={(v) => set("requires_winter_gear", v)}
        />

        <View style={styles.row}>
          <View style={styles.flex}>
            <Field label="Višinska razlika smeri [m]" required>
              <TextField
                keyboardType="number-pad"
                value={form.route_elevation_gain_m}
                onChangeText={(v) => set("route_elevation_gain_m", v)}
              />
            </Field>
          </View>
          <View style={styles.flex}>
            <Field label="Predviden čas smeri [min]" required>
              <TextField
                keyboardType="number-pad"
                value={form.estimated_time_min}
                onChangeText={(v) => set("estimated_time_min", v)}
              />
            </Field>
          </View>
        </View>

        <Field label="Opis smeri" required>
          <TextField
            multiline
            autoCapitalize="sentences"
            autoCorrect
            value={form.description}
            onChangeText={(v) => set("description", v)}
            placeholder="Podroben opis poteka smeri, ključnih mest ipd."
            style={{ minHeight: 120 }}
          />
        </Field>

        <Text style={styles.sectionTitle}>Dostop</Text>

        <Field label="Parkirišče">
          <TextField
            autoCapitalize="sentences"
            value={form.parking_approach}
            onChangeText={(v) => set("parking_approach", v)}
          />
        </Field>

        <Field label="Lokacija parkirišča na zemljevidu">
          <View style={styles.mapRow}>
            <Button
              title={hasParking ? "Spremeni lokacijo" : "Izberi na zemljevidu"}
              variant="secondary"
              icon={<MapPin size={16} color={colors.ink} />}
              style={styles.flex}
              onPress={() => setMapOpen(true)}
            />
            {hasParking && (
              <Pressable
                onPress={() => {
                  set("parking_latitude", null);
                  set("parking_longitude", null);
                }}
                style={styles.iconButton}
                accessibilityLabel="Odstrani lokacijo"
              >
                <Trash2 size={18} color={colors.red600} />
              </Pressable>
            )}
          </View>
          <Text style={styles.coords}>
            {hasParking
              ? `Izbrana točka: ${form.parking_latitude!.toFixed(5)}, ${form.parking_longitude!.toFixed(5)}`
              : "Lokacija ni izbrana."}
          </Text>
        </Field>

        <View style={styles.row}>
          <View style={styles.flex}>
            <Field label="Vzpon dostopa [m]">
              <TextField
                keyboardType="number-pad"
                value={form.approach_elevation_gain_m}
                onChangeText={(v) => set("approach_elevation_gain_m", v)}
              />
            </Field>
          </View>
          <View style={styles.flex}>
            <Field label="Čas dostopa [min]">
              <TextField
                keyboardType="number-pad"
                value={form.approach_estimated_time}
                onChangeText={(v) => set("approach_estimated_time", v)}
              />
            </Field>
          </View>
        </View>
        <Field label="Dolžina dostopa [km]">
          <TextField
            keyboardType="decimal-pad"
            value={form.approach_length_km}
            onChangeText={(v) => set("approach_length_km", v)}
          />
        </Field>

        <Field label="Opis dostopa" required>
          <TextField
            multiline
            autoCapitalize="sentences"
            autoCorrect
            value={form.approach_description}
            onChangeText={(v) => set("approach_description", v)}
          />
        </Field>

        <Text style={styles.sectionTitle}>Oprema</Text>

        <View style={styles.equipmentList}>
          {equipment.map((item, index) => (
            <View key={index} style={styles.equipmentRow}>
              <TextField
                autoCapitalize="sentences"
                style={styles.flex}
                value={item.equipment_name}
                placeholder="npr. Čelada"
                onChangeText={(v) =>
                  setEquipment((prev) => prev.map((row, i) => (i === index ? { ...row, equipment_name: v } : row)))
                }
              />
              <View style={styles.mandatory}>
                <Text style={styles.mandatoryLabel}>Obvezna</Text>
                <Switch
                  value={item.is_mandatory}
                  onValueChange={(v) =>
                    setEquipment((prev) => prev.map((row, i) => (i === index ? { ...row, is_mandatory: v } : row)))
                  }
                  trackColor={{ false: colors.inkAlpha(0.2), true: colors.accent }}
                  thumbColor={colors.white}
                />
              </View>
              <Pressable
                onPress={() => setEquipment((prev) => prev.filter((_, i) => i !== index))}
                accessibilityLabel="Odstrani opremo"
                hitSlop={8}
              >
                <X size={20} color={colors.red600} />
              </Pressable>
            </View>
          ))}
          <Button
            title="+ Dodaj opremo"
            variant="secondary"
            onPress={() => setEquipment((prev) => [...prev, { equipment_name: "", is_mandatory: true }])}
          />
        </View>

        <Text style={styles.sectionTitle}>Slike</Text>

        <Field
          label={isEditMode ? "Nova naslovna slika (neobvezno)" : "Naslovna slika"}
          hint={
            isEditMode && hasExistingThumbnail && thumbnail.length === 0
              ? "Pot že ima naslovno sliko. Izberi novo, da jo zamenjaš."
              : undefined
          }
        >
          <ImagePickerField images={thumbnail} onChange={setThumbnail} />
        </Field>

        <Field label="Dodatne slike (neobvezno, lahko izbereš več)">
          <ImagePickerField multiple images={gallery} onChange={setGallery} />
        </Field>

        <Notice>{submitError}</Notice>
        <Notice tone="warning">{imageWarning ? `Pot je bila shranjena, a: ${imageWarning}` : ""}</Notice>

        <Button
          title={isSubmitting ? "Shranjevanje..." : isEditMode ? "Shrani spremembe" : "Dodaj pot"}
          variant="dark"
          onPress={handleSubmit}
          loading={isSubmitting}
        />
        {imageWarning ? (
          <Button
            title="Nadaljuj na pot"
            variant="secondary"
            onPress={() => (routeId ? router.back() : router.replace("/mine" as never))}
          />
        ) : null}
      </GlassCard>

      <MapPickerModal
        visible={mapOpen}
        latitude={form.parking_latitude}
        longitude={form.parking_longitude}
        onClose={() => setMapOpen(false)}
        onConfirm={(lat, lng) => {
          set("parking_latitude", lat);
          set("parking_longitude", lng);
          setMapOpen(false);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: 16 },
  title: { fontSize: 26, fontWeight: "800", color: colors.alpine[900] },
  sectionTitle: { marginTop: 6, fontSize: 18, fontWeight: "600", color: colors.alpine[800] },
  row: { flexDirection: "row", gap: 12 },
  mapRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    borderColor: colors.red200,
    alignItems: "center",
    justifyContent: "center",
  },
  coords: { fontSize: 12, color: colors.alpine[500] },
  equipmentList: { gap: 10 },
  equipmentRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  mandatory: { alignItems: "center" },
  mandatoryLabel: { fontSize: 10, color: colors.alpine[600] },
});
