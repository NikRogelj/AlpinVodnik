import { ActivityIndicator, StyleSheet, Text } from "react-native";

import { listUsers } from "../../../api/users";
import AdminGuard from "../../../components/AdminGuard";
import AdminListItem from "../../../components/ui/AdminListItem";
import GlassCard from "../../../components/ui/GlassCard";
import Notice from "../../../components/ui/Notice";
import Screen from "../../../components/ui/Screen";
import { ROLE_LABELS } from "../../../constants/routes";
import { useAuth } from "../../../context/AuthContext";
import { colors } from "../../../theme";
import { useLoad } from "../../../utils/useLoad";

export default function AdminUsersScreen() {
  const { user, token } = useAuth();
  const { data, error, isLoading, reload } = useLoad(() => listUsers(token as string), [token], {
    enabled: user?.role === "admin" && Boolean(token),
    refetchOnFocus: true,
  });
  const users = data ?? [];

  return (
    <AdminGuard>
      <Screen scroll refreshing={isLoading && data !== null} onRefresh={reload}>
        <Text style={styles.subtitle}>
          Dotakni se uporabnika za urejanje, ponastavitev gesla ali izbris ({users.length}).
        </Text>

        <GlassCard style={styles.list}>
          {isLoading && data === null && <ActivityIndicator color={colors.ink} style={styles.pad} />}
          {error ? <Notice style={styles.pad}>{`Napaka: ${error}`}</Notice> : null}
          {!isLoading && !error && users.length === 0 && (
            <Text style={[styles.empty, styles.pad]}>Ni uporabnikov.</Text>
          )}
          {users.map((u) => (
            <AdminListItem
              key={u.id}
              href={`/admin/users/${u.id}`}
              title={u.username}
              subtitle={u.email}
              badge={ROLE_LABELS[u.role] || u.role}
              badgeStyle={u.role === "admin" ? "accent" : "default"}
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
