import { Stack, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, StyleSheet, Text } from "react-native";

import { getHut, listHutReservations } from "../../../../api/huts";
import AdminGuard from "../../../../components/AdminGuard";
import ReservationCard, { isUpcoming } from "../../../../components/ReservationCard";
import GlassCard from "../../../../components/ui/GlassCard";
import Notice from "../../../../components/ui/Notice";
import Screen from "../../../../components/ui/Screen";
import { useAuth } from "../../../../context/AuthContext";
import { colors } from "../../../../theme";
import { useLoad } from "../../../../utils/useLoad";

// Pregled rezervacij ene koče (samo admin). Dotik odpre potrdilo, kjer se da preklicati.
export default function AdminHutReservationsScreen() {
  const { hutId } = useLocalSearchParams<{ hutId: string }>();
  const { user, token } = useAuth();

  const { data, error, isLoading, reload } = useLoad(
    () => Promise.all([getHut(hutId), listHutReservations(hutId, token as string)]),
    [hutId, token],
    { enabled: user?.role === "admin", refetchOnFocus: true }
  );
  const hut = data?.[0];
  const reservations = data?.[1] ?? [];
  const upcoming = reservations.filter(isUpcoming);
  const past = reservations.filter((r) => !isUpcoming(r)).reverse();

  return (
    <AdminGuard>
      <Screen scroll refreshing={isLoading && data !== null} onRefresh={reload}>
        <Stack.Screen options={{ title: hut?.name ?? "Rezervacije koče" }} />
        {isLoading && data === null && <ActivityIndicator color={colors.white} />}
        {error ? <Notice>{`Napaka: ${error}`}</Notice> : null}

        {data && (
          <>
            <GlassCard style={styles.card}>
              <Text style={styles.title}>Prihajajoče ({upcoming.length})</Text>
              {upcoming.length === 0 && <Text style={styles.empty}>Ni prihajajočih rezervacij.</Text>}
              {upcoming.map((r) => (
                <ReservationCard key={r.id} reservation={r} showUser />
              ))}
            </GlassCard>

            {past.length > 0 && (
              <GlassCard style={styles.card}>
                <Text style={styles.title}>Pretekle in preklicane ({past.length})</Text>
                {past.map((r) => (
                  <ReservationCard key={r.id} reservation={r} showUser />
                ))}
              </GlassCard>
            )}
          </>
        )}
      </Screen>
    </AdminGuard>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  title: { fontSize: 18, fontWeight: "700", color: colors.ink },
  empty: { fontSize: 14, color: colors.inkAlpha(0.6) },
});
