import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, radius } from "../../theme";

type Tone = "error" | "warning" | "success" | "info";

const TONES: Record<Tone, { bg: string; fg: string }> = {
  error: { bg: colors.red50, fg: colors.red700 },
  warning: { bg: colors.amber50, fg: colors.amber700 },
  success: { bg: colors.green50, fg: colors.green700 },
  info: { bg: "rgba(220, 235, 250, 0.9)", fg: colors.ink },
};

// Obvestilo (napaka, opozorilo, uspeh). Ne izriše nič, če je besedilo prazno.
export default function Notice({
  tone = "error",
  children,
  style,
}: {
  tone?: Tone;
  children?: string | null;
  style?: StyleProp<ViewStyle>;
}) {
  if (!children) return null;
  const t = TONES[tone];
  return (
    <View style={[styles.box, { backgroundColor: t.bg }, style]}>
      <Text style={[styles.text, { color: t.fg }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.sm + 2, paddingHorizontal: 14, paddingVertical: 10 },
  text: { fontSize: 14 },
});
