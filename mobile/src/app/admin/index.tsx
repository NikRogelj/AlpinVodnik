import { router } from "expo-router";
import {
  CheckCircle2,
  House,
  Mountain,
  ShieldAlert,
  SignpostBig,
  Users,
  type LucideIcon,
} from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import AdminGuard from "../../components/AdminGuard";
import GlassCard from "../../components/ui/GlassCard";
import Screen from "../../components/ui/Screen";
import { colors, radius } from "../../theme";

const SECTIONS: { to: string; icon: LucideIcon; title: string; description: string }[] = [
  {
    to: "/admin/unverified",
    icon: CheckCircle2,
    title: "Potrditve poti",
    description: "Preglej in potrdi novo dodane ali urejene poti drugih uporabnikov.",
  },
  {
    to: "/admin/routes",
    icon: SignpostBig,
    title: "Urejanje poti",
    description: "Seznam vseh poti - uredi ali izbriši katerokoli pot.",
  },
  {
    to: "/admin/mountains",
    icon: Mountain,
    title: "Gore",
    description: "Dodaj novo goro ali uredi/izbriši obstoječo.",
  },
  {
    to: "/admin/huts",
    icon: House,
    title: "Koče in rezervacije",
    description: "Dodaj ali uredi kočo in preglej njene rezervacije.",
  },
  {
    to: "/admin/users",
    icon: Users,
    title: "Uporabniki",
    description: "Seznam vseh uporabnikov - uredi podatke, ponastavi geslo ali izbriši račun.",
  },
];

export default function AdminScreen() {
  return (
    <AdminGuard>
      <Screen scroll>
        <View style={styles.headerRow}>
          <View style={styles.headerIcon}>
            <ShieldAlert size={24} strokeWidth={1.75} color={colors.mist} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.title}>Administracija</Text>
            <Text style={styles.subtitle}>Upravljanje poti, gora, koč in uporabnikov</Text>
          </View>
        </View>

        {SECTIONS.map(({ to, icon: Icon, title, description }) => (
          <Pressable key={to} onPress={() => router.push(to as never)}>
            <GlassCard style={styles.card}>
              <View style={styles.cardIcon}>
                <Icon size={22} strokeWidth={1.75} color={colors.ink} />
              </View>
              <Text style={styles.cardTitle}>{title}</Text>
              <Text style={styles.cardText}>{description}</Text>
            </GlassCard>
          </Pressable>
        ))}
      </Screen>
    </AdminGuard>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 28, fontWeight: "800", color: colors.white },
  subtitle: { fontSize: 13, color: colors.whiteAlpha(0.8) },
  card: { gap: 6 },
  cardIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.sm + 2,
    backgroundColor: colors.mist,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  cardTitle: { fontSize: 18, fontWeight: "700", color: colors.ink },
  cardText: { fontSize: 14, color: colors.inkAlpha(0.6) },
});
