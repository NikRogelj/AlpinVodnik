import { router } from "expo-router";
import { BedDouble, ChevronRight, Navigation } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { isOpenInMonth, seasonLabel } from "../constants/huts";
import { colors, radius, shadow } from "../theme";
import type { Hut } from "../types/api";
import { bedsLabel, formatEur } from "../utils/format";
import { formatDistance } from "../utils/geo";

export default function HutCard({ hut, distance }: { hut: Hut; distance?: number }) {
  const openNow = isOpenInMonth(hut, new Date().getMonth() + 1);

  return (
    <Pressable
      onPress={() => router.push(`/hut/${hut.id}` as never)}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}
    >
      <View style={styles.row}>
        <View style={styles.flex}>
          <Text style={styles.name}>{hut.name}</Text>
          <Text style={styles.sub}>
            {hut.elevation_m} m{hut.mountain_group ? ` · ${hut.mountain_group}` : ""}
          </Text>
        </View>
        <ChevronRight size={20} color={colors.inkAlpha(0.3)} />
      </View>

      <View style={styles.meta}>
        <Text style={styles.price}>
          {formatEur(hut.price_per_night)}
          <Text style={styles.priceUnit}> / osebo na noč</Text>
        </Text>
        <View style={styles.inline}>
          <BedDouble size={15} color={colors.alpine[500]} />
          <Text style={styles.metaText}>{bedsLabel(hut.capacity)}</Text>
        </View>
        {distance !== undefined && (
          <View style={styles.inline}>
            <Navigation size={14} color={colors.accent} />
            <Text style={[styles.metaText, { color: colors.accent }]}>{formatDistance(distance)}</Text>
          </View>
        )}
      </View>

      <Text style={[styles.season, !openNow && styles.closed]}>
        {openNow ? seasonLabel(hut) : `Trenutno zaprta · ${seasonLabel(hut)}`}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { backgroundColor: colors.white, borderRadius: radius.md, padding: 16, gap: 10, ...shadow.sm },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  name: { fontSize: 17, fontWeight: "700", color: colors.alpine[900] },
  sub: { fontSize: 13, color: colors.alpine[500] },
  meta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 16, rowGap: 4 },
  price: { fontSize: 16, fontWeight: "800", color: colors.ink },
  priceUnit: { fontSize: 12, fontWeight: "500", color: colors.alpine[500] },
  inline: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 13, color: colors.alpine[600] },
  season: { fontSize: 12, color: colors.green700 },
  closed: { color: colors.amber700 },
});
