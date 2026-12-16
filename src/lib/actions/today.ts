"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/data/types";

export async function saveWin(date: string, position: number, text: string, done?: boolean): Promise<ActionResult> {
  if (position < 1 || position > 3) return { ok: false, error: "Posição inválida." };
  const { supabase, userId } = await requireUser();
  const row: { user_id: string; date: string; position: number; text: string; done?: boolean } = {
    user_id: userId,
    date,
    position,
    text: text.slice(0, 200),
  };
  if (done !== undefined) row.done = done;
  const { error } = await supabase.from("daily_wins").upsert(row, { onConflict: "user_id,date,position" });
  if (error) return { ok: false, error: "Não deu para salvar a vitória." };
  revalidatePath("/hoje");
  return { ok: true };
}
