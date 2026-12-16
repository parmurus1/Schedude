"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { addDaysISO, spDateTimeToISO } from "@/lib/dates";
import type { ActionResult } from "@/lib/data/types";

const EventInput = z
  .object({
    id: z.string().uuid().optional(),
    title: z.string().trim().min(1, "Dê um nome para o evento.").max(200),
    notes: z.string().trim().max(2000).optional().transform((v) => v || null),
    location: z.string().trim().max(200).optional().transform((v) => v || null),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha a data."),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
    all_day: z.boolean(),
    start_time: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")),
    end_time: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")),
  })
  .refine((v) => v.all_day || v.start_time, { message: "Escolha o horário ou marque 'dia inteiro'." });

export async function saveEvent(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const parsed = EventInput.safeParse({
    id: fd.get("id") || undefined,
    title: fd.get("title") ?? "",
    notes: fd.get("notes") ?? undefined,
    location: fd.get("location") ?? undefined,
    date: fd.get("date") ?? "",
    end_date: fd.get("end_date") ?? "",
    all_day: fd.get("all_day") === "on",
    start_time: fd.get("start_time") ?? "",
    end_time: fd.get("end_time") ?? "",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os campos." };
  const v = parsed.data;
  let start_at: string;
  let end_at: string;
  if (v.all_day) {
    const last = v.end_date && v.end_date >= v.date ? v.end_date : v.date;
    start_at = spDateTimeToISO(v.date, "00:00");
    end_at = spDateTimeToISO(addDaysISO(last, 1), "00:00");
  } else {
    start_at = spDateTimeToISO(v.date, v.start_time!);
    const endT = v.end_time && v.end_time > v.start_time! ? v.end_time : null;
    end_at = endT ? spDateTimeToISO(v.date, endT) : new Date(new Date(start_at).getTime() + 60 * 60_000).toISOString();
  }
  const row = { title: v.title, notes: v.notes, location: v.location, all_day: v.all_day, start_at, end_at };
  const { supabase } = await requireUser();
  const { error } = v.id ? await supabase.from("events").update(row).eq("id", v.id) : await supabase.from("events").insert(row);
  if (error) return { ok: false, error: "Não deu para salvar o evento." };
  revalidatePath("/", "layout");
  return { ok: true, message: v.id ? "Evento atualizado." : "Evento criado." };
}

export async function deleteEvent(id: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("events").delete().eq("id", id);
  if (error) return { ok: false, error: "Não deu para apagar." };
  revalidatePath("/", "layout");
  return { ok: true, message: "Evento apagado." };
}
