import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WorkoutLogger } from "@/components/fisico/workout-logger-client";
import { cap, fmtLongDay } from "@/lib/dates";
import { getActivePlan, getPreviousSets, getSession } from "@/lib/data/physical";
import { COOLDOWN, WARMUP } from "@/lib/training/generator";
import { EXERCISE_BY_SLUG } from "@/lib/training/library";

export const metadata: Metadata = { title: "Treino" };

export default async function TreinoPage(props: PageProps<"/fisico/treino/[id]">) {
  const { id } = await props.params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const data = await getSession(id);
  if (!data) notFound();
  const { session, sets } = data;
  const active = await getActivePlan();
  const planItems = active && active.plan.id === session.plan_id ? (active.days.get(session.day_label ?? "") ?? []) : [];

  type Ex = { slug: string; name: string; unit: "reps" | "seconds"; unilateral: boolean; cues: string; sets: number; min: number | null; max: number | null; rest: number };
  let exercises: Ex[];
  if (session.finished_at) {
    const slugs = [...new Set(sets.map((s) => s.exercise_slug))];
    exercises = slugs.map((slug) => {
      const ex = EXERCISE_BY_SLUG[slug];
      return { slug, name: ex?.name ?? slug, unit: ex?.unit ?? "reps", unilateral: !!ex?.unilateral, cues: ex?.cues ?? "", sets: Math.max(1, sets.filter((s) => s.exercise_slug === slug).length), min: null, max: null, rest: 60 };
    });
  } else {
    exercises = planItems.map((it) => {
      const ex = EXERCISE_BY_SLUG[it.exercise_slug];
      return { slug: it.exercise_slug, name: ex?.name ?? it.exercise_slug, unit: ex?.unit ?? "reps", unilateral: !!ex?.unilateral, cues: ex?.cues ?? "", sets: it.sets, min: it.target_min, max: it.target_max, rest: it.rest_seconds };
    });
  }
  const previous = await getPreviousSets(exercises.map((e) => e.slug), session.id);

  return (
    <WorkoutLogger
      session={{ id: session.id, label: session.day_label ?? "", dateLabel: cap(fmtLongDay(session.date)), finished: !!session.finished_at, startedAt: session.created_at, rpe: session.rpe, energy: session.energy, duration: session.duration_min, notes: session.notes }}
      exercises={exercises.map((e) => ({ ...e, previous: previous.get(e.slug)?.values ?? null }))}
      initialSets={sets.map((s) => ({ exercise_slug: s.exercise_slug, set_number: s.set_number, value: s.reps ?? s.seconds ?? null, rpe: s.rpe }))}
      warmup={WARMUP.map((w) => ({ name: EXERCISE_BY_SLUG[w.slug]?.name ?? w.slug, amount: w.amount }))}
      cooldown={COOLDOWN.map((w) => ({ name: EXERCISE_BY_SLUG[w.slug]?.name ?? w.slug, amount: w.amount }))}
    />
  );
}
