const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const relative = new Intl.RelativeTimeFormat("en-US", { numeric: "auto" });

/** 812200 becomes "812.2K". */
export const count = (n: number) => compact.format(n);

/** 187.4 becomes "187x", 6.52 becomes "6.5x". */
export const times = (n: number) => `${n >= 10 ? Math.round(n).toLocaleString("en-US") : n.toFixed(1)}x`;

const UNITS = [
  ["year", 365 * 24 * 60],
  ["month", 30 * 24 * 60],
  ["day", 24 * 60],
  ["hour", 60],
  ["minute", 1],
] as const;

/** "3 months ago" */
export function ago(date: number | string) {
  const minutes = (new Date(date).getTime() - Date.now()) / 60_000;
  const [unit, size] = UNITS.find(([, size]) => Math.abs(minutes) >= size) ?? UNITS[4];
  return Math.abs(minutes) < 1 ? "just now" : relative.format(Math.round(minutes / size), unit);
}
