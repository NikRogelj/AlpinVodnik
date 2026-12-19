import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radius } from "../theme";
import type { HutAvailability } from "../types/api";
import { canArrive, canStay, indexDays, selectDate, type Stay } from "../utils/availability";
import { formatDate, MONTH_NAMES, toIso, WEEKDAY_NAMES, weekdayIndex } from "../utils/dates";

interface Props {
  availability: HutAvailability;
  guests: number;
  stay: Stay;
  onChange: (stay: Stay) => void;
}

// Mesec kot število (leto * 12 + mesec 0-11), da je premikanje preprosto.
const monthNumber = (iso: string) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1;

export default function AvailabilityCalendar({ availability, guests, stay, onChange }: Props) {
  const days = useMemo(() => indexDays(availability), [availability]);
  const firstMonth = monthNumber(availability.today);
  const lastMonth = monthNumber(availability.days[availability.days.length - 1].date);

  // Začnemo pri prvem mesecu s prostim dnem (sezonske koče so pozimi zaprte).
  const [month, setMonth] = useState(() => {
    const first = availability.days.find((d) => d.date >= availability.today && d.open && d.free_beds > 0);
    return first ? monthNumber(first.date) : firstMonth;
  });

  const year = Math.floor(month / 12);
  const monthIndex = month % 12;

  const cells: (string | null)[] = [];
  const first = toIso(year, monthIndex + 1, 1);
  for (let i = 0; i < weekdayIndex(first); i++) cells.push(null);
  const dayCount = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  for (let day = 1; day <= dayCount; day++) cells.push(toIso(year, monthIndex + 1, day));
  while (cells.length % 7 !== 0) cells.push(null);

  // Manj kot petina ležišč (ali 5) = "malo prostih"; prazna koča to nikoli ni.
  const fewLimit = Math.min(
    availability.capacity - 1,
    Math.max(5, Math.round(availability.capacity * 0.2))
  );
  const choosingDeparture = Boolean(stay.checkIn && !stay.checkOut);

  return (
    <View style={styles.root}>
      <View style={styles.monthRow}>
        <Pressable
          onPress={() => setMonth(month - 1)}
          disabled={month <= firstMonth}
          hitSlop={10}
          accessibilityLabel="Prejšnji mesec"
          style={[styles.arrow, month <= firstMonth && styles.arrowDisabled]}
        >
          <ChevronLeft size={20} color={colors.ink} />
        </Pressable>
        <Text style={styles.monthTitle}>
          {MONTH_NAMES[monthIndex]} {year}
        </Text>
        <Pressable
          onPress={() => setMonth(month + 1)}
          disabled={month >= lastMonth}
          hitSlop={10}
          accessibilityLabel="Naslednji mesec"
          style={[styles.arrow, month >= lastMonth && styles.arrowDisabled]}
        >
          <ChevronRight size={20} color={colors.ink} />
        </Pressable>
      </View>

      <View style={styles.grid}>
        {WEEKDAY_NAMES.map((name) => (
          <View key={name} style={styles.cell}>
            <Text style={styles.weekday}>{name}</Text>
          </View>
        ))}
        {cells.map((date, i) => {
          if (!date) return <View key={`blank-${i}`} style={styles.cell} />;

          const day = days.get(date);
          const inRange = day !== undefined && date >= availability.today;
          const closed = inRange && !day.open;
          const full = inRange && day.open && day.free_beds < guests;
          const few = inRange && day.open && !full && day.free_beds <= fewLimit;

          const departurePossible =
            choosingDeparture && canStay(availability, days, stay.checkIn as string, date, guests);
          const pressable =
            departurePossible || date === stay.checkIn || canArrive(availability, days, date, guests);

          const endpoint = date === stay.checkIn || date === stay.checkOut;
          const between =
            stay.checkIn && stay.checkOut && date > stay.checkIn && date < stay.checkOut;

          let background = "transparent";
          let foreground: string = colors.inkAlpha(0.3); // pretekli ali nedosegljivi dnevi
          let caption = "";
          if (closed) {
            background = colors.inkAlpha(0.06);
            caption = "zaprto";
          } else if (full) {
            background = colors.red100;
            foreground = colors.red800;
            caption = day.free_beds === 0 ? "polno" : String(day.free_beds);
          } else if (inRange) {
            background = few ? "#FEF3C7" : "#DCFCE7";
            foreground = few ? colors.amber700 : colors.green700;
            caption = String(day.free_beds);
          }
          if (between) {
            background = colors.mist;
            foreground = colors.ink;
          }
          if (endpoint) {
            background = colors.accent;
            foreground = colors.white;
          }

          return (
            <View key={date} style={styles.cell}>
              <Pressable
                onPress={() => onChange(selectDate(availability, days, stay, date, guests))}
                disabled={!pressable}
                accessibilityRole="button"
                accessibilityState={{ disabled: !pressable, selected: endpoint }}
                accessibilityLabel={`${formatDate(date)}${caption ? `, ${caption}` : ""}`}
                style={[
                  styles.day,
                  { backgroundColor: background },
                  departurePossible && !endpoint && styles.departure,
                ]}
              >
                <Text style={[styles.dayNumber, { color: foreground }]}>{Number(date.slice(8))}</Text>
                <Text numberOfLines={1} style={[styles.caption, { color: foreground }]}>
                  {caption}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>

      <Text style={styles.legend}>
        Številka pod dnevom so prosta ležišča za tisto noč. Zeleno: prosto, oranžno: malo prostih,
        rdeče: premalo prostora, sivo: zaprto.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 10 },
  monthRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  monthTitle: { fontSize: 17, fontWeight: "700", color: colors.ink, textTransform: "capitalize" },
  arrow: { padding: 8, borderRadius: radius.sm, backgroundColor: colors.mist },
  arrowDisabled: { opacity: 0.35 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, padding: 2 },
  weekday: { textAlign: "center", fontSize: 11, fontWeight: "700", color: colors.inkAlpha(0.5) },
  day: {
    height: 46,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  departure: { borderColor: colors.accent, borderStyle: "dashed" },
  dayNumber: { fontSize: 14, fontWeight: "700" },
  caption: { fontSize: 10 },
  legend: { fontSize: 12, color: colors.inkAlpha(0.55) },
});
