// Slovenski zapis zneskov in števnikov.

export function formatEur(value: number): string {
  const text = Number.isInteger(value) ? String(value) : value.toFixed(2).replace(".", ",");
  return `${text} €`;
}

// forms = [1, 2, 3-4, 5+], npr. ["noč", "noči", "noči", "noči"]
export function plural(count: number, forms: [string, string, string, string]): string {
  const rest = count % 100;
  const index = rest === 1 ? 0 : rest === 2 ? 1 : rest === 3 || rest === 4 ? 2 : 3;
  return `${count} ${forms[index]}`;
}

export const nightsLabel = (n: number) => plural(n, ["noč", "noči", "noči", "noči"]);
export const guestsLabel = (n: number) => plural(n, ["oseba", "osebi", "osebe", "oseb"]);
export const bedsLabel = (n: number) => plural(n, ["ležišče", "ležišči", "ležišča", "ležišč"]);
