/**
 * Streaks sem culpa.
 * - Dia fora dos dias obrigatórios (ou fim de semana com folga) = FOLGA: não conta, não quebra.
 * - Dia obrigatório perdido consome um CORINGA do mês automaticamente (se houver): não quebra.
 * - Hoje ainda em aberto nunca quebra nada (o dia não acabou).
 * O streak conta dias cumpridos (feitos + protegidos por coringa).
 */
import { addDaysISO } from "../dates.ts";
import { type HabitSchedule, isRequiredOn } from "./schedule.ts";

export type DayStatus = "done" | "joker" | "auto-joker" | "rest" | "miss" | "pending" | "future" | "untracked";

export type HabitInput = HabitSchedule & { jokers_per_month: number; start: string };

export type HabitStats = {
  current: number;
  longest: number;
  monthRate: number | null; // 0..1, null se ainda não houve dia cobrado no mês
  monthDone: number;
  monthRequired: number;
  jokersLeft: number;
  days: Map<string, DayStatus>;
};

export function computeHabitStats(h: HabitInput, logs: Map<string, "done" | "joker">, from: string, today: string): HabitStats {
  const days = new Map<string, DayStatus>();
  let current = 0;
  let longest = 0;
  let jokersUsed = 0;
  let month = "";
  const start = from < h.start ? h.start : from;
  // começa a contar streak desde o início do hábito, mesmo que o mapa exibido seja menor
  const iterStart = h.start;
  let monthDone = 0;
  let monthRequired = 0;

  for (let d = iterStart; d <= today; d = addDaysISO(d, 1)) {
    const m = d.slice(0, 7);
    if (m !== month) {
      month = m;
      jokersUsed = 0;
      monthDone = 0;
      monthRequired = 0;
    }
    const log = logs.get(d);
    const required = isRequiredOn(h, d);
    let st: DayStatus;
    if (log === "done") {
      st = "done";
      current++;
      if (required) {
        monthDone++;
        monthRequired++;
      }
    } else if (log === "joker") {
      st = "joker";
      jokersUsed++;
      current++;
      if (required) {
        monthDone++;
        monthRequired++;
      }
    } else if (!required) {
      st = "rest";
    } else if (d === today) {
      st = "pending";
    } else if (jokersUsed < h.jokers_per_month) {
      st = "auto-joker";
      jokersUsed++;
      monthRequired++;
      monthDone++;
    } else {
      st = "miss";
      current = 0;
      monthRequired++;
    }
    longest = Math.max(longest, current);
    if (d >= start) days.set(d, st);
  }

  return {
    current,
    longest,
    monthRate: monthRequired > 0 ? monthDone / monthRequired : null,
    monthDone,
    monthRequired,
    jokersLeft: Math.max(0, h.jokers_per_month - jokersUsed),
    days,
  };
}

/** Nível 0–4 do heatmap geral a partir da fração de hábitos cumpridos no dia. */
export function levelOf(ratio: number | null): 0 | 1 | 2 | 3 | 4 {
  if (ratio == null || ratio <= 0) return 0;
  if (ratio < 0.34) return 1;
  if (ratio < 0.67) return 2;
  if (ratio < 1) return 3;
  return 4;
}
