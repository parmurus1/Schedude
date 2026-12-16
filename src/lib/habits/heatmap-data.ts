import type { HeatCell } from "@/components/habits/heatmap";
import { addDaysISO, fmt, weekdayOf } from "@/lib/dates";
import type { DayStatus } from "./streaks";

/** Grade de semanas (dom→sáb) cobrindo os últimos `days` dias até hoje. */
export function weekGrid(today: string, days = 365): string[][] {
  const first = addDaysISO(today, -(days - 1));
  const start = addDaysISO(first, -weekdayOf(first)); // volta ao domingo
  const end = addDaysISO(today, 6 - weekdayOf(today));
  const weeks: string[][] = [];
  let cur: string[] = [];
  for (let d = start; d <= end; d = addDaysISO(d, 1)) {
    cur.push(d);
    if (cur.length === 7) {
      weeks.push(cur);
      cur = [];
    }
  }
  return weeks;
}

const STATUS_TEXT: Record<DayStatus, string> = {
  done: "feito",
  joker: "coringa",
  "auto-joker": "coringa (automático)",
  rest: "folga",
  miss: "não marcado",
  pending: "hoje, em aberto",
  future: "",
  untracked: "antes do hábito existir",
};

export function habitCells(grid: string[][], today: string, days: Map<string, DayStatus>): HeatCell[][] {
  return grid.map((w) =>
    w.map((d) => {
      if (d > today) return { date: d, tone: "none", label: "" } as HeatCell;
      const st = days.get(d);
      if (!st) return { date: d, tone: "none", label: "" } as HeatCell;
      const tone: HeatCell["tone"] =
        st === "done" ? "l4" : st === "joker" || st === "auto-joker" ? "l2" : st === "rest" ? "rest" : st === "pending" ? "pending" : "empty";
      return { date: d, tone, label: `${fmt(d, "d MMM yyyy")} · ${STATUS_TEXT[st]}` };
    }),
  );
}
