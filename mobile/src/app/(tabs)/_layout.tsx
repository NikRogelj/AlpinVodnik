import { Tabs } from "expo-router";
import { Backpack, Compass, House, Mountain, User } from "lucide-react-native";

import { colors } from "../../theme";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.ink },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: "700" },
        tabBarStyle: { backgroundColor: colors.ink, borderTopColor: colors.whiteAlpha(0.1) },
        tabBarActiveTintColor: colors.white,
        tabBarInactiveTintColor: colors.whiteAlpha(0.55),
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Gore",
          headerTitle: "Alpinisti",
          tabBarIcon: ({ color, size }) => <Mountain color={color} size={size} strokeWidth={1.75} />,
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: "Vse poti",
          tabBarIcon: ({ color, size }) => <Compass color={color} size={size} strokeWidth={1.75} />,
        }}
      />
      <Tabs.Screen
        name="huts"
        options={{
          title: "Koče",
          tabBarIcon: ({ color, size }) => <House color={color} size={size} strokeWidth={1.75} />,
        }}
      />
      <Tabs.Screen
        name="mine"
        options={{
          title: "Moje poti",
          tabBarIcon: ({ color, size }) => <Backpack color={color} size={size} strokeWidth={1.75} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profil",
          tabBarIcon: ({ color, size }) => <User color={color} size={size} strokeWidth={1.75} />,
        }}
      />
    </Tabs>
  );
}
