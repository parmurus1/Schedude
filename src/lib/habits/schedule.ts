import { weekdayOf } from "../dates.ts";

export type HabitSchedule = { required_weekdays: number[]; weekend_rest: boolean };

/** O hábito é "cobrado" nesse dia? Fora disso é folga (não quebra streak). */
export function isRequiredOn(h: HabitSchedule, iso: string): boolean {
  const wd = weekdayOf(iso);
  if (h.weekend_rest && (wd === 0 || wd === 6)) return false;
  return h.required_weekdays.includes(wd);
}
