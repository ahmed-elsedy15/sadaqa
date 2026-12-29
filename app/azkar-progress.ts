import type { AzkarItem } from "./azkar-data";

export function cairoDayKey() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const part = (type: string) => parts.find((value) => value.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function readAzkarCounts(scope: string, items: AzkarItem[], day: string) {
  try {
    const stored = JSON.parse(localStorage.getItem(`azkar:${scope}:${day}`) || "[]") as number[];
    return items.map((item, index) => Math.min(item.repetitions, Math.max(0, stored[index] || 0)));
  } catch {
    return items.map(() => 0);
  }
}
