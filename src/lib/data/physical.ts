import "server-only";
import { requireUser } from "@/lib/auth/session";
import { targets, type Activity, type Sex, type Targets } from "@/lib/nutrition/targets";
import { fetchAll } from "./fetch-all";
import type { Row } from "./types";

export type PlanExercise = Row<"plan_exercises">;
export type Session = Row<"workout_sessions">;
export type WorkoutSet = Row<"workout_sets">;
export type FoodLog = Row<"food_logs">;

export async function getProfile() {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("profiles").select("*").maybeSingle();
  return data;
}

export async function getLatestWeight(): Promise<{ kg: number; date: string } | null> {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("body_measurements").select("date,weight_kg").not("weight_kg", "is", null).order("date", { ascending: false }).limit(1).maybeSingle();
  return data?.weight_kg ? { kg: Number(data.weight_kg), date: data.date } : null;
}

export async function getTargets(): Promise<{ targets: Targets | null; missing: string[]; weight: { kg: number; date: string } | null; profile: Row<"profiles"> | null }> {
  const [profile, weight] = await Promise.all([getProfile(), getLatestWeight()]);
  const missing: string[] = [];
  if (!profile?.height_cm) missing.push("altura");
  if (!profile?.age_years) missing.push("idade");
  if (!weight) missing.push("peso (uma vez basta)");
  if (!profile || missing.length) return { targets: null, missing, weight, profile };
  return {
    targets: targets({
      sex: (profile.sex ?? "masculino") as Sex,
      weightKg: weight!.kg,
      heightCm: Number(profile.height_cm),
      age: profile.age_years!,
      activity: profile.activity_level as Activity,
      offset: profile.calorie_offset,
    }),
    missing,
    weight,
    profile,
  };
}

export async function getActivePlan() {
  const { supabase } = await requireUser();
  const { data: plan } = await supabase.from("training_plans").select("*").eq("active", true).maybeSingle();
  if (!plan) return null;
  const { data: items } = await supabase.from("plan_exercises").select("*").eq("plan_id", plan.id).order("day_label").order("position");
  const days = new Map<string, PlanExercise[]>();
  for (const it of items ?? []) days.set(it.day_label, [...(days.get(it.day_label) ?? []), it]);
  return { plan, days };
}

export async function getSessions(limit = 30) {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("workout_sessions").select("*").order("date", { ascending: false }).order("created_at", { ascending: false }).limit(limit);
  return data ?? [];
}

export async function getSession(id: string) {
  const { supabase } = await requireUser();
  const [{ data: session }, { data: sets }] = await Promise.all([
    supabase.from("workout_sessions").select("*").eq("id", id).maybeSingle(),
    supabase.from("workout_sets").select("*").eq("session_id", id).order("set_number"),
  ]);
  return session ? { session, sets: sets ?? [] } : null;
}

/** Séries da última sessão concluída (antes desta) para cada exercício: "da última vez". */
export async function getPreviousSets(slugs: string[], beforeSessionId: string) {
  const { supabase } = await requireUser();
  if (!slugs.length) return new Map<string, { date: string; values: number[] }>();
  const { data } = await supabase
    .from("workout_sets")
    .select("exercise_slug,set_number,reps,seconds,session_id,workout_sessions!inner(date,finished_at)")
    .in("exercise_slug", slugs)
    .neq("session_id", beforeSessionId)
    .not("workout_sessions.finished_at", "is", null)
    .order("created_at", { ascending: false })
    .limit(200);
  const out = new Map<string, { date: string; session: string; values: number[] }>();
  for (const s of data ?? []) {
    const cur = out.get(s.exercise_slug);
    const v = s.reps ?? s.seconds ?? 0;
    if (!cur) out.set(s.exercise_slug, { date: s.workout_sessions.date, session: s.session_id, values: [v] });
    else if (cur.session === s.session_id) cur.values.push(v);
  }
  return out;
}

