"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { addDaysISO, todayISO, weekdayOf } from "@/lib/dates";
import type { ActionResult } from "@/lib/data/types";
import { parseBRNumber } from "@/lib/format";
import { consistentWeeks, generatePlan, nextDayLabel } from "@/lib/training/generator";
import { EXERCISE_BY_SLUG, type Equipment } from "@/lib/training/library";
import { evaluateExercise } from "@/lib/training/progression";

const EQUIP = ["barra_porta", "paralelas", "elasticos", "halteres", "mochila"] as const;

const Onboarding = z.object({
  height_cm: z.number().min(120, "Altura em cm, ex.: 167").max(230),
  weight_kg: z.number().min(30).max(200).nullable(),
  age_years: z.number().int().min(12).max(80),
  sex: z.enum(["masculino", "feminino"]),
  training_level: z.enum(["iniciante", "intermediario", "avancado"]),
  activity_level: z.enum(["sedentario", "leve", "moderado", "ativo", "muito_ativo"]),
  pushup_max: z.number().int().min(0).max(150).nullable(),
  training_weekdays: z.array(z.number().int().min(0).max(6)).min(2, "Escolha pelo menos 2 dias.").max(4, "Na fase 1 são 3 dias; escolha no máximo 4."),
  equipment: z.array(z.enum(EQUIP)),
});

const numOrNull = (v: FormDataEntryValue | null) => {
  const x = parseBRNumber(v);
  return Number.isFinite(x) ? x : null;
};

async function createPlan(days: 3 | 4, weekdays: number[]) {
  const { supabase, userId } = await requireUser();
  const { data: profile } = await supabase.from("profiles").select("training_level,equipment,pushup_max").maybeSingle();
  const gen = generatePlan({
    level: (profile?.training_level ?? "iniciante") as "iniciante",
    days,
    equipment: (profile?.equipment ?? []) as Equipment[],
    pushupMax: profile?.pushup_max ?? null,
  });
  await supabase.from("training_plans").update({ active: false }).eq("active", true);
  const { data: plan, error } = await supabase
    .from("training_plans")
    .insert({ name: gen.name, phase: gen.phase, days_per_week: gen.days_per_week, weekdays, started_on: todayISO(), next_day_label: "A" })
    .select("id")
    .single();
  if (error || !plan) return { ok: false as const, error: "Não deu para criar o plano." };
  const { error: e2 } = await supabase.from("plan_exercises").insert(gen.items.map((i) => ({ ...i, user_id: userId, plan_id: plan.id })));
  if (e2) return { ok: false as const, error: "Não deu para montar os exercícios." };
  // O hábito "Treino" acompanha os dias escolhidos.
  await supabase.from("habits").update({ required_weekdays: weekdays }).ilike("name", "treino").is("archived_at", null);
  return { ok: true as const, planId: plan.id };
}

