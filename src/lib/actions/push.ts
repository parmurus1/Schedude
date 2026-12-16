"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/data/types";
import { pushConfigured, sendToUser } from "@/lib/push/server";

const Sub = z.object({
  endpoint: z.string().url().max(1000),
  keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(8).max(100) }),
});

export async function savePushSubscription(sub: unknown, userAgent: string): Promise<ActionResult> {
  const p = Sub.safeParse(sub);
  if (!p.success) return { ok: false, error: "Inscrição de notificação inválida." };
  const { supabase, userId } = await requireUser();
  const { error } = await supabase
    .from("push_subscriptions")
    .upsert({ user_id: userId, endpoint: p.data.endpoint, p256dh: p.data.keys.p256dh, auth: p.data.keys.auth, user_agent: userAgent.slice(0, 200) }, { onConflict: "endpoint" });
  if (error) return { ok: false, error: "Não deu para ativar as notificações." };
  revalidatePath("/configuracoes");
  return { ok: true, message: "Notificações ativadas neste aparelho." };
}

export async function deletePushSubscription(endpoint: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  revalidatePath("/configuracoes");
  return { ok: true, message: "Notificações desativadas neste aparelho." };
}

export async function sendTestPush(): Promise<ActionResult> {
  if (!pushConfigured()) return { ok: false, error: "Faltam as chaves VAPID no servidor (veja o README, passo das notificações)." };
  const { supabase, userId } = await requireUser();
  const n = await sendToUser(supabase, userId, { title: "Jarvis", body: "Teste de notificação: tudo certo por aqui.", url: "/hoje", tag: "teste" });
  return n ? { ok: true, message: "Notificação de teste enviada." } : { ok: false, error: "Nenhum aparelho inscrito. Ative as notificações primeiro." };
}

const Settings = z.object({
  habits_enabled: z.boolean(),
  habits_time: z.string().regex(/^\d{2}:\d{2}$/),
  training_enabled: z.boolean(),
  training_time: z.string().regex(/^\d{2}:\d{2}$/),
  bills_enabled: z.boolean(),
  weekly_report_enabled: z.boolean(),
});

export async function saveNotificationSettings(_p: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const p = Settings.safeParse({
    habits_enabled: fd.get("habits_enabled") === "on",
    habits_time: fd.get("habits_time"),
    training_enabled: fd.get("training_enabled") === "on",
    training_time: fd.get("training_time"),
    bills_enabled: fd.get("bills_enabled") === "on",
    weekly_report_enabled: fd.get("weekly_report_enabled") === "on",
  });
  if (!p.success) return { ok: false, error: "Confira os horários." };
  const { supabase, userId } = await requireUser();
  const { error } = await supabase.from("notification_settings").upsert({ user_id: userId, ...p.data }, { onConflict: "user_id" });
  if (error) return { ok: false, error: "Não deu para salvar." };
  revalidatePath("/configuracoes");
  return { ok: true, message: "Preferências de notificação salvas." };
}
