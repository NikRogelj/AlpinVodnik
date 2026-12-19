import { Camera, Image as ImageIcon, X } from "lucide-react-native";
import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";

import { colors, radius } from "../theme";
import type { PickedImage } from "../types/api";
import { pickFromLibrary, takePhoto } from "../utils/images";
import Button from "./ui/Button";

interface ImagePickerFieldProps {
  images: PickedImage[];
  onChange: (images: PickedImage[]) => void;
  multiple?: boolean;
}

// Namesto <input type="file">: gumba "Galerija" in "Kamera" ter predogled izbranih slik.
export default function ImagePickerField({ images, onChange, multiple = false }: ImagePickerFieldProps) {
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<PickedImage[]>) {
    setBusy(true);
    try {
      const picked = await action();
      if (picked.length === 0) return;
      onChange(multiple ? [...images, ...picked] : [picked[0]]);
    } catch (err) {
      Alert.alert("Napaka", err instanceof Error ? err.message : "Slike ni bilo mogoče izbrati.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.root}>
      <View style={styles.buttons}>
        <Button
          title="Galerija"
          variant="secondary"
          disabled={busy}
          style={styles.flex}
          icon={<ImageIcon size={16} color={colors.ink} />}
          onPress={() => run(() => pickFromLibrary(multiple))}
        />
        <Button
          title="Kamera"
          variant="secondary"
          disabled={busy}
          style={styles.flex}
          icon={<Camera size={16} color={colors.ink} />}
          onPress={() =>
            run(async () => {
              const photo = await takePhoto();
              return photo ? [photo] : [];
            })
          }
        />
      </View>

      {images.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.previews}>
          {images.map((image, index) => (
            <View key={`${image.uri}-${index}`} style={styles.preview}>
              <Image source={{ uri: image.uri }} style={styles.previewImage} contentFit="cover" />
              <Pressable
                onPress={() => onChange(images.filter((_, i) => i !== index))}
                style={styles.remove}
                accessibilityLabel="Odstrani sliko"
                hitSlop={6}
              >
                <X size={12} color={colors.white} />
              </Pressable>
            </View>
          ))}
        </ScrollView>
      )}
      {images.length > 0 && <Text style={styles.count}>Izbranih slik: {images.length}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 10 },
  flex: { flex: 1 },
  buttons: { flexDirection: "row", gap: 10 },
  previews: { gap: 10 },
  preview: { width: 96, height: 72, borderRadius: radius.sm, overflow: "hidden" },
  previewImage: { width: "100%", height: "100%" },
  remove: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  count: { fontSize: 12, color: colors.inkAlpha(0.5) },
});
