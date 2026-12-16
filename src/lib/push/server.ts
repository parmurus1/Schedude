import "server-only";
import { sendNotification, setVapidDetails } from "web-push";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Tipos de notificação que existem no app. NÃO existe (e não deve existir)
 * notificação sobre peso ou calorias — regra de saúde do projeto.
 */
export type PushKind = "habits" | "training" | "bill" | "report" | "test";
export type PushPayload = { title: string; body: string; url: string; tag?: string };

const FORBIDDEN = /\b(peso|kg|quilo|caloria|calorias|kcal|emagrec|dieta)\b/i;

let configured = false;
export function pushConfigured(): boolean {
  if (configured) return true;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  setVapidDetails(process.env.VAPID_SUBJECT || "mailto:jarvis@example.com", pub, priv);
  configured = true;
  return true;
}

/** Envia para todos os aparelhos do usuário; remove inscrições expiradas. Retorna quantos receberam. */
export async function sendToUser(db: SupabaseClient<Database>, userId: string, payload: PushPayload): Promise<number> {
  if (!pushConfigured()) return 0;
  if (FORBIDDEN.test(`${payload.title} ${payload.body}`)) throw new Error("Notificação bloqueada: conteúdo sobre peso/calorias não é permitido.");
  const { data: subs } = await db.from("push_subscriptions").select("*").eq("user_id", userId);
  let ok = 0;
  for (const s of subs ?? []) {
    try {
      await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 60 * 60 * 6, urgency: "normal" });
      ok++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await db.from("push_subscriptions").delete().eq("id", s.id);
    }
  }
  return ok;
}
