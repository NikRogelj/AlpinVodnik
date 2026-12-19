// Datumi rezervacij so nizi "LLLL-MM-DD" (brez ure in časovnega pasu). Računamo v UTC,
// da prehod na poletni čas ne more premakniti dneva. Nize je mogoče primerjati z < in >.

export const MONTH_NAMES = [
  "januar", "februar", "marec", "april", "maj", "junij",
  "julij", "avgust", "september", "oktober", "november", "december",
];

export const WEEKDAY_NAMES = ["Po", "To", "Sr", "Če", "Pe", "So", "Ne"];

const DAY_MS = 86_400_000;

function toUtc(iso: string): number {
  const [year, month, day] = iso.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

export function toIso(year: number, month: number, day: number): string {
  return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  return new Date(toUtc(iso) + days * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

// 0 = ponedeljek ... 6 = nedelja
export function weekdayIndex(iso: string): number {
  return (new Date(toUtc(iso)).getUTCDay() + 6) % 7;
}

export function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day}. ${month}. ${year}`;
}

// Današnji datum na telefonu (za razvrščanje na prihodnje/pretekle).
export function todayIso(): string {
  const now = new Date();
  return toIso(now.getFullYear(), now.getMonth() + 1, now.getDate());
}
