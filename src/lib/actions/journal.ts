"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/data/types";

const JournalInput = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  text: z.string().max(10000).default(""),
  mood: z.coerce.number().int().min(1).max(5).nullable(),
  energy: z.coerce.number().int().min(1).max(5).nullable(),
  sleep_hours: z.coerce.number().min(0).max(16).nullable(),
});

export async function saveJournal(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const num = (k: string) => {
    const v = fd.get(k);
    return v === null || v === "" ? null : String(v).replace(",", ".");
  };
  const parsed = JournalInput.safeParse({ date: fd.get("date"), text: fd.get("text") ?? "", mood: num("mood"), energy: num("energy"), sleep_hours: num("sleep_hours") });
  if (!parsed.success) return { ok: false, error: "Confira os campos do diário." };
  const { supabase, userId } = await requireUser();
  const { error } = await supabase.from("journal_entries").upsert({ ...parsed.data, user_id: userId }, { onConflict: "user_id,date" });
  if (error) return { ok: false, error: "Não deu para salvar o diário." };
  revalidatePath("/constancia");
  return { ok: true, message: "Diário salvo." };
}