/** Histórico de força: por exercício, melhor série e volume total de cada treino concluído. */
export async function getStrengthHistory() {
  const { supabase } = await requireUser();
  const [sessions, sets] = await Promise.all([
    fetchAll<Session>((a, b) => supabase.from("workout_sessions").select("*").not("finished_at", "is", null).order("date").range(a, b)),
    fetchAll<WorkoutSet>((a, b) => supabase.from("workout_sets").select("*").order("created_at").range(a, b)),
  ]);
  const dateOf = new Map(sessions.map((s) => [s.id, s.date]));
  const byEx = new Map<string, Map<string, { best: number; total: number; sets: number }>>();
  for (const s of sets) {
    const date = dateOf.get(s.session_id);
    if (!date) continue;
    const v = s.reps ?? s.seconds ?? 0;
    const m = byEx.get(s.exercise_slug) ?? new Map();
    const cur = m.get(date) ?? { best: 0, total: 0, sets: 0 };
    cur.best = Math.max(cur.best, v);
    cur.total += v;
    cur.sets += 1;
    m.set(date, cur);
    byEx.set(s.exercise_slug, m);
  }
  return { sessions, byEx };
}

export async function getFoodDay(date: string) {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("food_logs").select("*").eq("date", date).order("created_at");
  const logs = data ?? [];
  const r1 = (v: number) => Math.round(v * 10) / 10;
  const totals = {
    kcal: r1(logs.reduce((a, l) => a + Number(l.kcal), 0)),
    protein_g: r1(logs.reduce((a, l) => a + Number(l.protein_g), 0)),
    carbs_g: r1(logs.reduce((a, l) => a + Number(l.carbs_g), 0)),
    fat_g: r1(logs.reduce((a, l) => a + Number(l.fat_g), 0)),
  };
  return { logs, totals };
}

export async function getUserMeals() {
  const { supabase } = await requireUser();
  const { data } = await supabase
    .from("user_meals")
    .select("*, user_meal_items(*, foods(name,kcal,protein_g,carbs_g,fat_g), user_foods(name,kcal,protein_g,carbs_g,fat_g))")
    .order("use_count", { ascending: false })
    .order("name");
  return (data ?? []).map((m) => {
    const items = [...m.user_meal_items]
      .sort((a, b) => a.position - b.position)
      .map((i) => {
        const f = i.foods ?? i.user_foods;
        const g = Number(i.grams);
        const k = (v: number | null | undefined) => (Number(v ?? 0) * g) / 100;
        return {
          kind: i.food_id != null ? ("taco" as const) : ("user" as const),
          id: String(i.food_id ?? i.user_food_id),
          name: f?.name ?? "?",
          grams: g,
          kcal: k(f?.kcal),
          protein_g: k(f?.protein_g),
          per100: { kcal: Number(f?.kcal ?? 0), protein_g: Number(f?.protein_g ?? 0), carbs_g: Number(f?.carbs_g ?? 0), fat_g: Number(f?.fat_g ?? 0) },
        };
      });
    return {
      id: m.id,
      name: m.name,
      default_meal_type: m.default_meal_type,
      use_count: m.use_count,
      items,
      kcal: Math.round(items.reduce((a, i) => a + i.kcal, 0)),
      protein_g: Math.round(items.reduce((a, i) => a + i.protein_g, 0)),
    };
  });
}
export type SavedMeal = Awaited<ReturnType<typeof getUserMeals>>[number];

export async function getMeasurements() {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("body_measurements").select("*").order("date", { ascending: false }).limit(60);
  return data ?? [];
}

/** URLs assinadas (1 h) para fotos privadas. */
export async function signedUrls(bucket: "meal-photos" | "progress-photos", paths: string[]) {
  const { supabase } = await requireUser();
  const uniq = [...new Set(paths.filter(Boolean))];
  if (!uniq.length) return new Map<string, string>();
  const { data } = await supabase.storage.from(bucket).createSignedUrls(uniq, 3600);
  return new Map((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path!, d.signedUrl]));
}
