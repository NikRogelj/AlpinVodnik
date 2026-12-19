import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthProvider, useAuth } from "../context/AuthContext";
import { colors } from "../theme";

function RootNavigator() {
  const { isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.ink }}>
        <ActivityIndicator size="large" color={colors.white} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.ink },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: "700" },
        contentStyle: { backgroundColor: colors.ink },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ title: "Prijava" }} />
      <Stack.Screen name="signup" options={{ title: "Registracija" }} />
      <Stack.Screen name="mountain/[mountainId]" options={{ title: "Gora" }} />
      <Stack.Screen name="route/[routeId]/index" options={{ title: "Smer" }} />
      <Stack.Screen name="route/[routeId]/edit" options={{ title: "Uredi pot" }} />
      <Stack.Screen name="route/new" options={{ title: "Dodaj novo pot" }} />
      <Stack.Screen name="hut/[hutId]" options={{ title: "Koča" }} />
      <Stack.Screen name="reservation/[reservationId]" options={{ title: "Rezervacija" }} />
      <Stack.Screen name="admin/huts/index" options={{ title: "Koče" }} />
      <Stack.Screen name="admin/huts/new" options={{ title: "Dodaj kočo" }} />
      <Stack.Screen name="admin/huts/[hutId]/index" options={{ title: "Uredi kočo" }} />
      <Stack.Screen name="admin/huts/[hutId]/reservations" options={{ title: "Rezervacije koče" }} />
      <Stack.Screen name="admin/index" options={{ title: "Administracija" }} />
      <Stack.Screen name="admin/unverified" options={{ title: "Potrditve poti" }} />
      <Stack.Screen name="admin/routes" options={{ title: "Urejanje poti" }} />
      <Stack.Screen name="admin/mountains/index" options={{ title: "Gore" }} />
      <Stack.Screen name="admin/mountains/new" options={{ title: "Dodaj goro" }} />
      <Stack.Screen name="admin/mountains/[mountainId]" options={{ title: "Uredi goro" }} />
      <Stack.Screen name="admin/users/index" options={{ title: "Uporabniki" }} />
      <Stack.Screen name="admin/users/[userId]" options={{ title: "Uporabnik" }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
