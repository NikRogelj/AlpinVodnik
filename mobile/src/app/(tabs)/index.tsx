import { router } from "expo-router";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { listMountains } from "../../api/mountains";
import Notice from "../../components/ui/Notice";
import Screen from "../../components/ui/Screen";
import Thumbnail from "../../components/ui/Thumbnail";
import { colors, radius, shadow } from "../../theme";
import type { Mountain } from "../../types/api";
import { useLoad } from "../../utils/useLoad";

export default function HomeScreen() {
  const { data, error, isLoading, reload } = useLoad(listMountains, []);
  const mountains: Mountain[] = data ?? [];

  return (
    <Screen>
      <FlatList
        data={mountains}
        keyExtractor={(m) => m.id}
        numColumns={2}
        columnWrapperStyle={styles.column}
        contentContainerStyle={styles.list}
        refreshing={isLoading && data !== null}
        onRefresh={reload}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.intro}>
              <Text style={styles.introTitle}>Gorski vrhovi in pristopi</Text>
              <Text style={styles.introText}>
                Preglej seznam vrhov in njihovih tehničnih pristopov.
              </Text>
            </View>
            {isLoading && data === null && <ActivityIndicator color={colors.white} style={styles.loader} />}
            {error ? <Notice>{`Napaka pri nalaganju podatkov: ${error}`}</Notice> : null}
            {!isLoading && !error && mountains.length === 0 && (
              <Text style={styles.empty}>Trenutno ni podatkov o vrhovih.</Text>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}
            onPress={() => router.push(`/mountain/${item.id}` as never)}
          >
            <Thumbnail src={item.image_url} aspectRatio={4 / 3} />
            <View style={styles.cardBody}>
              <Text numberOfLines={1} style={styles.cardTitle}>
                {item.name}
              </Text>
              <Text style={styles.cardElevation}>{item.elevation_m} m</Text>
              {item.mountain_group ? (
                <Text numberOfLines={1} style={styles.cardGroup}>
                  {item.mountain_group}
                </Text>
              ) : null}
            </View>
          </Pressable>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 32, gap: 12 },
  column: { gap: 12 },
  header: { gap: 12, marginBottom: 4 },
  intro: { backgroundColor: colors.white, borderRadius: radius.md, padding: 18, ...shadow.sm },
  introTitle: { fontSize: 22, fontWeight: "800", color: colors.alpine[900] },
  introText: { marginTop: 4, fontSize: 14, color: colors.alpine[600] },
  loader: { marginVertical: 12 },
  empty: { color: colors.whiteAlpha(0.85), fontSize: 14 },
  card: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    overflow: "hidden",
    ...shadow.sm,
  },
  cardBody: { padding: 12 },
  cardTitle: { fontSize: 15, fontWeight: "600", color: colors.alpine[800] },
  cardElevation: { fontSize: 13, color: colors.alpine[500] },
  cardGroup: { fontSize: 12, color: colors.alpine[400] },
});
