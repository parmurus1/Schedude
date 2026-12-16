/**
 * Gerador determinístico de treino (sem IA). Começa CONSERVADOR: é melhor sobrar
 * fôlego no primeiro mês do que travar com dor muscular e largar.
 *
 * Fase 1: 3 dias/semana, corpo inteiro alternando A/B (A-B-A, B-A-B…), 45–60 min.
 * Fase 2 (opcional, liberada após 4 semanas constantes): 4 dias, superior/inferior.
 */
import { EXERCISE_BY_SLUG, ladder, type Equipment, type Exercise } from "./library.ts";

export type TrainingLevel = "iniciante" | "intermediario" | "avancado";

export type GenInput = {
  level: TrainingLevel;
  days: 3 | 4;
  equipment: Equipment[];
  pushupMax: number | null;
};

export type PlanItem = {
  day_label: string;
  position: number;
  group_slug: string;
  exercise_slug: string;
  sets: number;
  target_min: number;
  target_max: number;
  rest_seconds: number;
};

export type GeneratedPlan = {
  name: string;
  phase: 1 | 2;
  days_per_week: 3 | 4;
  items: PlanItem[];
};

/** Estrutura dos dias: grupos de exercício em ordem. */
const LAYOUT: Record<1 | 2, Record<string, string[]>> = {
  1: {
    A: ["push", "row", "squat", "hinge", "core_front", "calf"],
    B: ["push", "rear", "lunge", "wallsit", "core_lower", "core_side"],
  },
  2: {
    A: ["push", "row", "rear", "core_front"],
    B: ["squat", "hinge", "calf", "core_lower"],
    C: ["push", "row", "rear", "core_side"],
    D: ["lunge", "wallsit", "hinge", "core_front"],
  },
};

export const WARMUP = [
  { slug: "polichinelo", amount: "60 s" },
  { slug: "rotacao-bracos", amount: "45 s" },
  { slug: "mobilidade-quadril", amount: "60 s" },
  { slug: "gato-camelo", amount: "8 reps" },
];
export const COOLDOWN = [
  { slug: "alongamento-peitoral", amount: "30 s por lado" },
  { slug: "alongamento-posterior", amount: "45 s" },
  { slug: "alongamento-quadriceps", amount: "30 s por lado" },
  { slug: "respiracao", amount: "60 s" },
];

const START_LEVEL: Record<TrainingLevel, number> = { iniciante: 1, intermediario: 2, avancado: 3 };

/** Faixa-base de uma série, por tipo de exercício. */
export function baseRange(ex: Exercise, level: TrainingLevel = "iniciante"): { min: number; max: number } {
  if (ex.unit === "seconds") {
    if (ex.group === "row" || ex.group === "rear") return level === "iniciante" ? { min: 10, max: 20 } : { min: 15, max: 30 };
    if (ex.group === "wallsit") return level === "iniciante" ? { min: 20, max: 40 } : { min: 30, max: 60 };
    return level === "iniciante" ? { min: 15, max: 30 } : { min: 25, max: 45 };
  }
  if (ex.group === "calf") return { min: 12, max: 20 };
  if (ex.group === "push" || ex.group === "rear" || ex.group === "row") return { min: 6, max: 10 };
  return level === "iniciante" ? { min: 8, max: 12 } : { min: 10, max: 15 };
}

/** Escolhe o exercício de partida de um grupo. */
function startExercise(group: string, input: GenInput): Exercise {
  const steps = ladder(group, input.equipment);
  if (group === "push" && input.pushupMax != null) {
    // Flexão no chão só se já faz pelo menos 8 boas; diamante só acima de 25.
    const target = input.pushupMax < 8 ? 1 : input.pushupMax <= 25 ? 2 : 3;
    return steps.find((e) => e.level === target) ?? steps[0];
  }
  const want = START_LEVEL[input.level];
  // Grupos com poucos degraus: nunca pula para o último de cara.
  const cap = Math.max(1, steps.length - 1);
  const lvl = Math.min(want, cap);
  return [...steps].reverse().find((e) => e.level <= lvl) ?? steps[0];
}

/** Faixa de flexão calibrada pelo teste de máximo (40–65% do máximo). */
function pushRange(input: GenInput, ex: Exercise): { min: number; max: number } {
  if (input.pushupMax == null || ex.level !== 2) return baseRange(ex, input.level);
  const min = Math.max(4, Math.round(input.pushupMax * 0.4));
  return { min, max: Math.max(min + 3, Math.round(input.pushupMax * 0.65)) };
}

export function generatePlan(input: GenInput): GeneratedPlan {
  const phase: 1 | 2 = input.days === 4 ? 2 : 1;
  const items: PlanItem[] = [];
  for (const [day, groups] of Object.entries(LAYOUT[phase])) {
    groups.forEach((group, i) => {
      const ex = startExercise(group, input);
      const r = group === "push" ? pushRange(input, ex) : baseRange(ex, input.level);
      items.push({
        day_label: day,
        position: i,
        group_slug: group,
        exercise_slug: ex.slug,
        sets: input.level === "iniciante" ? 3 : 3,
        target_min: r.min,
        target_max: r.max,
        rest_seconds: ex.pattern === "core" || group === "calf" ? 45 : 75,
      });
    });
  }
  return {
    name: phase === 1 ? "Fase 1 · Corpo inteiro A/B" : "Fase 2 · Superior/Inferior",
    phase,
    days_per_week: input.days,
    items,
  };
}

/** Estimativa de duração (min) de um dia de treino, com aquecimento e desaquecimento. */
export function estimateMinutes(items: Pick<PlanItem, "sets" | "target_max" | "rest_seconds" | "exercise_slug">[]): number {
  let s = 6 * 60 + 5 * 60; // aquecimento + desaquecimento
  for (const it of items) {
    const ex = EXERCISE_BY_SLUG[it.exercise_slug];
    const work = ex?.unit === "seconds" ? it.target_max : it.target_max * 3;
    const sides = ex?.unilateral ? 2 : 1;
    s += it.sets * (work * sides + it.rest_seconds) + 30;
  }
  return Math.round(s / 60);
}

/** Ordem dos dias: alterna A/B na fase 1, roda A-B-C-D na fase 2. */
export function nextDayLabel(current: string, phase: number): string {
  const order = phase === 2 ? ["A", "B", "C", "D"] : ["A", "B"];
  const i = order.indexOf(current);
  return order[(i + 1) % order.length] ?? "A";
}

/**
 * 4 dias libera depois de 4 semanas seguidas com pelo menos 3 treinos concluídos.
 * `sessionDates` = datas (yyyy-MM-dd) de treinos concluídos; `weekStarts` = segundas das últimas semanas.
 */
export function consistentWeeks(sessionDates: string[], weekStarts: string[]): number {
  let streak = 0;
  for (let i = weekStarts.length - 1; i >= 0; i--) {
    const start = weekStarts[i];
    const end = i + 1 < weekStarts.length ? weekStarts[i + 1] : "9999-12-31";
    const n = sessionDates.filter((d) => d >= start && d < end).length;
    if (n >= 3) streak++;
    else if (i === weekStarts.length - 1) continue; // semana atual ainda em andamento
    else break;
  }
  return streak;
}
