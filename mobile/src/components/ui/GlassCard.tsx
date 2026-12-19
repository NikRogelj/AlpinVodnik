import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, radius, shadow } from "../../theme";

// "Glassmorphism" kartica za premium alpski dizajn. Ozadje je 90 % bela, da obrazci
// in besedilo ostanejo berljivi tudi nad fotografijo v ozadju.
export default function GlassCard({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.whiteAlpha(0.6),
    padding: 20,
    ...shadow.glass,
  },
});
