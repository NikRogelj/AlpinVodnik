import { router } from "expo-router";
import { Search, SlidersHorizontal } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { listRoutes } from "../../api/routes";
import RouteCard from "../../components/RouteCard";
import RouteFilters from "../../components/RouteFilters";
import Fab from "../../components/ui/Fab";
import Notice from "../../components/ui/Notice";
import Screen from "../../components/ui/Screen";
import { countActiveFilters, EMPTY_FILTERS, type RouteFilterState } from "../../constants/filters";
import { useAuth } from "../../context/AuthContext";
import { colors, radius, shadow } from "../../theme";
import type { RouteSummary } from "../../types/api";

const PAGE_SIZE = 20;

export default function SearchScreen() {
  const { user } = useAuth();

  const [draftFilters, setDraftFilters] = useState<RouteFilterState>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<RouteFilterState>(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [items, setItems] = useState<RouteSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  // Števec zahtev: odgovor starejše zahteve (po spremembi filtrov) ne sme prepisati novejšega.
  const requestId = useRef(0);

  const fetchPage = useCallback(
    async (offset: number, mode: "replace" | "append") => {
      const id = ++requestId.current;
      if (mode === "append") setIsLoadingMore(true);
      else setIsLoading(true);
      setError("");
      try {
        const page = await listRoutes({ ...appliedFilters, limit: PAGE_SIZE, offset });
        if (id !== requestId.current) return;
        setItems((prev) => (mode === "append" ? [...prev, ...page.items] : page.items));
        setTotal(page.total);
      } catch (err) {
        if (id !== requestId.current) return;
        setError(err instanceof Error ? err.message : "Prišlo je do napake.");
      } finally {
        if (id === requestId.current) {
          setIsLoading(false);
          setIsLoadingMore(false);
          setIsRefreshing(false);
        }
      }
    },
    [appliedFilters]
  );

  useEffect(() => {
    fetchPage(0, "replace");
  }, [fetchPage]);

  function handleApply() {
    setAppliedFilters(draftFilters);
  }

  function handleReset() {
    setDraftFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
  }

  function handleEndReached() {
    if (isLoading || isLoadingMore || error || items.length >= total) return;
    fetchPage(items.length, "append");
  }

  const activeFilters = countActiveFilters(draftFilters);

  return (
    <Screen>
      <FlatList
        data={items}
        keyExtractor={(route) => route.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
        refreshing={isRefreshing}
        onRefresh={() => {
          setIsRefreshing(true);
          fetchPage(0, "replace");
        }}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.searchRow}>
              <View style={styles.searchBox}>
                <Search size={18} color={colors.inkAlpha(0.5)} />
                <TextInput
                  value={draftFilters.q}
                  onChangeText={(q) => setDraftFilters({ ...draftFilters, q })}
                  onSubmitEditing={handleApply}
                  returnKeyType="search"
                  placeholder="Ime poti ali gore"
                  placeholderTextColor={colors.inkAlpha(0.4)}
                  style={styles.searchInput}
                />
              </View>
              <Pressable onPress={() => setFiltersOpen(true)} style={styles.filterButton} accessibilityLabel="Filtri">
                <SlidersHorizontal size={20} color={colors.white} />
                {activeFilters > 0 && (
                  <View style={styles.filterBadge}>
                    <Text style={styles.filterBadgeText}>{activeFilters}</Text>
                  </View>
                )}
              </Pressable>
            </View>

            {error ? <Notice>{`Napaka pri nalaganju podatkov: ${error}`}</Notice> : null}

            {!error && !isLoading && (
              <View style={styles.resultsBar}>
                <Text style={styles.resultsTitle}>Rezultati iskanja</Text>
                <View style={styles.resultsBadge}>
                  <Text style={styles.resultsBadgeText}>{total} rezultatov</Text>
                </View>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          isLoading ? (
            <ActivityIndicator color={colors.white} style={styles.loader} />
          ) : !error ? (
            <Text style={styles.empty}>Ni najdenih poti za izbrane kriterije.</Text>
          ) : undefined
        }
        ListFooterComponent={
          isLoadingMore ? <ActivityIndicator color={colors.white} style={styles.loader} /> : undefined
        }
        renderItem={({ item }) => <RouteCard route={item} showMountain />}
        ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
      />

      <RouteFilters
        visible={filtersOpen}
        filters={draftFilters}
        onChange={setDraftFilters}
        onApply={handleApply}
        onReset={handleReset}
        onClose={() => setFiltersOpen(false)}
      />

      {user && <Fab label="Dodaj pot" onPress={() => router.push("/route/new")} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 96 },
  header: { gap: 12, marginBottom: 14 },
  searchRow: { flexDirection: "row", gap: 10 },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    ...shadow.sm,
  },
  searchInput: { flex: 1, paddingVertical: 11, fontSize: 15, color: colors.ink },
  filterButton: {
    width: 48,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.accent,
    borderRadius: radius.md,
  },
  filterBadge: {
    position: "absolute",
    top: -6,
    right: -6,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    backgroundColor: colors.red500,
    alignItems: "center",
    justifyContent: "center",
  },
  filterBadgeText: { fontSize: 11, fontWeight: "700", color: colors.white },
  resultsBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255,255,255,0.85)",
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 12,
    ...shadow.glass,
  },
  resultsTitle: { fontSize: 15, fontWeight: "600", color: colors.ink },
  resultsBadge: {
    backgroundColor: colors.mist,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  resultsBadgeText: { fontSize: 13, fontWeight: "600", color: colors.ink },
  loader: { marginVertical: 24 },
  empty: {
    textAlign: "center",
    backgroundColor: "rgba(255,255,255,0.85)",
    borderRadius: radius.lg,
    paddingVertical: 32,
    paddingHorizontal: 16,
    fontSize: 14,
    color: colors.inkAlpha(0.6),
    overflow: "hidden",
  },
});
