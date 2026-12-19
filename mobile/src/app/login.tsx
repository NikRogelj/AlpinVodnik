import { Link, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text } from "react-native";

import Button from "../components/ui/Button";
import { Field, TextField } from "../components/ui/Field";
import GlassCard from "../components/ui/GlassCard";
import Notice from "../components/ui/Notice";
import Screen from "../components/ui/Screen";
import { useAuth } from "../context/AuthContext";
import { colors } from "../theme";

export default function LoginScreen() {
  const { login } = useAuth();
  // next=back: po prijavi se vrni na zaslon, s katerega je uporabnik prišel (npr. koča).
  const { next } = useLocalSearchParams<{ next?: string }>();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    setError("");
    if (!email.trim() || !password) {
      setError("Vnesi e-poštni naslov in geslo.");
      return;
    }
    setIsSubmitting(true);
    try {
      await login(email.trim(), password);
      if (next === "back" && router.canGoBack()) router.back();
      else router.replace("/");
    } catch (err) {
      // Strežnik zavrne napačne podatke; omrežne napake pokažemo z izvirnim sporočilom.
      const message = err instanceof Error ? err.message : "";
      setError(
        message.startsWith("Povezava") || message.startsWith("Strežnik")
          ? message
          : "Napačno geslo ali elektronski naslov."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Screen scroll contentContainerStyle={{ paddingTop: 24 }}>
      <GlassCard style={styles.card}>
        <Text style={styles.title}>Prijava</Text>

        <Field label="E-poštni naslov">
          <TextField
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
          />
        </Field>

        <Field label="Geslo">
          <TextField
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
          />
        </Field>

        <Notice>{error}</Notice>

        <Button title={isSubmitting ? "Prijavljanje..." : "Prijava"} onPress={handleSubmit} loading={isSubmitting} variant="dark" />

        <Text style={styles.footer}>
          Še nimaš računa?{" "}
          <Link href="/signup" style={styles.link}>
            Registriraj se
          </Link>
        </Text>
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: 16 },
  title: { fontSize: 28, fontWeight: "800", color: colors.alpine[900] },
  footer: { fontSize: 14, color: colors.alpine[500] },
  link: { fontWeight: "600", color: colors.alpine[700] },
});