export async function saveOnboarding(_p: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const parsed = Onboarding.safeParse({
    height_cm: parseBRNumber(fd.get("height_cm")),
    weight_kg: numOrNull(fd.get("weight_kg")),
    age_years: Number(fd.get("age_years")),
    sex: fd.get("sex") ?? "masculino",
    training_level: fd.get("training_level") ?? "iniciante",
    activity_level: fd.get("activity_level") ?? "moderado",
    pushup_max: numOrNull(fd.get("pushup_max")),
    training_weekdays: fd.getAll("weekdays").map(Number).sort(),
    equipment: fd.getAll("equipment").map(String),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os campos." };
  const v = parsed.data;
  const { supabase, userId } = await requireUser();
  const { error } = await supabase
    .from("profiles")
    .update({
      height_cm: v.height_cm,
      age_years: v.age_years,
      sex: v.sex,
      training_level: v.training_level,
      activity_level: v.activity_level,
      pushup_max: v.pushup_max,
      training_weekdays: v.training_weekdays,
      training_days: 3,
      equipment: v.equipment,
      onboarded_at: new Date().toISOString(),
    })
    .eq("user_id", userId);
  if (error) return { ok: false, error: "Não deu para salvar seu perfil." };
  if (v.weight_kg != null) {
    await supabase.from("body_measurements").upsert({ user_id: userId, date: todayISO(), weight_kg: v.weight_kg }, { onConflict: "user_id,date" });
  }
  const r = await createPlan(3, v.training_weekdays);
  if (!r.ok) return r;
  revalidatePath("/", "layout");
  return { ok: true, message: "Plano montado. Bora começar leve." };
}

export async function saveTrainingSettings(_p: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const weekdays = fd.getAll("weekdays").map(Number).sort();
  const equipment = fd.getAll("equipment").map(String).filter((e): e is (typeof EQUIP)[number] => (EQUIP as readonly string[]).includes(e));
  const pushup = numOrNull(fd.get("pushup_max"));
  if (weekdays.length < 2 || weekdays.length > 4) return { ok: false, error: "Escolha de 2 a 4 dias de treino." };
  const { supabase, userId } = await requireUser();
  await supabase.from("profiles").update({ training_weekdays: weekdays, equipment, pushup_max: pushup }).eq("user_id", userId);
  await supabase.from("training_plans").update({ weekdays }).eq("active", true);
  await supabase.from("habits").update({ required_weekdays: weekdays }).ilike("name", "treino").is("archived_at", null);
  revalidatePath("/", "layout");
  return { ok: true, message: "Preferências salvas. O novo equipamento entra na próxima subida de nível." };
}

/** Recria o plano (3 ou 4 dias). 4 dias só depois de 4 semanas constantes. */
export async function regeneratePlan(days: 3 | 4): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const today = todayISO();
  const { data: profile } = await supabase.from("profiles").select("training_weekdays").maybeSingle();
  let weekdays = profile?.training_weekdays ?? [1, 3, 5];
  if (days === 4) {
    const weeks = await getConsistentWeeks(today);
    if (weeks < 4) return { ok: false, error: `O treino de 4 dias libera depois de 4 semanas seguidas com 3 treinos. Você está com ${weeks}.` };
    if (weekdays.length < 4) weekdays = [1, 2, 4, 5];
  } else if (weekdays.length > 3) weekdays = weekdays.slice(0, 3);
  const r = await createPlan(days, weekdays);
  if (!r.ok) return r;
  await supabase.from("profiles").update({ training_days: days, training_weekdays: weekdays }).eq("user_id", userId);
  revalidatePath("/", "layout");
  return { ok: true, message: days === 4 ? "Fase 2 liberada: superior/inferior em 4 dias." : "Plano recriado." };
}

export async function getConsistentWeeks(today: string): Promise<number> {
  const { supabase } = await requireUser();
  const wd = weekdayOf(today);
  const monday = addDaysISO(today, -((wd + 6) % 7));
  const weekStarts = Array.from({ length: 12 }, (_, i) => addDaysISO(monday, -7 * (11 - i)));
  const { data } = await supabase.from("workout_sessions").select("date").not("finished_at", "is", null).gte("date", weekStarts[0]);
  return consistentWeeks((data ?? []).map((d) => d.date), weekStarts);
}

export async function startSession(dayLabel: string) {
  const { supabase } = await requireUser();
  const today = todayISO();
  const { data: plan } = await supabase.from("training_plans").select("id").eq("active", true).maybeSingle();
  // Reaproveita sessão aberta do mesmo dia.
  const { data: open } = await supabase.from("workout_sessions").select("id").eq("date", today).is("finished_at", null).eq("day_label", dayLabel).maybeSingle();
  let id = open?.id;
  if (!id) {
    const { data, error } = await supabase.from("workout_sessions").insert({ date: today, day_label: dayLabel, plan_id: plan?.id ?? null }).select("id").single();
    if (error || !data) throw new Error("Não deu para começar o treino.");
    id = data.id;
  }
  redirect(`/fisico/treino/${id}`);
}

const FinishInput = z.object({
  sessionId: z.string().uuid(),
  sets: z
    .array(
      z.object({
        exercise_slug: z.string().min(1),
        set_number: z.number().int().min(1).max(10),
        reps: z.number().int().min(0).max(500).nullable(),
        seconds: z.number().int().min(0).max(3600).nullable(),
        rpe: z.number().int().min(1).max(10).nullable(),
      }),
    )
    .max(80),
  rpe: z.number().int().min(1).max(10).nullable(),
  energy: z.number().int().min(1).max(5).nullable(),
  duration_min: z.number().int().min(0).max(300).nullable(),
  notes: z.string().max(1000).nullable(),
});

export type FinishResult = ActionResult & { changes?: string[] };

export async function finishSession(input: z.input<typeof FinishInput>): Promise<FinishResult> {
  const parsed = FinishInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Confira os números das séries." };
  const v = parsed.data;
  const { supabase, userId } = await requireUser();
  const { data: session } = await supabase.from("workout_sessions").select("*").eq("id", v.sessionId).maybeSingle();
  if (!session) return { ok: false, error: "Treino não encontrado." };
  const logged = v.sets.filter((s) => s.reps != null || s.seconds != null);
  if (!logged.length) return { ok: false, error: "Registre pelo menos uma série antes de concluir." };

  await supabase.from("workout_sets").delete().eq("session_id", v.sessionId);
  const { error } = await supabase.from("workout_sets").insert(logged.map((s) => ({ ...s, user_id: userId, session_id: v.sessionId })));
  if (error) return { ok: false, error: "Não deu para salvar as séries." };
  const wasFinished = !!session.finished_at;
  await supabase
    .from("workout_sessions")
    .update({ finished_at: session.finished_at ?? new Date().toISOString(), rpe: v.rpe, energy: v.energy, duration_min: v.duration_min, notes: v.notes?.trim() || null })
    .eq("id", v.sessionId);

  const changes: string[] = [];
  if (!wasFinished && session.plan_id && session.day_label) {
    const [{ data: plan }, { data: items }, { data: profile }] = await Promise.all([
      supabase.from("training_plans").select("*").eq("id", session.plan_id).maybeSingle(),
      supabase.from("plan_exercises").select("*").eq("plan_id", session.plan_id).eq("day_label", session.day_label),
      supabase.from("profiles").select("equipment").maybeSingle(),
    ]);
    for (const it of items ?? []) {
      const sets = logged.filter((s) => s.exercise_slug === it.exercise_slug);
      const r = evaluateExercise(it, sets, session.date, (profile?.equipment ?? []) as Equipment[]);
      if (r.change || r.next.top_since !== it.top_since) {
        // A mudança vale para o mesmo grupo em todos os dias do plano.
        const patch = {
          exercise_slug: r.next.exercise_slug,
          sets: r.next.sets,
          target_min: r.next.target_min,
          target_max: r.next.target_max,
          top_since: r.next.top_since,
          ...(r.change ? { last_change: r.change.text, last_change_at: session.date } : {}),
        };
        await supabase.from("plan_exercises").update(patch).eq("plan_id", session.plan_id).eq("group_slug", it.group_slug).eq("exercise_slug", it.exercise_slug);
        if (r.change) changes.push(`${(EXERCISE_BY_SLUG[it.exercise_slug]?.name ?? it.exercise_slug).split(" (")[0]}: ${r.change.text.charAt(0).toLowerCase()}${r.change.text.slice(1)}`);
      }
    }
    if (plan) await supabase.from("training_plans").update({ next_day_label: nextDayLabel(session.day_label, plan.phase) }).eq("id", plan.id);
    // Marca o hábito "Treino" do dia.
    const { data: habit } = await supabase.from("habits").select("id").ilike("name", "treino").is("archived_at", null).maybeSingle();
    if (habit) await supabase.from("habit_logs").upsert({ user_id: userId, habit_id: habit.id, date: session.date, status: "done" }, { onConflict: "habit_id,date" });
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Treino registrado.", changes };
}

export async function deleteSession(id: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("workout_sessions").delete().eq("id", id);
  if (error) return { ok: false, error: "Não deu para apagar." };
  revalidatePath("/", "layout");
  return { ok: true, message: "Treino apagado." };
}
