"use server";

import { revalidatePath } from "next/cache";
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
