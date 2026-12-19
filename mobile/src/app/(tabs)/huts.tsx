import * as Location from "expo-location";
import { Search } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { listHuts } from "../../api/huts";
import HutCard from "../../components/HutCard";
import Notice from "../../components/ui/Notice";
import Screen from "../../components/ui/Screen";
import { colors, radius, shadow } from "../../theme";
import { distanceKm, type Point } from "../../utils/geo";
import { useLoad } from "../../utils/useLoad";

const LOCATION_TIMEOUT_MS = 10_000;

// Trenutni položaj; če ga ni mogoče dobiti v razumnem času, zadnji znani.
async function findPosition(): Promise<Point> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) {
    throw new Error("Za razvrščanje po oddaljenosti dovoli dostop do lokacije.");
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const current = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), LOCATION_TIMEOUT_MS);
      }),
    ]);
    return current.coords;
  } catch {
    const last = await Location.getLastKnownPositionAsync();
    if (last) return last.coords;
    throw new Error("Lokacije ni mogoče določiti. Preveri, ali je vklopljena.");
  } finally {
    clearTimeout(timer);
  }
}

export default function HutsScreen() {
  const { data, error, isLoading, reload } = useLoad(() => listHuts(), [], { refetchOnFocus: true });
  const [query, setQuery] = useState("");
  const [position, setPosition] = useState<Point | null>(null);
  const [byDistance, setByDistance] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState("");

  async function sortByDistance() {
    setByDistance(true);
    setLocationError("");
    setIsLocating(true);
    try {
      setPosition(await findPosition());
    } catch (err) {
      setByDistance(false);
      setLocationError(err instanceof Error ? err.message : "Lokacije ni mogoče določiti.");
    } finally {
      setIsLocating(false);
    }
  }

  const needle = query.trim().toLocaleLowerCase("sl");
  const items = (data ?? [])
    .filter((hut) => `${hut.name} ${hut.mountain_group ?? ""}`.toLocaleLowerCase("sl").includes(needle))
    .map((hut) => ({
      hut,
      distance:
        position && hut.latitude != null && hut.longitude != null
          ? distanceKm(position, { latitude: hut.latitude, longitude: hut.longitude })
          : undefined,
    }));
  if (byDistance && position) {
    items.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
  }

  return (
    <Screen>
      <FlatList
        data={items}
        keyExtractor={(item) => item.hut.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        refreshing={isLoading && data !== null}
        onRefresh={reload}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.intro}>
              <Text style={styles.introTitle}>Planinske koče</Text>
              <Text style={styles.introText}>Izberi kočo in rezerviraj ležišča.</Text>
              <View style={styles.search}>
                <Search size={18} color={colors.inkAlpha(0.4)} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Išči po imenu ali gorski skupini"
                  placeholderTextColor={colors.inkAlpha(0.35)}
                  style={styles.searchInput}
                  autoCorrect={false}
                />
              </View>
              <View style={styles.sortRow}>
                <SortChip label="Po imenu" active={!byDistance} onPress={() => setByDistance(false)} />
                <SortChip label="Po oddaljenosti" active={byDistance} onPress={sortByDistance} />
                {isLocating && <ActivityIndicator size="small" color={colors.accent} />}
              </View>
            </View>
            <Notice tone="warning">{locationError}</Notice>
            {error ? <Notice>{`Napaka pri nalaganju podatkov: ${error}`}</Notice> : null}
          </View>
        }
        ListEmptyComponent={
          isLoading ? (
            <ActivityIndicator color={colors.white} style={styles.loader} />
          ) : !error ? (
            <Text style={styles.empty}>{needle ? "Nobena koča ne ustreza iskanju." : "Trenutno ni koč."}</Text>
          ) : undefined
        }
        renderItem={({ item }) => <HutCard hut={item.hut} distance={item.distance} />}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
      />
    </Screen>
  );
}

function SortChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.chip, active && styles.chipActive]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 32 },
  header: { gap: 12, marginBottom: 14 },
  intro: { backgroundColor: colors.white, borderRadius: radius.md, padding: 18, gap: 10, ...shadow.sm },
  introTitle: { fontSize: 22, fontWeight: "800", color: colors.alpine[900] },
  introText: { marginTop: -6, fontSize: 14, color: colors.alpine[500] },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: colors.inkAlpha(0.15),
    borderRadius: radius.sm + 2,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 15, color: colors.ink },
  sortRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  chip: { borderRadius: radius.full, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: colors.mist },
  chipActive: { backgroundColor: colors.ink },
  chipText: { fontSize: 13, fontWeight: "600", color: colors.ink },
  chipTextActive: { color: colors.white },
  loader: { marginVertical: 24 },
  empty: {
    textAlign: "center",
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingVertical: 32,
    fontSize: 14,
    color: colors.alpine[500],
    overflow: "hidden",
  },
});
