import type { ReactNode } from "react";
import { StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

import { colors, radius } from "../../theme";

// Oznaka polja (majhne velike črke) + vsebina. Zamenja <label> iz weba.
export function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.required}> *</Text> : null}
      </Text>
      {children}
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export function TextField({ style, multiline, ...props }: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor={colors.inkAlpha(0.35)}
      autoCapitalize="none"
      autoCorrect={false}
      multiline={multiline}
      textAlignVertical={multiline ? "top" : "center"}
      style={[styles.input, multiline && styles.multiline, style]}
      {...props}
    />
  );
}

export const inputStyle = {
  borderWidth: 1,
  borderColor: colors.inkAlpha(0.15),
  borderRadius: radius.sm + 2,
  backgroundColor: colors.white,
  paddingHorizontal: 12,
  paddingVertical: 10,
  fontSize: 15,
  color: colors.ink,
} as const;

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    color: colors.inkAlpha(0.6),
  },
  required: { color: colors.red500 },
  hint: { fontSize: 12, color: colors.inkAlpha(0.45) },
  input: { ...inputStyle },
  multiline: { minHeight: 96 },
});
