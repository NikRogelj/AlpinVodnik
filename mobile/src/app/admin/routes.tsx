import { ActivityIndicator, StyleSheet, Text } from "react-native";

import { listRoutes } from "../../api/routes";
import AdminGuard from "../../components/AdminGuard";
import AdminListItem from "../../components/ui/AdminListItem";
import GlassCard from "../../components/ui/GlassCard";
import Notice from "../../components/ui/Notice";
import Screen from "../../components/ui/Screen";
import { ROUTE_TYPE_LABELS } from "../../constants/routes";
import { useAuth } from "../../context/AuthContext";
import { colors } from "../../theme";
import { useLoad } from "../../utils/useLoad";

const FETCH_LIMIT = 200;

export default function AdminRoutesScreen() {
  const { user } = useAuth();
  const { data, error, isLoading, reload } = useLoad(
    () => listRoutes({ limit: FETCH_LIMIT, sort_by: "name" }),
    [],
    { enabled: user?.role === "admin", refetchOnFocus: true }
  );
  const routes = data?.items ?? [];

  return (
    <AdminGuard>
      <Screen scroll refreshing={isLoading && data !== null} onRefresh={reload}>
        <Text style={styles.subtitle}>Dotakni se poti za urejanje ali brisanje ({routes.length}).</Text>

        <GlassCard style={styles.list}>
          {isLoading && data === null && <ActivityIndicator color={colors.ink} style={styles.pad} />}
          {error ? <Notice style={styles.pad}>{`Napaka: ${error}`}</Notice> : null}
          {!isLoading && !error && routes.length === 0 && (
            <Text style={[styles.empty, styles.pad]}>Ni poti.</Text>
          )}
          {routes.map((route) => (
            <AdminListItem
              key={route.id}
              href={`/route/${route.id}`}
              title={route.name}
              subtitle={`${route.mountain_id} · ${ROUTE_TYPE_LABELS[route.route_type] || route.route_type}`}
            />
          ))}
        </GlassCard>
      </Screen>
    </AdminGuard>
  );
}

const styles = StyleSheet.create({
  subtitle: { fontSize: 14, color: colors.whiteAlpha(0.85) },
  list: { padding: 0, overflow: "hidden" },
  pad: { margin: 18 },
  empty: { fontSize: 14, color: colors.inkAlpha(0.6) },
});
