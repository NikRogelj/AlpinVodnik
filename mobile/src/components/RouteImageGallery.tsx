import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radius } from "../theme";
import type { RouteImage } from "../types/api";
import Thumbnail from "./ui/Thumbnail";

export default function RouteImageGallery({ images }: { images: RouteImage[] }) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!images || images.length === 0) return null;

  const selected = images[Math.min(selectedIndex, images.length - 1)];

  function showPrev() {
    setSelectedIndex((i) => (i - 1 + images.length) % images.length);
  }

  function showNext() {
    setSelectedIndex((i) => (i + 1) % images.length);
  }

  return (
    <View style={styles.root}>
      <View>
        <Thumbnail src={selected.image_url} rounded={radius.sm + 2} />
        {images.length > 1 && (
          <>
            <Pressable onPress={showPrev} accessibilityLabel="Prejšnja slika" style={[styles.arrow, { left: 8 }]}>
              <Text style={styles.arrowText}>‹</Text>
            </Pressable>
            <Pressable onPress={showNext} accessibilityLabel="Naslednja slika" style={[styles.arrow, { right: 8 }]}>
              <Text style={styles.arrowText}>›</Text>
            </Pressable>
            <View style={styles.counter}>
              <Text style={styles.counterText}>
                {selectedIndex + 1} / {images.length}
              </Text>
            </View>
          </>
        )}
      </View>

      {selected.caption ? <Text style={styles.caption}>{selected.caption}</Text> : null}

      {images.length > 1 && (
        <FlatList
          horizontal
          data={images}
          keyExtractor={(image) => image.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.strip}
          renderItem={({ item, index }) => (
            <Pressable
              onPress={() => setSelectedIndex(index)}
              accessibilityLabel={`Prikaži sliko ${index + 1}`}
              style={[styles.thumb, index === selectedIndex && styles.thumbActive]}
            >
              <Thumbnail src={item.image_url} />
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { marginTop: 16, gap: 10 },
  arrow: {
    position: "absolute",
    top: "50%",
    marginTop: -18,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  arrowText: { fontSize: 24, lineHeight: 28, color: colors.white },
  counter: {
    position: "absolute",
    right: 8,
    bottom: 8,
    backgroundColor: "rgba(0,0,0,0.5)",
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  counterText: { fontSize: 12, color: colors.white },
  caption: { fontSize: 14, color: colors.alpine[500] },
  strip: { gap: 10 },
  thumb: {
    width: 96,
    borderRadius: 6,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "transparent",
  },
  thumbActive: { borderColor: colors.alpine[600] },
});
