import { router, Stack, useLocalSearchParams } from "expo-router";
import { AlertTriangle, Lock, Pencil, type LucideIcon } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Text, View } from "react-native";

import { deleteAccount, getUser, updatePassword, updateProfile } from "../../../api/users";
import AdminGuard from "../../../components/AdminGuard";
import Button from "../../../components/ui/Button";
import { Field, TextField } from "../../../components/ui/Field";
import GlassCard from "../../../components/ui/GlassCard";
import Notice from "../../../components/ui/Notice";
import Screen from "../../../components/ui/Screen";
import { ROLE_LABELS } from "../../../constants/routes";
import { useAuth } from "../../../context/AuthContext";
import { colors } from "../../../theme";
import type { User } from "../../../types/api";

function CardTitle({ icon: Icon, children, danger }: { icon: LucideIcon; children: string; danger?: boolean }) {
  return (
    <View style={styles.cardTitle}>
      <Icon size={20} strokeWidth={1.75} color={danger ? colors.red600 : colors.accent} />
      <Text style={[styles.cardTitleText, danger && { color: colors.red700 }]}>{children}</Text>
    </View>
  );
}

export default function AdminUserDetailScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const { user: currentUser, token } = useAuth();

  const [targetUser, setTargetUser] = useState<User | null>(null);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const isAdmin = currentUser?.role === "admin";

  useEffect(() => {
    if (!isAdmin || !token) return;
    let cancelled = false;
    getUser(userId, token)
      .then((u) => {
        if (cancelled) return;
        setTargetUser(u);
        setUsername(u.username);
        setEmail(u.email);
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : "Prišlo je do napake.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAdmin, token, userId]);

  async function handleProfileSubmit() {
    if (!token) return;
    setProfileError("");
    setProfileSuccess("");
    if (!username.trim() || !email.trim()) {
      setProfileError("Uporabniško ime in e-poštni naslov sta obvezna.");
      return;
    }
    setIsSavingProfile(true);
    try {
      const updated = await updateProfile(userId, { username: username.trim(), email: email.trim() }, token);
      setTargetUser(updated);
      setProfileSuccess("Podatki so bili uspešno posodobljeni.");
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : "Posodobitev ni uspela.");
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handlePasswordSubmit() {
    if (!token) return;
    setPasswordError("");
    setPasswordSuccess("");

    if (newPassword.length < 8) {
      setPasswordError("Novo geslo mora imeti vsaj 8 znakov.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Gesli se ne ujemata.");
      return;
    }

    setIsSavingPassword(true);
    try {
      await updatePassword(userId, { current_password: null, new_password: newPassword }, token);
      setPasswordSuccess("Geslo je bilo uspešno ponastavljeno.");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : "Ponastavitev gesla ni uspela.");
    } finally {
      setIsSavingPassword(false);
    }
  }

  function handleDelete() {
    if (!targetUser || !token) return;
    const authToken = token;
    Alert.alert(
      "Izbris računa",
      `Si prepričan, da želiš trajno izbrisati račun "${targetUser.username}"? Tega ni mogoče razveljaviti.`,
      [
        { text: "Prekliči", style: "cancel" },
        {
          text: "Izbriši",
          style: "destructive",
          onPress: async () => {
            setIsDeleting(true);
            setDeleteError("");
            try {
              await deleteAccount(userId, authToken);
              router.back();
            } catch (err) {
              setDeleteError(err instanceof Error ? err.message : "Brisanje računa ni uspelo.");
              setIsDeleting(false);
            }
          },
        },
      ]
    );
  }

  return (
    <AdminGuard>
      <Screen scroll>
        <Stack.Screen options={{ title: targetUser?.username ?? "Uporabnik" }} />

        {isLoading && <ActivityIndicator color={colors.white} />}
        {!isLoading && (loadError || !targetUser) ? (
          <Notice>{`Napaka pri nalaganju: ${loadError || "Ni podatkov."}`}</Notice>
        ) : null}

        {targetUser && (
          <>
            <View>
              <Text style={styles.pageTitle}>{targetUser.username}</Text>
              <Text style={styles.pageSubtitle}>
                {ROLE_LABELS[targetUser.role] || targetUser.role} · {targetUser.email}
              </Text>
            </View>

            <GlassCard style={styles.card}>
              <CardTitle icon={Pencil}>Uredi podatke</CardTitle>
              <Field label="Uporabniško ime">
                <TextField value={username} onChangeText={setUsername} />
              </Field>
              <Field label="E-poštni naslov">
                <TextField value={email} onChangeText={setEmail} keyboardType="email-address" />
              </Field>
              <Notice>{profileError}</Notice>
              <Notice tone="success">{profileSuccess}</Notice>
              <Button title="Shrani spremembe" onPress={handleProfileSubmit} loading={isSavingProfile} />
            </GlassCard>

            <GlassCard style={styles.card}>
              <CardTitle icon={Lock}>Ponastavi geslo</CardTitle>
              <Text style={styles.hint}>
                Kot administrator lahko nastaviš novo geslo brez potrditve starega.
              </Text>
              <Field label="Novo geslo" hint="Vsaj 8 znakov.">
                <TextField value={newPassword} onChangeText={setNewPassword} secureTextEntry />
              </Field>
              <Field label="Ponovi novo geslo">
                <TextField value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />
              </Field>
              <Notice>{passwordError}</Notice>
              <Notice tone="success">{passwordSuccess}</Notice>
              <Button title="Ponastavi geslo" variant="dark" onPress={handlePasswordSubmit} loading={isSavingPassword} />
            </GlassCard>

            <GlassCard style={[styles.card, { borderColor: colors.red200 }]}>
              <CardTitle icon={AlertTriangle} danger>
                Nevarno območje
              </CardTitle>
              <Text style={styles.hint}>Izbris računa je trajen in ga ni mogoče razveljaviti.</Text>
              <Notice>{deleteError}</Notice>
              <Button title="Izbriši račun" variant="danger" onPress={handleDelete} loading={isDeleting} />
            </GlassCard>
          </>
        )}
      </Screen>
    </AdminGuard>
  );
}

const styles = StyleSheet.create({
  pageTitle: { fontSize: 28, fontWeight: "800", color: colors.white },
  pageSubtitle: { marginTop: 2, fontSize: 13, color: colors.whiteAlpha(0.8) },
  card: { gap: 16 },
  cardTitle: { flexDirection: "row", alignItems: "center", gap: 10 },
  cardTitleText: { fontSize: 19, fontWeight: "700", color: colors.ink },
  hint: { fontSize: 14, color: colors.inkAlpha(0.6) },
});
