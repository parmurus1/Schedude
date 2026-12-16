import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { decryptSecret, encryptionReady } from "./crypto";
import { makeProvider, noneProvider } from "./provider";
import type { AIProvider, ProviderKind } from "./types";

/** Provedor de IA do usuário (descriptografa a chave só aqui, no servidor). */
export async function userProvider(db: SupabaseClient<Database>, today: string): Promise<AIProvider> {
  const { data: profile } = await db.from("profiles").select("ai_provider,ai_model").maybeSingle();
  const kind = (profile?.ai_provider ?? "none") as ProviderKind;
  if (kind === "none" || !encryptionReady()) return noneProvider;
  const { data: cred } = await db.from("ai_credentials").select("provider,key_ciphertext").maybeSingle();
  if (!cred || cred.provider !== kind) return noneProvider;
  try {
    return makeProvider(kind, decryptSecret(cred.key_ciphertext), profile?.ai_model ?? null, today);
  } catch {
    return noneProvider;
  }
}
