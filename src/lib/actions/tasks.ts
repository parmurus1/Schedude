"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { addDaysISO, spDateTimeToISO, todayISO } from "@/lib/dates";
import type { ActionResult } from "@/lib/data/types";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const time = z.string().regex(/^\d{2}:\d{2}$/);

const TaskInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1, "Dê um nome para a tarefa.").max(200),
  notes: z.string().trim().max(2000).optional().transform((v) => v || null),
  due_date: isoDate.optional().or(z.literal("")).transform((v) => v || null),
  due_time: time.optional().or(z.literal("")).transform((v) => v || null),
  priority: z.coerce.number().int().min(1).max(3).default(2),
  repeat: z.enum(["none", "daily", "weekdays", "weekly", "monthly"]).default("none"),
  weekdays: z.array(z.coerce.number().int().min(0).max(6)).default([]),
});

function refresh() {
  revalidatePath("/", "layout");
}

function parse(fd: FormData) {
  return TaskInput.safeParse({
    id: fd.get("id") || undefined,
    title: fd.get("title") ?? "",
    notes: fd.get("notes") ?? undefined,
    due_date: fd.get("due_date") ?? undefined,
    due_time: fd.get("due_time") ?? undefined,
    priority: fd.get("priority") ?? 2,
    repeat: fd.get("repeat") ?? "none",
    weekdays: fd.getAll("weekdays").map(String),
  });
}

export async function saveTask(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const parsed = parse(fd);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os campos." };
  const v = parsed.data;
  const { supabase } = await requireUser();
  const today = todayISO();

  if (v.repeat !== "none" && !v.id) {
    if (v.repeat === "weekly" && v.weekdays.length === 0) return { ok: false, error: "Escolha pelo menos um dia da semana." };
    const start = v.due_date ?? today;
    const { error } = await supabase.from("task_recurrences").insert({
      title: v.title,
      notes: v.notes,
      priority: v.priority,
      due_time: v.due_time,
      kind: v.repeat,
      weekdays: v.repeat === "weekly" ? v.weekdays : [],
      month_day: v.repeat === "monthly" ? Number(start.slice(8, 10)) : null,
      start_date: start,
    });
    if (error) return { ok: false, error: "Não deu para salvar a recorrência. Tente de novo." };
    await supabase.rpc("generate_task_instances", { p_today: today, p_until: addDaysISO(today, 45) });
    refresh();
    return { ok: true, message: "Tarefa recorrente criada." };
  }

  const row = { title: v.title, notes: v.notes, due_date: v.due_date, due_time: v.due_date ? v.due_time : null, priority: v.priority };
  const { error } = v.id
    ? await supabase.from("tasks").update(row).eq("id", v.id)
    : await supabase.from("tasks").insert(row);
  if (error) return { ok: false, error: "Não deu para salvar. Tente de novo." };
  refresh();
  return { ok: true, message: v.id ? "Tarefa atualizada." : "Tarefa criada." };
}

export async function toggleTask(id: string, done: boolean): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("tasks")
    .update({ status: done ? "done" : "open", completed_at: done ? new Date().toISOString() : null })
    .eq("id", id);
  if (error) return { ok: false, error: "Não deu para marcar agora." };
  refresh();
  return { ok: true };
}

export async function pullToToday(ids: string[]): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("tasks").update({ due_date: todayISO() }).in("id", ids);
  if (error) return { ok: false, error: "Não deu para mover agora." };
  refresh();
  return { ok: true, message: ids.length > 1 ? `${ids.length} tarefas vieram para hoje.` : "Veio para hoje." };
}

export async function deleteTask(id: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) return { ok: false, error: "Não deu para apagar." };
  refresh();
  return { ok: true, message: "Tarefa apagada." };
}

/** Encerra a recorrência: apaga instâncias futuras abertas e desativa o modelo. */
export async function stopRecurrence(recurrenceId: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const today = todayISO();
  await supabase.from("tasks").delete().eq("recurrence_id", recurrenceId).eq("status", "open").gte("due_date", today);
  const { error } = await supabase.from("task_recurrences").update({ active: false, end_date: addDaysISO(today, -1) }).eq("id", recurrenceId);
  if (error) return { ok: false, error: "Não deu para encerrar." };
  refresh();
  return { ok: true, message: "Recorrência encerrada." };
}

/** Time-blocking leve: coloca (ou tira) a tarefa num horário do calendário. */
export async function setTaskBlock(id: string, date: string | null, start: string | null, minutes = 60): Promise<ActionResult> {
  const { supabase } = await requireUser();
  let patch: { block_start: string | null; block_end: string | null; due_date?: string };
  if (date && start) {
    const s = spDateTimeToISO(date, start);
    const e = new Date(new Date(s).getTime() + minutes * 60_000).toISOString();
    patch = { block_start: s, block_end: e, due_date: date };
  } else {
    patch = { block_start: null, block_end: null };
  }
  const { error } = await supabase.from("tasks").update(patch).eq("id", id);
  if (error) return { ok: false, error: "Não deu para agendar o bloco." };
  refresh();
  return { ok: true, message: date ? `Bloco às ${start}.` : "Bloco removido." };
}
