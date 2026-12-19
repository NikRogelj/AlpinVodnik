import { router } from "expo-router";
import { Plus } from "lucide-react-native";
import { ActivityIndicator, StyleSheet, Text } from "react-native";

import { listHuts } from "../../../api/huts";
import AdminGuard from "../../../components/AdminGuard";
import AdminListItem from "../../../components/ui/AdminListItem";
import Button from "../../../components/ui/Button";
import GlassCard from "../../../components/ui/GlassCard";
import Notice from "../../../components/ui/Notice";
import Screen from "../../../components/ui/Screen";
import { useAuth } from "../../../context/AuthContext";
import { colors } from "../../../theme";
import { bedsLabel, formatEur } from "../../../utils/format";
import { useLoad } from "../../../utils/useLoad";

export default function AdminHutsScreen() {
  const { user } = useAuth();
  const { data, error, isLoading, reload } = useLoad(() => listHuts(), [], {
    enabled: user?.role === "admin",
    refetchOnFocus: true,
  });
  const huts = data ?? [];

  return (
    <AdminGuard>
      <Screen scroll refreshing={isLoading && data !== null} onRefresh={reload}>
        <Button
          title="Dodaj kočo"
          icon={<Plus size={16} strokeWidth={2} color={colors.white} />}
          onPress={() => router.push("/admin/huts/new" as never)}
        />
        <Text style={styles.subtitle}>
          Dotakni se koče za urejanje, rezervacije ali brisanje ({huts.length}).
        </Text>

        <GlassCard style={styles.list}>
          {isLoading && data === null && <ActivityIndicator color={colors.ink} style={styles.pad} />}
          {error ? <Notice style={styles.pad}>{`Napaka: ${error}`}</Notice> : null}
          {!isLoading && !error && huts.length === 0 && (
            <Text style={[styles.empty, styles.pad]}>Ni koč.</Text>
          )}
          {huts.map((hut) => (
            <AdminListItem
              key={hut.id}
              href={`/admin/huts/${hut.id}`}
              title={hut.name}
              subtitle={`${bedsLabel(hut.capacity)} · ${formatEur(hut.price_per_night)}`}
              badge={`${hut.elevation_m} m`}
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
