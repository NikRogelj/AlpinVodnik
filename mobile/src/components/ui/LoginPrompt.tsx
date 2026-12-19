import { router } from "expo-router";
import { StyleSheet, Text } from "react-native";

import Button from "./Button";
import GlassCard from "./GlassCard";
import Screen from "./Screen";
import { colors } from "../../theme";

// Zaslon, ki ga vidi gost na straneh, ki zahtevajo prijavo.
export default function LoginPrompt({ message }: { message: string }) {
  return (
    <Screen scroll contentContainerStyle={{ paddingTop: 32 }}>
      <GlassCard style={styles.card}>
        <Text style={styles.text}>{message}</Text>
        <Button title="Prijava" onPress={() => router.push("/login")} style={styles.button} />
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: "center", gap: 18, padding: 28 },
  text: { fontSize: 15, textAlign: "center", color: colors.inkAlpha(0.8) },
  button: { alignSelf: "stretch" },
});
