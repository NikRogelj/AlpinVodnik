import type { ReactNode } from "react";
import { StyleSheet, Text } from "react-native";

import { useAuth } from "../context/AuthContext";
import { colors } from "../theme";
import GlassCard from "./ui/GlassCard";
import Screen from "./ui/Screen";

// Prikaže vsebino samo administratorju (strežnik vsak admin klic še enkrat preveri).
export default function AdminGuard({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  if (!user || user.role !== "admin") {
    return (
      <Screen scroll contentContainerStyle={{ paddingTop: 32 }}>
        <GlassCard style={styles.card}>
          <Text style={styles.text}>Ta razdelek je na voljo samo administratorjem.</Text>
        </GlassCard>
      </Screen>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  card: { alignItems: "center", padding: 28 },
  text: { fontSize: 15, textAlign: "center", color: colors.inkAlpha(0.8) },
});
