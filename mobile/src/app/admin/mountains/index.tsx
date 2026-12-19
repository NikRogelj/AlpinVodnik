import { router } from "expo-router";
import { Plus } from "lucide-react-native";
import { ActivityIndicator, StyleSheet, Text } from "react-native";

import { listMountains } from "../../../api/mountains";
import AdminGuard from "../../../components/AdminGuard";
import AdminListItem from "../../../components/ui/AdminListItem";
import Button from "../../../components/ui/Button";
import GlassCard from "../../../components/ui/GlassCard";
import Notice from "../../../components/ui/Notice";
import Screen from "../../../components/ui/Screen";
import { useAuth } from "../../../context/AuthContext";
import { colors } from "../../../theme";
import { useLoad } from "../../../utils/useLoad";

export default function AdminMountainsScreen() {
  const { user } = useAuth();
  const { data, error, isLoading, reload } = useLoad(listMountains, [], {
    enabled: user?.role === "admin",
    refetchOnFocus: true,
  });
  const mountains = data ?? [];

  return (
    <AdminGuard>
      <Screen scroll refreshing={isLoading && data !== null} onRefresh={reload}>
        <Button
          title="Dodaj goro"
          icon={<Plus size={16} strokeWidth={2} color={colors.white} />}
          onPress={() => router.push("/admin/mountains/new")}
        />
        <Text style={styles.subtitle}>Dotakni se gore za urejanje ali brisanje ({mountains.length}).</Text>

        <GlassCard style={styles.list}>
          {isLoading && data === null && <ActivityIndicator color={colors.ink} style={styles.pad} />}
          {error ? <Notice style={styles.pad}>{`Napaka: ${error}`}</Notice> : null}
          {!isLoading && !error && mountains.length === 0 && (
            <Text style={[styles.empty, styles.pad]}>Ni gora.</Text>
          )}
          {mountains.map((mountain) => (
            <AdminListItem
              key={mountain.id}
              href={`/admin/mountains/${mountain.id}`}
              title={mountain.name}
              subtitle={mountain.mountain_group || undefined}
              badge={`${mountain.elevation_m} m`}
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
