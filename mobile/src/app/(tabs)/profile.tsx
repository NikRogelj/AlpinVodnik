import { router } from "expo-router";
import {
  AlertTriangle,
  Calendar,
  Lock,
  Mail,
  Mountain,
  Pencil,
  ShieldAlert,
  ShieldCheck,
  User as UserIcon,
  type LucideIcon,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";

import { deleteAccount, updatePassword, updateProfile } from "../../api/users";
import MyReservations from "../../components/MyReservations";
import Button from "../../components/ui/Button";
import { Field, TextField } from "../../components/ui/Field";
import GlassCard from "../../components/ui/GlassCard";
import Notice from "../../components/ui/Notice";
import Screen from "../../components/ui/Screen";
import { ROLE_LABELS } from "../../constants/routes";
import { useAuth } from "../../context/AuthContext";
import { colors, radius } from "../../theme";
import { useMyReservations } from "../../utils/useReservations";

function InfoItem({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <View style={styles.infoItem}>
      <View style={styles.infoIcon}>
        <Icon size={18} strokeWidth={1.75} color={colors.ink} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

function CardTitle({ icon: Icon, children, danger }: { icon: LucideIcon; children: string; danger?: boolean }) {
  return (
    <View style={styles.cardTitle}>
      <Icon size={20} strokeWidth={1.75} color={danger ? colors.red600 : colors.accent} />
      <Text style={[styles.cardTitleText, danger && { color: colors.red700 }]}>{children}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const { user, token, updateUser, logout } = useAuth();
  const myReservations = useMyReservations();

  const [username, setUsername] = useState(user?.username ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (user) {
      setUsername(user.username);
      setEmail(user.email);
    }
  }, [user]);

  // Gost vidi prijavo in registracijo.
  if (!user || !token) {
    return (
      <Screen scroll contentContainerStyle={{ paddingTop: 24 }}>
        <GlassCard style={styles.guestCard}>
          <Mountain size={36} strokeWidth={1.5} color={colors.ink} />
          <Text style={styles.guestTitle}>Nisi prijavljen</Text>
          <Text style={styles.guestText}>
            Prijavi se, da lahko dodajaš poti, jih všečkaš in urejaš svoj profil.
          </Text>
          <Button title="Prijava" onPress={() => router.push("/login")} style={styles.stretch} />
          <Button title="Registracija" variant="secondary" onPress={() => router.push("/signup")} style={styles.stretch} />
        </GlassCard>
      </Screen>
    );
  }

  const authToken = token;
  const currentUser = user;

  async function handleProfileSubmit() {
    setProfileError("");
    setProfileSuccess("");
    if (!username.trim() || !email.trim()) {
      setProfileError("Uporabniško ime in e-poštni naslov sta obvezna.");
      return;
    }
    setIsSavingProfile(true);
    try {
      const updated = await updateProfile(
        currentUser.id,
        { username: username.trim(), email: email.trim() },
        authToken
      );
      updateUser(updated);
      setProfileSuccess("Podatki so bili uspešno posodobljeni.");
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : "Posodobitev ni uspela.");
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handlePasswordSubmit() {
    setPasswordError("");
    setPasswordSuccess("");

    if (!currentPassword) {
      setPasswordError("Vnesi trenutno geslo.");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError("Novo geslo mora imeti vsaj 8 znakov.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Novi gesli se ne ujemata.");
      return;
    }

    setIsSavingPassword(true);
    try {
      const updated = await updatePassword(
        currentUser.id,
        { current_password: currentPassword, new_password: newPassword },
        authToken
      );
      updateUser(updated);
      setPasswordSuccess("Geslo je bilo uspešno spremenjeno.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : "Sprememba gesla ni uspela.");
    } finally {
      setIsSavingPassword(false);
    }
  }

  function handleDelete() {
    Alert.alert(
      "Izbris računa",
      "Si prepričan, da želiš trajno izbrisati svoj račun? Tega ni mogoče razveljaviti.",
      [
        { text: "Prekliči", style: "cancel" },
        {
          text: "Izbriši",
          style: "destructive",
          onPress: async () => {
            setIsDeleting(true);
            setDeleteError("");
            try {
              await deleteAccount(currentUser.id, authToken);
              await logout();
              router.replace("/");
            } catch (err) {
              setDeleteError(err instanceof Error ? err.message : "Brisanje računa ni uspelo.");
              setIsDeleting(false);
            }
          },
        },
      ]
    );
  }

  async function handleLogout() {
    await logout();
    router.replace("/");
  }

  return (
    <Screen scroll refreshing={myReservations.isRefreshing} onRefresh={myReservations.reload}>
      <View style={styles.headerRow}>
        <View style={styles.headerIcon}>
          <Mountain size={24} strokeWidth={1.75} color={colors.mist} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.pageTitle}>Moj profil</Text>
          <Text style={styles.pageSubtitle}>Upravljajte svoje podatke in nastavitve</Text>
        </View>
      </View>

      <GlassCard style={styles.infoCard}>
        <InfoItem icon={UserIcon} label="Uporabniško ime" value={user.username} />
        <InfoItem icon={Mail} label="E-poštni naslov" value={user.email} />
        <InfoItem icon={ShieldCheck} label="Vloga" value={ROLE_LABELS[user.role] || user.role} />
        <InfoItem
          icon={Calendar}
          label="Račun ustvarjen"
          value={user.created_at ? new Date(user.created_at).toLocaleDateString("sl-SI") : "—"}
        />
      </GlassCard>

      <MyReservations state={myReservations} />

      {user.role === "admin" && (
        <Button
          title="Administracija"
          icon={<ShieldAlert size={16} color={colors.white} />}
          onPress={() => router.push("/admin")}
        />
      )}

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
        <CardTitle icon={Lock}>Spremeni geslo</CardTitle>
        <Field label="Trenutno geslo">
          <TextField value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry />
        </Field>
        <Field label="Novo geslo" hint="Vsaj 8 znakov.">
          <TextField value={newPassword} onChangeText={setNewPassword} secureTextEntry />
        </Field>
        <Field label="Ponovi novo geslo">
          <TextField value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />
        </Field>
        <Notice>{passwordError}</Notice>
        <Notice tone="success">{passwordSuccess}</Notice>
        <Button title="Spremeni geslo" variant="dark" onPress={handlePasswordSubmit} loading={isSavingPassword} />
      </GlassCard>

      <Button title="Odjava" variant="secondary" onPress={handleLogout} />

      <GlassCard style={[styles.card, styles.dangerCard]}>
        <CardTitle icon={AlertTriangle} danger>
          Nevarno območje
        </CardTitle>
        <Text style={styles.dangerText}>Izbris računa je trajen in ga ni mogoče razveljaviti.</Text>
        <Notice>{deleteError}</Notice>
        <Button title="Izbriši moj račun" variant="danger" onPress={handleDelete} loading={isDeleting} />
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  stretch: { alignSelf: "stretch" },
  guestCard: { alignItems: "center", gap: 14, padding: 28 },
  guestTitle: { fontSize: 22, fontWeight: "800", color: colors.ink },
  guestText: { fontSize: 14, textAlign: "center", color: colors.inkAlpha(0.7) },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  pageTitle: { fontSize: 30, fontWeight: "800", color: colors.white },
  pageSubtitle: { fontSize: 13, color: colors.whiteAlpha(0.8) },
  infoCard: { gap: 18 },
  infoItem: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm + 2,
    backgroundColor: colors.mist,
    alignItems: "center",
    justifyContent: "center",
  },
  infoLabel: { fontSize: 11, fontWeight: "600", letterSpacing: 0.6, textTransform: "uppercase", color: colors.inkAlpha(0.5) },
  infoValue: { marginTop: 2, fontSize: 15, fontWeight: "600", color: colors.ink },
  card: { gap: 16 },
  cardTitle: { flexDirection: "row", alignItems: "center", gap: 10 },
  cardTitleText: { fontSize: 19, fontWeight: "700", color: colors.ink },
  dangerCard: { borderColor: colors.red200 },
  dangerText: { fontSize: 14, color: colors.inkAlpha(0.6) },
});
