"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { error?: string };

export async function signIn(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const nextRaw = String(formData.get("next") ?? "/hoje");
  const next = nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/hoje";
  if (!email || !password) return { error: "Preencha e-mail e senha." };

  let error: { code?: string; status?: number; message: string; name?: string } | null = null;
  try {
    const supabase = await createClient();
    ({ error } = await supabase.auth.signInWithPassword({ email, password }));
  } catch (e) {
    error = { message: e instanceof Error ? e.message : String(e), name: "FetchError" };
  }
  if (error) return { error: explainAuthError(error) };
  redirect(next);
}

/** Diz o motivo real: senha errada é diferente de chave errada ou Supabase inacessível. */
function explainAuthError(e: { code?: string; status?: number; message: string; name?: string }): string {
  const msg = e.message ?? "";
  if (e.code === "invalid_credentials" || /invalid login credentials/i.test(msg))
    return "E-mail ou senha não conferem. Confira e tente de novo. (O usuário precisa existir em Supabase → Authentication → Users.)";
  if (e.code === "email_not_confirmed" || /not confirmed/i.test(msg))
    return "Esse usuário ainda não foi confirmado. Em Supabase → Authentication → Users, apague e crie de novo marcando “Auto Confirm User”.";
  if (/api key|apikey|jwt|unauthorized|no api key/i.test(msg) || e.status === 401 || e.status === 403)
    return "O Supabase recusou a chave do app. Confira NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY na Vercel (a Publishable key ou a anon, do mesmo projeto da URL) e faça Redeploy.";
  if (e.name === "FetchError" || e.name === "AuthRetryableFetchError" || /fetch failed|ENOTFOUND|network|getaddrinfo/i.test(msg) || e.status === 0)
    return "Não deu para conectar ao Supabase. Confira NEXT_PUBLIC_SUPABASE_URL na Vercel: deve ser só https://xxxx.supabase.co, sem barra ou caminho no fim. Depois faça Redeploy.";
  if (e.status === 429) return "Muitas tentativas seguidas. Espere um minuto e tente de novo.";
  return `O Supabase respondeu com um erro: ${msg || "sem detalhes"}.`;
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
