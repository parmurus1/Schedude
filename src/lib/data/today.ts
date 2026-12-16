import "server-only";
import { requireUser } from "@/lib/auth/session";
import { addDaysISO, weekdayOf } from "@/lib/dates";
import { daysUntil, nextIncome } from "@/lib/finance/income";
import { isRequiredOn } from "@/lib/habits/schedule";
import { ensureTaskInstances, getOverdueTasks, getTasksForDay } from "./tasks";

export type TodayContext = Awaited<ReturnType<typeof getTodayContext>>;

export async function getTodayContext(today: string) {
  await ensureTaskInstances(today);
  const { supabase } = await requireUser();
  const dayStart = `${today}T00:00:00-03:00`;
  const dayEnd = `${addDaysISO(today, 1)}T00:00:00-03:00`;

  const [tasks, overdue, wins, habits, habitLogs, events, profile, plan, sessionsToday, incomes, bills] = await Promise.all([
    getTasksForDay(today),
    getOverdueTasks(today),
    supabase.from("daily_wins").select("*").eq("date", today).order("position").then((r) => r.data ?? []),
    supabase.from("habits").select("*").is("archived_at", null).order("position").then((r) => r.data ?? []),
    supabase.from("habit_logs").select("*").eq("date", today).then((r) => r.data ?? []),
    supabase.from("events").select("*").lt("start_at", dayEnd).gt("end_at", dayStart).order("start_at").then((r) => r.data ?? []),
    supabase.from("profiles").select("*").maybeSingle().then((r) => r.data),
    supabase.from("training_plans").select("*").eq("active", true).maybeSingle().then((r) => r.data),
    supabase.from("workout_sessions").select("id,day_label,finished_at").eq("date", today).then((r) => r.data ?? []),
    supabase.from("fin_income_sources").select("*").eq("active", true).then((r) => r.data ?? []),
    supabase.from("fin_bills").select("*").is("paid_at", null).lte("due_date", addDaysISO(today, 7)).order("due_date").then((r) => r.data ?? []),
  ]);

  let freeBalance: number | null = null;
  if (profile?.free_pot_id) {
    const { data } = await supabase.from("fin_pot_balances").select("balance").eq("pot_id", profile.free_pot_id).maybeSingle();
    freeBalance = data ? Number(data.balance) : 0;
  }
  const next = nextIncome(incomes.map((i) => ({ ...i, amount: Number(i.amount) })), today);
  const daysToIncome = next ? daysUntil(today, next.date) : null;
  const perDay = freeBalance != null && daysToIncome ? Math.max(0, freeBalance) / daysToIncome : null;

  const wd = weekdayOf(today);
  const trainingWeekdays = plan?.weekdays ?? profile?.training_weekdays ?? [];
  const isTrainingDay = trainingWeekdays.includes(wd);
  const logged = new Map(habitLogs.map((l) => [l.habit_id, l.status]));
  const habitsToday = habits
    .filter((h) => isRequiredOn(h, today) || logged.has(h.id))
    .map((h) => ({ ...h, status: logged.get(h.id) ?? null }));

  return {
    today,
    tasks,
    overdue,
    wins,
    habitsToday,
    events,
    profile,
    plan,
    training: { isTrainingDay, nextLabel: plan?.next_day_label ?? null, doneToday: sessionsToday.some((s) => s.finished_at && s.day_label), hasPlan: Boolean(plan) },
    money: { freeBalance, next, daysToIncome, perDay },
    bills,
  };
}
