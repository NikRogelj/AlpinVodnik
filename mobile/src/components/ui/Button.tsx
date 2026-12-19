import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { colors, radius } from "../../theme";

// Gumbi za "premium alpski" dizajn (ink/accent), enaki kot web/src/components/ui/Button.jsx.
type Variant = "primary" | "dark" | "secondary" | "danger";

const VARIANTS: Record<Variant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.accent, fg: colors.white },
  dark: { bg: colors.ink, fg: colors.white },
  secondary: { bg: colors.white, fg: colors.ink, border: colors.inkAlpha(0.15) },
  danger: { bg: "transparent", fg: colors.red700, border: colors.red200 },
};

interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export default function Button({
  title,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  icon,
  style,
}: ButtonProps) {
  const v = VARIANTS[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: v.bg },
        v.border ? { borderWidth: 1, borderColor: v.border } : null,
        inactive && styles.disabled,
        pressed && !inactive && styles.pressed,
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={v.fg} /> : icon}
      <Text style={[styles.text, { color: v.fg }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: radius.sm + 2,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  text: { fontSize: 14, fontWeight: "600" },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.85 },
});
