import { router } from "expo-router";
import { AlertTriangle, Mountain as MountainIcon } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";

import {
  createMountain,
  deleteMountain,
  getMountain,
  setMountainImage,
  updateMountain,
} from "../api/mountains";
import { resolveMediaUrl } from "../api/config";
import { useAuth } from "../context/AuthContext";
import { colors, radius } from "../theme";
import type { PickedImage } from "../types/api";
import AdminGuard from "./AdminGuard";
import ImagePickerField from "./ImagePickerField";
import Button from "./ui/Button";
import { Field, TextField } from "./ui/Field";
import GlassCard from "./ui/GlassCard";
import Notice from "./ui/Notice";
import Screen from "./ui/Screen";

export default function AdminMountainForm({ mountainId }: { mountainId?: string }) {
  const isEditMode = Boolean(mountainId);
  const { token } = useAuth();

  const [name, setName] = useState("");
  const [elevation, setElevation] = useState("");
  const [group, setGroup] = useState("");
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [image, setImage] = useState<PickedImage[]>([]);
  const [isLoading, setIsLoading] = useState(isEditMode);
  const [loadError, setLoadError] = useState("");

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [imageWarning, setImageWarning] = useState("");

  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    if (!mountainId) return;
    let cancelled = false;
    getMountain(mountainId)
      .then((mountain) => {
        if (cancelled) return;
        setName(mountain.name);
        setElevation(String(mountain.elevation_m));
        setGroup(mountain.mountain_group ?? "");
        setExistingImageUrl(mountain.image_url ?? null);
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
  }, [mountainId]);

  async function handleSubmit() {
    if (!token) return;
    setSaveError("");
    setImageWarning("");

    const elevationValue = Number(elevation.trim());
    if (!name.trim()) {
      setSaveError("Ime gore je obvezno.");
      return;
    }
    if (elevation.trim() === "" || Number.isNaN(elevationValue) || elevationValue < 0) {
      setSaveError("Vnesi veljavno nadmorsko višino.");
      return;
    }

    setIsSaving(true);
    const payload = {
      name: name.trim(),
      elevation_m: elevationValue,
      mountain_group: group.trim() || null,
    };

    try {
      const mountain = mountainId
        ? await updateMountain(mountainId, payload, token)
        : await createMountain(payload, token);

      if (image.length > 0) {
        try {
          await setMountainImage(mountain.id, image[0], token);
        } catch (err) {
          setImageWarning(
            `Gora je bila shranjena, a slika ni bila naložena: ${err instanceof Error ? err.message : ""}`
          );
          setIsSaving(false);
          return;
        }
      }

      router.back();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Shranjevanje ni uspelo.");
      setIsSaving(false);
    }
  }

  function handleDelete() {
    if (!mountainId || !token) return;
    const authToken = token;
    Alert.alert(
      "Izbris gore",
      `Si prepričan, da želiš izbrisati goro "${name}"? Tega ni mogoče razveljaviti.`,
      [
        { text: "Prekliči", style: "cancel" },
        {
          text: "Izbriši",
          style: "destructive",
          onPress: async () => {
            setIsDeleting(true);
            setDeleteError("");
            try {
              await deleteMountain(mountainId, authToken);
              router.back();
            } catch (err) {
              setDeleteError(err instanceof Error ? err.message : "Brisanje ni uspelo.");
              setIsDeleting(false);
            }
          },
        },
      ]
    );
  }

  const imageUri = resolveMediaUrl(existingImageUrl);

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
          <GlassCard style={styles.card}>
            <View style={styles.titleRow}>
              <MountainIcon size={22} color={colors.accent} />
              <Text style={styles.title}>{isEditMode ? "Uredi goro" : "Dodaj novo goro"}</Text>
            </View>

            <Field label="Ime gore">
              <TextField autoCapitalize="words" value={name} onChangeText={setName} />
            </Field>

            <Field label="Nadmorska višina [m]">
              <TextField keyboardType="number-pad" value={elevation} onChangeText={setElevation} />
            </Field>

            <Field label="Gorska skupina">
              <TextField
                autoCapitalize="words"
                value={group}
                onChangeText={setGroup}
                placeholder="npr. Julijske Alpe"
              />
            </Field>

            <Field
              label={isEditMode ? "Nova slika gore (neobvezno)" : "Slika gore (neobvezno)"}
              hint={
                isEditMode && existingImageUrl && image.length === 0
                  ? "Gora že ima sliko. Izberi novo, da jo zamenjaš."
                  : undefined
              }
            >
              {imageUri && image.length === 0 && (
                <Image source={{ uri: imageUri }} style={styles.preview} contentFit="cover" />
              )}
              <ImagePickerField images={image} onChange={setImage} />
            </Field>

            <Notice>{saveError}</Notice>
            <Notice tone="warning">{imageWarning}</Notice>

            <Button
              title={isSaving ? "Shranjevanje..." : isEditMode ? "Shrani spremembe" : "Dodaj goro"}
              onPress={handleSubmit}
              loading={isSaving}
            />
          </GlassCard>

          {isEditMode && (
            <GlassCard style={[styles.card, { borderColor: colors.red200 }]}>
              <View style={styles.titleRow}>
                <AlertTriangle size={20} strokeWidth={1.75} color={colors.red600} />
                <Text style={[styles.dangerTitle]}>Nevarno območje</Text>
              </View>
              <Text style={styles.dangerText}>
                Gore ni mogoče izbrisati, dokler ima nanjo vezane poti - najprej jih je treba odstraniti ali
                premakniti na drugo goro.
              </Text>
              <Notice>{deleteError}</Notice>
              <Button title="Izbriši goro" variant="danger" onPress={handleDelete} loading={isDeleting} />
            </GlassCard>
          )}
        </Screen>
      )}
    </AdminGuard>
  );
}

const styles = StyleSheet.create({
  card: { gap: 16 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontSize: 22, fontWeight: "800", color: colors.ink },
  preview: { width: "100%", height: 128, borderRadius: radius.md },
  dangerTitle: { fontSize: 19, fontWeight: "700", color: colors.red700 },
  dangerText: { fontSize: 14, color: colors.inkAlpha(0.6) },
});
