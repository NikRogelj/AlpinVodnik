import { Stack, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { listHuts } from "../../api/huts";
import { getMountain } from "../../api/mountains";
import { getRoutesByMountain } from "../../api/routes";
import HutCard from "../../components/HutCard";
import RouteCard from "../../components/RouteCard";
import GlassCard from "../../components/ui/GlassCard";
import Notice from "../../components/ui/Notice";
import Screen from "../../components/ui/Screen";
import Thumbnail from "../../components/ui/Thumbnail";
import { colors, radius } from "../../theme";
import { useLoad } from "../../utils/useLoad";

export default function MountainDetailScreen() {
  const { mountainId } = useLocalSearchParams<{ mountainId: string }>();

  const { data, error, isLoading, reload } = useLoad(
    () =>
      Promise.all([
        getMountain(mountainId),
        getRoutesByMountain(mountainId),
        // Koče so dodatek: če jih ni mogoče naložiti, se gora vseeno prikaže.
        listHuts(mountainId).catch(() => []),
      ]),
    [mountainId]
  );
  const mountain = data?.[0];
  const routes = data?.[1] ?? [];
  const huts = data?.[2] ?? [];

  return (
    <Screen scroll refreshing={isLoading && data !== null} onRefresh={reload}>
      <Stack.Screen options={{ title: mountain?.name ?? "Gora" }} />

      {isLoading && data === null && <ActivityIndicator color={colors.white} />}
      {error ? <Notice>{`Napaka pri nalaganju podatkov: ${error}`}</Notice> : null}

      {mountain && (
        <GlassCard style={styles.card}>
          <Thumbnail src={mountain.image_url} aspectRatio={4 / 3} rounded={radius.md} />
          <View style={styles.titleRow}>
            <Text style={styles.title}>{mountain.name}</Text>
            <Text style={styles.elevation}>{mountain.elevation_m} m</Text>
          </View>
          {mountain.mountain_group ? <Text style={styles.group}>{mountain.mountain_group}</Text> : null}

          {huts.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Koče v bližini</Text>
              <View style={styles.routes}>
                {huts.map((hut) => (
                  <HutCard key={hut.id} hut={hut} />
                ))}
              </View>
            </>
          )}

          <Text style={styles.sectionTitle}>
            Poti na {mountain.name} ({routes.length})
          </Text>

          {routes.length === 0 ? (
            <Text style={styles.empty}>Za to goro še ni vnesenih poti.</Text>
          ) : (
            <View style={styles.routes}>
              {routes.map((route) => (
                <RouteCard key={route.id} route={route} />
              ))}
            </View>
          )}
        </GlassCard>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10 },
  titleRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 8, marginTop: 4 },
  title: { flex: 1, fontSize: 26, fontWeight: "800", color: colors.alpine[900] },
  elevation: { fontSize: 17, fontWeight: "500", color: colors.alpine[500] },
  group: { fontSize: 15, color: colors.alpine[500] },
  sectionTitle: { marginTop: 16, fontSize: 19, fontWeight: "600", color: colors.alpine[800] },
  empty: { fontSize: 14, color: colors.alpine[500] },
  routes: { gap: 14 },
});
