import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDaysISO, weekdayOf } from "@/lib/dates";
import { isRequiredOn } from "@/lib/habits/schedule";
import { targets, type Activity, type Sex } from "@/lib/nutrition/targets";
import type { Database } from "@/lib/supabase/database.types";
import { EXERCISE_BY_SLUG } from "@/lib/training/library";
import type { WeeklyData } from "./types";

type DB = SupabaseClient<Database>;

export function mondayOf(iso: string): string {
  return addDaysISO(iso, -((weekdayOf(iso) + 6) % 7));
}

const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);

/**
 * Junta os números de uma semana (segunda a domingo). Recebe o cliente e o usuário
 * explicitamente para funcionar tanto na página (RLS) quanto no cron (service role).
 */
export async function collectWeek(db: DB, userId: string, weekStart: string, today: string): Promise<WeeklyData> {
  const weekEnd = addDaysISO(weekStart, 6);
  const until = today < weekEnd ? today : weekEnd;
  const prevStart = addDaysISO(weekStart, -7);
  const startTs = `${weekStart}T00:00:00-03:00`;
  const endTs = `${addDaysISO(weekEnd, 1)}T00:00:00-03:00`;
  const days: string[] = [];
  for (let d = weekStart; d <= until; d = addDaysISO(d, 1)) days.push(d);

  const [habits, logs, tasksCreated, tasksDone, wins, plan, sessions, food, profile, weight, txs, categories, pots, balances, journal] = await Promise.all([
    db.from("habits").select("*").eq("user_id", userId).is("archived_at", null).order("position").then((r) => r.data ?? []),
    db.from("habit_logs").select("habit_id,date,status").eq("user_id", userId).gte("date", weekStart).lte("date", weekEnd).then((r) => r.data ?? []),
    db.from("tasks").select("created_at").eq("user_id", userId).gte("created_at", startTs).lt("created_at", endTs).then((r) => r.data ?? []),
    db.from("tasks").select("completed_at").eq("user_id", userId).gte("completed_at", startTs).lt("completed_at", endTs).then((r) => r.data ?? []),
    db.from("daily_wins").select("date,text,done").eq("user_id", userId).gte("date", weekStart).lte("date", weekEnd).then((r) => r.data ?? []),
    db.from("training_plans").select("id,weekdays").eq("user_id", userId).eq("active", true).maybeSingle().then((r) => r.data),
    db.from("workout_sessions").select("id,date").eq("user_id", userId).not("finished_at", "is", null).gte("date", prevStart).lte("date", weekEnd).then((r) => r.data ?? []),
    db.from("food_logs").select("date,kcal,protein_g").eq("user_id", userId).gte("date", weekStart).lte("date", weekEnd).then((r) => r.data ?? []),
    db.from("profiles").select("*").eq("user_id", userId).maybeSingle().then((r) => r.data),
    db.from("body_measurements").select("weight_kg").eq("user_id", userId).not("weight_kg", "is", null).order("date", { ascending: false }).limit(1).maybeSingle().then((r) => r.data),
    db.from("fin_transactions").select("kind,amount,category_id,date").eq("user_id", userId).gte("date", weekStart).lte("date", weekEnd).then((r) => r.data ?? []),
    db.from("fin_categories").select("id,name").eq("user_id", userId).then((r) => r.data ?? []),
    db.from("fin_pots").select("id,name,target_amount").eq("user_id", userId).is("archived_at", null).order("position").then((r) => r.data ?? []),
    db.from("fin_pot_balances").select("pot_id,balance").eq("user_id", userId).then((r) => r.data ?? []),
    db.from("journal_entries").select("sleep_hours,energy,mood").eq("user_id", userId).gte("date", weekStart).lte("date", weekEnd).then((r) => r.data ?? []),
  ]);

  // Hábitos
  const logMap = new Map(logs.map((l) => [`${l.habit_id}|${l.date}`, l.status]));
  const habitRows = habits.map((h) => {
    let required = 0;
    let done = 0;
    for (const d of days) {
      if (d < h.created_at.slice(0, 10)) continue;
      const st = logMap.get(`${h.id}|${d}`);
      if (isRequiredOn(h, d)) {
        required++;
        if (st) done++;
      }
    }
    return { name: h.name, done, required };
  });
  const habitDaily = days.map((d) => ({
    date: d,
    done: habits.filter((h) => isRequiredOn(h, d) && logMap.has(`${h.id}|${d}`)).length,
    required: habits.filter((h) => isRequiredOn(h, d) && d >= h.created_at.slice(0, 10)).length,
  }));

  // Tarefas por dia
  const dayOfTs = (ts: string) => new Date(new Date(ts).getTime() - 3 * 3600_000).toISOString().slice(0, 10);
  const byDay = Array.from({ length: 7 }, (_, i) => {
    const d = addDaysISO(weekStart, i);
    return {
      date: d,
      criadas: tasksCreated.filter((t) => dayOfTs(t.created_at) === d).length,
      concluidas: tasksDone.filter((t) => t.completed_at && dayOfTs(t.completed_at) === d).length,
    };
  });

  // Treino
  const thisWeek = sessions.filter((s) => s.date >= weekStart);
  const prevWeek = sessions.filter((s) => s.date < weekStart);
  const planned = plan ? days.filter((d) => plan.weekdays.includes(weekdayOf(d))).length : 0;
  const ids = sessions.map((s) => s.id);
  const sets = ids.length ? ((await db.from("workout_sets").select("session_id,exercise_slug,reps,seconds").in("session_id", ids)).data ?? []) : [];
  const thisIds = new Set(thisWeek.map((s) => s.id));
  const prevIds = new Set(prevWeek.map((s) => s.id));
  const best = new Map<string, { cur: number; prev: number | null }>();
  for (const s of sets) {
    const v = s.reps ?? s.seconds ?? 0;
    const b = best.get(s.exercise_slug) ?? { cur: 0, prev: null };
    if (thisIds.has(s.session_id)) b.cur = Math.max(b.cur, v);
    if (prevIds.has(s.session_id)) b.prev = Math.max(b.prev ?? 0, v);
    best.set(s.exercise_slug, b);
  }
  const exercises = [...best.entries()]
    .filter(([, b]) => b.cur > 0)
    .map(([slug, b]) => ({ name: EXERCISE_BY_SLUG[slug]?.name ?? slug, unit: EXERCISE_BY_SLUG[slug]?.unit ?? ("reps" as const), best: b.cur, prevBest: b.prev }));
  const changeRows = plan
    ? ((await db.from("plan_exercises").select("exercise_slug,last_change,last_change_at").eq("plan_id", plan.id).gte("last_change_at", weekStart).lte("last_change_at", weekEnd)).data ?? [])
    : [];
  // O mesmo exercício aparece nos dias A e B: uma mudança só.
  const changes = [...new Map(changeRows.filter((c) => c.last_change).map((c) => [c.exercise_slug, `${(EXERCISE_BY_SLUG[c.exercise_slug]?.name ?? c.exercise_slug).split(" (")[0]}: ${c.last_change!.charAt(0).toLowerCase()}${c.last_change!.slice(1)}`])).values()];

  // Nutrição (média só dos dias com registro)
  const perDay = new Map<string, { kcal: number; protein: number }>();
  for (const f of food) {
    const cur = perDay.get(f.date) ?? { kcal: 0, protein: 0 };
    cur.kcal += Number(f.kcal);
    cur.protein += Number(f.protein_g);
    perDay.set(f.date, cur);
  }
  const t =
    profile?.height_cm && profile.age_years && weight?.weight_kg
      ? targets({ sex: (profile.sex ?? "masculino") as Sex, weightKg: Number(weight.weight_kg), heightCm: Number(profile.height_cm), age: profile.age_years, activity: profile.activity_level as Activity, offset: profile.calorie_offset })
      : null;

  // Dinheiro
  const catName = new Map(categories.map((c) => [c.id, c.name]));
  const spentBy = new Map<string, number>();
  let spent = 0;
  let income = 0;
  for (const x of txs) {
    if (x.kind === "expense") {
      spent += Number(x.amount);
      const k = x.category_id ? (catName.get(x.category_id) ?? "Outros") : "Sem categoria";
      spentBy.set(k, (spentBy.get(k) ?? 0) + Number(x.amount));
    }
    if (x.kind === "income") income += Number(x.amount);
  }
  const bal = new Map(balances.map((b) => [b.pot_id, Number(b.balance)]));

  return {
    weekStart,
    weekEnd,
    partial: today < weekEnd,
    habits: habitRows,
    habitDaily,
    tasks: { created: tasksCreated.length, done: tasksDone.length, byDay },
    wins: { written: wins.filter((w) => w.text.trim()).length, done: wins.filter((w) => w.done).length, days: new Set(wins.filter((w) => w.text.trim()).map((w) => w.date)).size },
    training: { done: thisWeek.length, planned, changes, exercises },
    nutrition: {
      daysLogged: perDay.size,
      avgKcal: avg([...perDay.values()].map((v) => v.kcal)),
      avgProtein: avg([...perDay.values()].map((v) => v.protein)),
      kcalRange: t ? [t.kcal.min, t.kcal.max] : null,
      proteinRange: t ? [t.protein.min, t.protein.max] : null,
    },
    money: {
      spent: Math.round(spent * 100) / 100,
      income: Math.round(income * 100) / 100,
      byCategory: [...spentBy.entries()].map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 })).sort((a, b) => b.value - a.value),
      pots: pots.map((p) => ({ name: p.name, balance: bal.get(p.id) ?? 0, target: p.target_amount == null ? null : Number(p.target_amount) })),
    },
    journal: {
      entries: journal.length,
      avgSleep: avg(journal.filter((j) => j.sleep_hours != null).map((j) => Number(j.sleep_hours))),
      avgEnergy: avg(journal.filter((j) => j.energy != null).map((j) => j.energy!)),
      avgMood: avg(journal.filter((j) => j.mood != null).map((j) => j.mood!)),
    },
  };
}

/** Gera e guarda o relatório fechado de uma semana (usado pelo cron de domingo). */
export async function storeWeeklyReport(db: DB, userId: string, weekStart: string, today: string) {
  const { buildNarrative } = await import("./narrative");
  const data = await collectWeek(db, userId, weekStart, today);
  const n = buildNarrative(data);
  const narrative = [n.headline, ...n.worked, ...n.numbers, n.next].join("\n");
  const { error } = await db.from("weekly_reports").upsert({ user_id: userId, week_start: weekStart, data, narrative }, { onConflict: "user_id,week_start" });
  if (error) throw new Error(`weekly_reports: ${error.message}`);
  return data;
}
