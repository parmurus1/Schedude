import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_PUBLIC_KEY, SUPABASE_URL } from "@/lib/env";
import type { Database } from "./database.types";

/** Cliente com a sessão do usuário (respeita RLS). Crie um por requisição. */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient<Database>(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Chamado de um Server Component: o proxy já renova a sessão, pode ignorar.
        }
      },
    },
  });
}

/**
 * Cliente administrativo (ignora RLS). SÓ no servidor, só para tarefas agendadas
 * (cron de notificações). Nunca importe isto em componente de cliente.
 */
export function createAdminClient() {
  const secret = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!secret) throw new Error("SUPABASE_SECRET_KEY não configurada");
  return createSupabaseClient<Database>(SUPABASE_URL, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}
