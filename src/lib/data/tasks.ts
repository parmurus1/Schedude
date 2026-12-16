import "server-only";
import { requireUser } from "@/lib/auth/session";
import { addDaysISO } from "@/lib/dates";
import type { Task } from "./types";

/** Quantos dias à frente as recorrências são materializadas. */
const HORIZON_DAYS = 45;

/** Garante que as instâncias de tarefas recorrentes existam até hoje + horizonte. */
export async function ensureTaskInstances(today: string) {
  const { supabase } = await requireUser();
  await supabase.rpc("generate_task_instances", { p_today: today, p_until: addDaysISO(today, HORIZON_DAYS) });
}

export const PRIORITY_ORDER = (a: Task, b: Task) =>
  a.priority - b.priority || (a.due_time ?? "99").localeCompare(b.due_time ?? "99") || a.created_at.localeCompare(b.created_at);

/** Ordena para exibir: abertas primeiro, com hora antes das sem hora, depois prioridade. */
export function sortForDay(tasks: Task[]) {
  return [...tasks].sort((a, b) => {
    if (a.status !== b.status) return a.status === "open" ? -1 : 1;
    if (a.due_time && b.due_time) return a.due_time.localeCompare(b.due_time);
    if (a.due_time) return -1;
    if (b.due_time) return 1;
    return a.priority - b.priority || a.created_at.localeCompare(b.created_at);
  });
}

export async function getTasksForDay(day: string) {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("tasks").select("*").eq("due_date", day);
  return sortForDay(data ?? []);
}

/**
 * Atrasadas: abertas com data no passado. Instâncias de recorrência perdidas não contam
 * (não viram pilha de culpa: a próxima ocorrência já está agendada).
 */
export async function getOverdueTasks(today: string) {
  const { supabase } = await requireUser();
  const { data } = await supabase
    .from("tasks")
    .select("*")
    .eq("status", "open")
    .lt("due_date", today)
    .is("recurrence_id", null)
    .order("due_date", { ascending: true })
    .limit(50);
  return data ?? [];
}
