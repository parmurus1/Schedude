"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/data/types";

/** Marca/desmarca um hábito num dia. status: done | joker | null (limpa). */
export async function setHabitLog(habitId: string, date: string, status: "done" | "joker" | null): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  if (status === null) {
    const { error } = await supabase.from("habit_logs").delete().eq("habit_id", habitId).eq("date", date);
    if (error) return { ok: false, error: "Não deu para desmarcar." };
  } else {
    const { error } = await supabase
      .from("habit_logs")
      .upsert({ user_id: userId, habit_id: habitId, date, status }, { onConflict: "habit_id,date" });
    if (error) return { ok: false, error: "Não deu para marcar." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}


/** Hábitos só em forma positiva: nada de "não fazer X" num sistema de streak. */
const NEGATIVE = /^\s*(n[ãa]o\b|nunca\b|parar\b|evitar\b|sem\b|zero\b|largar\b|deixar de\b)/i;

const HabitInput = z.object({
  id: z.string().uuid().optional(),
  name: z
    .string()
    .trim()
    .min(1, "Dê um nome para o hábito.")
    .max(80)
    .refine((v) => !NEGATIVE.test(v), {
      message: "Escreva em forma positiva — o que você FAZ. Ex.: em vez de \"não comer besteira\", use \"comi fruta ou verdura hoje\".",
    }),
  icon: z.string().max(30).default("check"),
  required_weekdays: z.array(z.coerce.number().int().min(0).max(6)).min(1, "Escolha pelo menos um dia."),
  weekend_rest: z.boolean(),
  jokers_per_month: z.coerce.number().int().min(0).max(10),
  reminder_time: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")).transform((v) => v || null),
});

export async function saveHabit(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const parsed = HabitInput.safeParse({
    id: fd.get("id") || undefined,
    name: fd.get("name") ?? "",
    icon: fd.get("icon") || "check",
    required_weekdays: fd.getAll("required_weekdays").map(String),
    weekend_rest: fd.get("weekend_rest") === "on",
    jokers_per_month: fd.get("jokers_per_month") ?? 2,
    reminder_time: fd.get("reminder_time") ?? "",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os campos." };
  const { id, ...row } = parsed.data;
  const { supabase } = await requireUser();
  if (id) {
    const { error } = await supabase.from("habits").update(row).eq("id", id);
    if (error) return { ok: false, error: "Não deu para salvar." };
  } else {
    const { count } = await supabase.from("habits").select("id", { count: "exact", head: true });
    const { error } = await supabase.from("habits").insert({ ...row, position: (count ?? 0) + 1 });
    if (error) return { ok: false, error: "Não deu para criar." };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: id ? "Hábito atualizado." : "Hábito criado." };
}

export async function archiveHabit(id: string, archived: boolean): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("habits").update({ archived_at: archived ? new Date().toISOString() : null }).eq("id", id);
  if (error) return { ok: false, error: "Não deu para arquivar." };
  revalidatePath("/", "layout");
  return { ok: true, message: archived ? "Hábito arquivado. O histórico fica guardado." : "Hábito de volta." };
}
