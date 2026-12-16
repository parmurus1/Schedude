import { addDaysISO, isoToDate } from "@/lib/dates";

export type IncomeRule = { rule: string; day_of_month: number | null; amount: number; name: string };

function lastDayOfMonth(y: number, m: number) {
  return new Date(y, m + 1, 0).getDate();
}

/** Primeiro dia útil (seg–sex) do mês. Feriados não são considerados (decisão documentada). */
export function firstBusinessDay(y: number, m: number): string {
  for (let d = 1; d <= 7; d++) {
    const wd = new Date(y, m, d).getDay();
    if (wd !== 0 && wd !== 6) return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }
  return `${y}-${String(m + 1).padStart(2, "0")}-01`;
}

/** Data (yyyy-mm-dd) em que a regra cai no mês (y, m 0-based). */
export function incomeDateInMonth(src: Pick<IncomeRule, "rule" | "day_of_month">, y: number, m: number): string {
  if (src.rule === "first_business_day") return firstBusinessDay(y, m);
  const d = Math.min(src.day_of_month ?? 1, lastDayOfMonth(y, m));
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** Próxima entrada estritamente depois de hoje. */
export function nextIncome(sources: IncomeRule[], today: string): { date: string; amount: number; name: string } | null {
  const t = isoToDate(today);
  let best: { date: string; amount: number; name: string } | null = null;
  for (const s of sources) {
    for (let k = 0; k < 2; k++) {
      const y = t.getFullYear() + Math.floor((t.getMonth() + k) / 12);
      const m = (t.getMonth() + k) % 12;
      const d = incomeDateInMonth(s, y, m);
      if (d > today) {
        if (!best || d < best.date) best = { date: d, amount: Number(s.amount), name: s.name };
        break;
      }
    }
  }
  return best;
}

/** Dias até a data (hoje conta como 1 dia de gasto). */
export function daysUntil(today: string, date: string): number {
  let n = 0;
  let d = today;
  while (d < date && n < 400) {
    d = addDaysISO(d, 1);
    n++;
  }
  return Math.max(1, n);
}
