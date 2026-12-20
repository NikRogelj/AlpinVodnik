import { StyleSheet, Text, View } from "react-native";

import {
  EMPTY_GEAR_FORM,
  GEAR_FLAG_LABELS,
  GEAR_FLAGS_BY_TYPE,
  hasProtectionState,
  PROTECTION_LABELS,
  type GearFlag,
  type GearForm,
} from "../constants/gear";
import { colors } from "../theme";
import type { RouteType } from "../types/api";
import Button from "./ui/Button";
import CheckRow from "./ui/CheckRow";
import { Field, TextField } from "./ui/Field";
import SelectField from "./ui/SelectField";

const PROTECTION_OPTIONS = [
  { value: "", label: "Ni vneseno" },
  ...Object.entries(PROTECTION_LABELS).map(([value, label]) => ({ value, label })),
];

// Razdelek "Oprema za smer" v obrazcu: dolžina vrvi in kaj potrebuješ za varovanje.
export default function RouteGearFields({
  routeType,
  value,
  onChange,
}: {
  routeType: RouteType;
  value: GearForm;
  onChange: (value: GearForm) => void;
}) {
  const hasData =
    value.rope_length_m !== "" || value.flags.length > 0 || value.protection !== "" || value.note !== "";

  const toggle = (flag: GearFlag, on: boolean) =>
    onChange({ ...value, flags: on ? [...value.flags, flag] : value.flags.filter((f) => f !== flag) });

  return (
    <View style={styles.section}>
      <Text style={styles.hint}>
        Osnovna oprema (čelada, pas …) se doda samodejno. Kar pustiš prazno, se ne izpiše.
      </Text>

      <Field label="Dolžina vrvi [m]" hint="Prazno = ni vneseno, 0 = vrv ni potrebna.">
        <TextField
          keyboardType="number-pad"
          value={value.rope_length_m}
          onChangeText={(v) => onChange({ ...value, rope_length_m: v })}
        />
      </Field>

      <View>
        <Text style={styles.heading}>Kaj potrebuješ za varovanje?</Text>
        {GEAR_FLAGS_BY_TYPE[routeType].map((flag) => (
          <CheckRow
            key={flag}
            label={GEAR_FLAG_LABELS[flag]}
            value={value.flags.includes(flag)}
            onValueChange={(on) => toggle(flag, on)}
          />
        ))}
      </View>

      {hasProtectionState(routeType) && (
        <Field label="Opremljenost smeri">
          <SelectField
            value={value.protection}
            options={PROTECTION_OPTIONS}
            onChange={(v) => onChange({ ...value, protection: v })}
            title="Opremljenost smeri"
          />
        </Field>
      )}

      <Field label="Opomba k opremi">
        <TextField
          multiline
          autoCapitalize="sentences"
          autoCorrect
          maxLength={500}
          placeholder="npr. za sestop dva spusta po 25 m"
          value={value.note}
          onChangeText={(v) => onChange({ ...value, note: v })}
        />
      </Field>

      {hasData && (
        <Button title="Počisti opremo" variant="secondary" onPress={() => onChange(EMPTY_GEAR_FORM)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  heading: { fontSize: 14, fontWeight: "600", color: colors.alpine[800] },
  hint: { fontSize: 12, color: colors.alpine[500] },
});
