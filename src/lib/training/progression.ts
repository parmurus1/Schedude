/**
 * Regra de progressão (determinística):
 * 1. Bateu o TOPO da faixa em TODAS as séries → mais volume (+1 série até 4; depois a faixa sobe).
 * 2. Sustentou o topo por 2 semanas (14 dias desde a primeira vez) → variação mais difícil,
 *    voltando a 3 séries e à faixa-base do novo exercício.
 * 3. Ficou abaixo do mínimo em alguma série → zera a contagem das 2 semanas (sem castigo:
 *    o plano não regride sozinho; isso é decisão sua).
 * Entre um e outro, nada muda: repetir a mesma coisa bem feita também é progresso.
 */
import { addDaysISO } from "../dates.ts";
import { EXERCISE_BY_SLUG, ladder, type Equipment } from "./library.ts";
import { baseRange } from "./generator.ts";

export type PlanState = {
  group_slug: string;
  exercise_slug: string;
  sets: number;
  target_min: number;
  target_max: number;
  top_since: string | null;
};

export type SetLog = { reps: number | null; seconds: number | null };

export type Progress = {
  next: PlanState;
  change: null | { kind: "volume" | "range" | "variation"; text: string };
};

const MAX_SETS = 4;

export function evaluateExercise(state: PlanState, sets: SetLog[], date: string, equipment: Equipment[]): Progress {
  const ex = EXERCISE_BY_SLUG[state.exercise_slug];
  const unit = ex?.unit ?? "reps";
  const values = sets.map((s) => (unit === "seconds" ? s.seconds : s.reps)).filter((v): v is number => v != null);
  if (values.length === 0) return { next: state, change: null };

  const allTop = values.length >= state.sets && values.every((v) => v >= state.target_max);
  const belowMin = values.some((v) => v < state.target_min);

  if (allTop) {
    const since = state.top_since ?? date;
    // 2 semanas sustentando → próxima variação
    if (state.top_since && state.top_since <= addDaysISO(date, -14)) {
      const steps = ladder(state.group_slug, equipment);
      const harder = steps.find((e) => e.level > (ex?.level ?? 0));
      if (harder) {
        const r = baseRange(harder);
        return {
          next: { ...state, exercise_slug: harder.slug, sets: 3, target_min: r.min, target_max: r.max, top_since: null },
          change: { kind: "variation", text: `Subiu de nível: ${harder.name}` },
        };
      }
    }
    if (state.sets < MAX_SETS) {
      return { next: { ...state, sets: state.sets + 1, top_since: since }, change: { kind: "volume", text: `Mais uma série: ${state.sets + 1} séries` } };
    }
    const step = unit === "seconds" ? 5 : 2;
    const cap = unit === "seconds" ? 120 : 25;
    if (state.target_max + step <= cap) {
      return {
        next: { ...state, target_min: state.target_min + step, target_max: state.target_max + step, top_since: since },
        change: { kind: "range", text: `Faixa nova: ${state.target_min + step}–${state.target_max + step}${unit === "seconds" ? " s" : ""}` },
      };
    }
    return { next: { ...state, top_since: since }, change: null };
  }

  if (belowMin && state.top_since) return { next: { ...state, top_since: null }, change: null };
  return { next: state, change: null };
}
