import type { Habit } from "@/lib/data/types";
import { weekdayOf } from "@/lib/dates";

/** O hábito é "cobrado" nesse dia? Fora disso é folga (não quebra streak). */
export function isRequiredOn(h: Pick<Habit, "required_weekdays" | "weekend_rest">, iso: string): boolean {
  const wd = weekdayOf(iso);
  if (h.weekend_rest && (wd === 0 || wd === 6)) return false;
  return h.required_weekdays.includes(wd);
}
