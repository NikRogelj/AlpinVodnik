import { ChevronDown } from "lucide-react-native";
import { useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, radius } from "../../theme";
import { inputStyle } from "./Field";

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectFieldProps {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  title?: string;
  flex?: boolean;
}

function Sheet({
  title,
  options,
  value,
  onSelect,
  onClose,
}: {
  title?: string;
  options: SelectOption[];
  value: string;
  onSelect: (value: string) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.backdrop}>
      <Pressable style={styles.flex} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: 12 + insets.bottom }]}>
        {title ? <Text style={styles.sheetTitle}>{title}</Text> : null}
        <FlatList
          data={options}
          keyExtractor={(item) => item.value || "__empty__"}
          renderItem={({ item }) => {
            const selected = item.value === value;
            return (
              <Pressable
                onPress={() => onSelect(item.value)}
                style={[styles.option, selected && styles.optionSelected]}
              >
                <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          }}
        />
      </View>
    </View>
  );
}

// Zamenja <select>: polje, ki odpre seznam možnosti v spodnjem listu.
export default function SelectField({
  value,
  options,
  onChange,
  placeholder = "Izberi",
  title,
  flex,
}: SelectFieldProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  const hasValue = Boolean(selected) && !(selected?.value === "" && !selected.label);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={[styles.input, flex && styles.flex]}
        accessibilityRole="button"
      >
        <Text
          numberOfLines={1}
          style={[styles.value, !hasValue && styles.placeholder]}
        >
          {hasValue ? selected?.label : placeholder}
        </Text>
        <ChevronDown size={18} color={colors.inkAlpha(0.45)} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <SafeAreaProvider>
          <Sheet
            title={title}
            options={options}
            value={value}
            onClose={() => setOpen(false)}
            onSelect={(v) => {
              onChange(v);
              setOpen(false);
            }}
          />
        </SafeAreaProvider>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  input: {
    ...inputStyle,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  value: { flex: 1, fontSize: 15, color: colors.ink },
  placeholder: { color: colors.inkAlpha(0.4) },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  sheet: {
    maxHeight: "70%",
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.lg + 4,
    borderTopRightRadius: radius.lg + 4,
    paddingTop: 16,
  },
  sheetTitle: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    fontSize: 16,
    fontWeight: "700",
    color: colors.ink,
  },
  option: { paddingHorizontal: 20, paddingVertical: 14 },
  optionSelected: { backgroundColor: colors.mist },
  optionText: { fontSize: 15, color: colors.ink },
  optionTextSelected: { fontWeight: "700" },
});
