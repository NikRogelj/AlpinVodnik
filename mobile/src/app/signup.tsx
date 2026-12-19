import { Link, router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text } from "react-native";

import Button from "../components/ui/Button";
import { Field, TextField } from "../components/ui/Field";
import GlassCard from "../components/ui/GlassCard";
import Notice from "../components/ui/Notice";
import Screen from "../components/ui/Screen";
import { useAuth } from "../context/AuthContext";
import { colors } from "../theme";

export default function SignupScreen() {
  const { signup } = useAuth();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    setError("");
    if (!username.trim() || !email.trim() || !password) {
      setError("Izpolni vsa polja.");
      return;
    }
    if (password.length < 8) {
      setError("Geslo mora imeti vsaj 8 znakov.");
      return;
    }
    setIsSubmitting(true);
    try {
      await signup({ username: username.trim(), email: email.trim(), password });
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Registracija ni uspela.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Screen scroll contentContainerStyle={{ paddingTop: 24 }}>
      <GlassCard style={styles.card}>
        <Text style={styles.title}>Registracija</Text>

        <Field label="Uporabniško ime">
          <TextField value={username} onChangeText={setUsername} autoComplete="username" />
        </Field>

        <Field label="E-poštni naslov">
          <TextField
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
          />
        </Field>

        <Field label="Geslo" hint="Vsaj 8 znakov.">
          <TextField
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
          />
        </Field>

        <Notice>{error}</Notice>

        <Button
          title={isSubmitting ? "Ustvarjanje računa..." : "Registracija"}
          onPress={handleSubmit}
          loading={isSubmitting}
          variant="dark"
        />

        <Text style={styles.footer}>
          Že imaš račun?{" "}
          <Link href="/login" style={styles.link}>
            Prijavi se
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
