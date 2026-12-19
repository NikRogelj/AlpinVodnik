import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { listLikedRoutes, listMyRoutes } from "../../api/routes";
import RouteCard from "../../components/RouteCard";
import Fab from "../../components/ui/Fab";
import LoginPrompt from "../../components/ui/LoginPrompt";
import Notice from "../../components/ui/Notice";
import Screen from "../../components/ui/Screen";
import { useAuth } from "../../context/AuthContext";
import { colors, radius, shadow } from "../../theme";
import { useLoad } from "../../utils/useLoad";

type View_ = "mine" | "liked";

const VIEWS: Record<View_, { tab: string; intro: string; empty: string }> = {
  mine: { tab: "Dodane", intro: "Poti, ki si jih dodal ti.", empty: "Še nisi dodal nobene poti." },
  liked: { tab: "Priljubljene", intro: "Poti, ki si jih všečkal.", empty: "Še nisi všečkal nobene poti." },
};

export default function MyRoutesScreen() {
  const { user, token } = useAuth();
  const [view, setView] = useState<View_>("mine");

  // GET /routes/mine vrne tudi še nepotrjene lastne poti, /routes/liked pa všečkane.
  const { data, error, isLoading, reload } = useLoad(
    async () => ({
      view,
      routes: await (view === "mine" ? listMyRoutes : listLikedRoutes)(token as string),
    }),
    [token, view],
    { enabled: Boolean(user && token), refetchOnFocus: true }
  );

  if (!user) {
    return <LoginPrompt message="Za pregled svojih in priljubljenih poti se moraš prijaviti." />;
  }

  // Med preklopom ne kažemo seznama drugega pogleda.
  const routes = data?.view === view ? data.routes : [];

  return (
    <Screen>
      <FlatList
        data={routes}
        keyExtractor={(r) => r.id}
        contentContainerStyle={styles.list}
        refreshing={isLoading && routes.length > 0}
        onRefresh={reload}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.intro}>
              <Text style={styles.introTitle}>Moje poti</Text>
              <Text style={styles.introText}>{VIEWS[view].intro}</Text>
              <View style={styles.switch}>
                {(Object.keys(VIEWS) as View_[]).map((key) => (
                  <Pressable
                    key={key}
                    onPress={() => setView(key)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: view === key }}
                    style={[styles.option, view === key && styles.optionActive]}
                  >
                    <Text style={[styles.optionText, view === key && styles.optionTextActive]}>
                      {VIEWS[key].tab}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
            {error ? <Notice>{`Napaka pri nalaganju podatkov: ${error}`}</Notice> : null}
          </View>
        }
        ListEmptyComponent={
          isLoading ? (
            <ActivityIndicator color={colors.white} style={styles.loader} />
          ) : !error ? (
            <Text style={styles.empty}>{VIEWS[view].empty}</Text>
          ) : undefined
        }
        renderItem={({ item }) => (
          <RouteCard
            route={item}
            showMountain
            onEdit={view === "mine" ? () => router.push(`/route/${item.id}/edit` as never) : undefined}
          />
        )}
        ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
      />
      {view === "mine" && <Fab label="Dodaj pot" onPress={() => router.push("/route/new")} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 96 },
  header: { gap: 12, marginBottom: 14 },
  intro: { backgroundColor: colors.white, borderRadius: radius.md, padding: 18, ...shadow.sm },
  introTitle: { fontSize: 24, fontWeight: "800", color: colors.alpine[900] },
  introText: { marginTop: 2, fontSize: 14, color: colors.alpine[500] },
  switch: {
    flexDirection: "row",
    marginTop: 12,
    backgroundColor: colors.mist,
    borderRadius: radius.sm + 2,
    padding: 3,
  },
  option: { flex: 1, alignItems: "center", borderRadius: radius.sm, paddingVertical: 9 },
  optionActive: { backgroundColor: colors.ink },
  optionText: { fontSize: 14, fontWeight: "600", color: colors.ink },
  optionTextActive: { color: colors.white },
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
