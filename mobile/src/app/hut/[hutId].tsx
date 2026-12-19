import { router, Stack, useLocalSearchParams } from "expo-router";
import { BedDouble, Globe, Mail, Pencil, Phone } from "lucide-react-native";
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from "react-native";

import { getHut, getHutAvailability } from "../../api/huts";
import BookingCard from "../../components/BookingCard";
import HutMap from "../../components/HutMap";
import Button from "../../components/ui/Button";
import GlassCard from "../../components/ui/GlassCard";
import Notice from "../../components/ui/Notice";
import Screen from "../../components/ui/Screen";
import { AMENITIES, seasonLabel } from "../../constants/huts";
import { useAuth } from "../../context/AuthContext";
import { colors, radius } from "../../theme";
import { bedsLabel, formatEur } from "../../utils/format";
import { useLoad } from "../../utils/useLoad";

export default function HutDetailScreen() {
  const { hutId } = useLocalSearchParams<{ hutId: string }>();
  const { user } = useAuth();

  const { data, error, isLoading, reload } = useLoad(
    () => Promise.all([getHut(hutId), getHutAvailability(hutId)]),
    [hutId],
    { refetchOnFocus: true }
  );
  const hut = data?.[0];
  const availability = data?.[1];
  const amenities = hut ? AMENITIES.filter((a) => hut[a.key]) : [];

  return (
    <Screen scroll refreshing={isLoading && data !== null} onRefresh={reload}>
      <Stack.Screen options={{ title: hut?.name ?? "Koča" }} />

      {isLoading && data === null && <ActivityIndicator color={colors.white} />}
      {error ? <Notice>{`Napaka pri nalaganju podatkov: ${error}`}</Notice> : null}

      {hut && availability && (
        <>
          <GlassCard style={styles.card}>
            <View>
              <Text style={styles.title}>{hut.name}</Text>
              <Text style={styles.sub}>
                {hut.elevation_m} m{hut.mountain_group ? ` · ${hut.mountain_group}` : ""}
              </Text>
            </View>

            <View style={styles.facts}>
              <Text style={styles.price}>
                {formatEur(hut.price_per_night)}
                <Text style={styles.priceUnit}> / osebo na noč</Text>
              </Text>
              <View style={styles.inline}>
                <BedDouble size={16} color={colors.alpine[500]} />
                <Text style={styles.factText}>{bedsLabel(hut.capacity)}</Text>
              </View>
            </View>
            <Text style={styles.season}>{seasonLabel(hut)}</Text>

            <Text style={styles.text}>{hut.description}</Text>

            {hut.access_description ? (
              <View style={styles.block}>
                <Text style={styles.sectionTitle}>Dostop</Text>
                <Text style={styles.text}>{hut.access_description}</Text>
              </View>
            ) : null}

            {amenities.length > 0 && (
              <View style={styles.block}>
                <Text style={styles.sectionTitle}>V koči</Text>
                <View style={styles.chips}>
                  {amenities.map(({ key, label, icon: Icon }) => (
                    <View key={key} style={styles.chip}>
                      <Icon size={15} strokeWidth={1.75} color={colors.ink} />
                      <Text style={styles.chipText}>{label}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {(hut.phone || hut.email || hut.website) && (
              <View style={styles.block}>
                <Text style={styles.sectionTitle}>Kontakt</Text>
                {hut.phone ? (
                  <ContactRow icon={Phone} label={hut.phone} url={`tel:${hut.phone.replace(/\s+/g, "")}`} />
                ) : null}
                {hut.email ? <ContactRow icon={Mail} label={hut.email} url={`mailto:${hut.email}`} /> : null}
                {hut.website ? <ContactRow icon={Globe} label={hut.website} url={hut.website} /> : null}
              </View>
            )}

            {hut.latitude != null && hut.longitude != null && (
              <View style={styles.block}>
                <Text style={styles.sectionTitle}>Lokacija</Text>
                <HutMap latitude={hut.latitude} longitude={hut.longitude} />
              </View>
            )}

            {hut.mountain_id ? (
              <Button
                title="Gora in poti v bližini"
                variant="secondary"
                onPress={() => router.push(`/mountain/${hut.mountain_id}` as never)}
              />
            ) : null}
            {user?.role === "admin" && (
              <Button
                title="Uredi kočo"
                variant="dark"
                icon={<Pencil size={15} color={colors.white} />}
                onPress={() => router.push(`/admin/huts/${hut.id}` as never)}
              />
            )}
          </GlassCard>

          <BookingCard key={hut.id} hut={hut} availability={availability} onChanged={reload} />
        </>
      )}
    </Screen>
  );
}

function ContactRow({ icon: Icon, label, url }: { icon: typeof Phone; label: string; url: string }) {
  return (
    <Pressable
      onPress={() => Linking.openURL(url).catch(() => undefined)}
      accessibilityRole="link"
      style={styles.contact}
    >
      <Icon size={16} strokeWidth={1.75} color={colors.accent} />
      <Text style={styles.link}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: 14 },
  title: { fontSize: 24, fontWeight: "800", color: colors.alpine[900] },
  sub: { fontSize: 14, color: colors.alpine[500] },
  facts: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 18, rowGap: 4 },
  price: { fontSize: 22, fontWeight: "800", color: colors.ink },
  priceUnit: { fontSize: 13, fontWeight: "500", color: colors.alpine[500] },
  inline: { flexDirection: "row", alignItems: "center", gap: 5 },
  factText: { fontSize: 14, color: colors.alpine[600] },
  season: { marginTop: -8, fontSize: 13, color: colors.green700 },
  text: { fontSize: 14, lineHeight: 20, color: colors.alpine[700] },
  block: { gap: 8 },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.alpine[800] },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.mist,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipText: { fontSize: 13, fontWeight: "600", color: colors.ink },
  contact: { flexDirection: "row", alignItems: "center", gap: 8 },
  link: { flexShrink: 1, fontSize: 14, color: colors.accent },
});
