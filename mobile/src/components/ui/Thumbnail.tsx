import { Image } from "expo-image";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { resolveMediaUrl } from "../../api/config";
import { colors } from "../../theme";

// Slika z razmerjem stranic in nadomestnim besedilom, če slike ni.
export default function Thumbnail({
  src,
  aspectRatio = 16 / 9,
  rounded = 0,
  style,
}: {
  src?: string | null;
  aspectRatio?: number;
  rounded?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const uri = resolveMediaUrl(src);
  return (
    <View style={[styles.box, { aspectRatio, borderRadius: rounded }, style]}>
      {uri ? (
        <Image source={{ uri }} style={styles.image} contentFit="cover" transition={150} />
      ) : (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>Ni slike</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: "100%", overflow: "hidden", backgroundColor: colors.mist },
  image: { width: "100%", height: "100%" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyText: { fontSize: 14, color: colors.inkAlpha(0.4) },
});
