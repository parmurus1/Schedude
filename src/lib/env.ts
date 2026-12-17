/**
 * Variáveis públicas do Supabase. Aceita tanto a chave nova ("publishable", sb_publishable_...)
 * quanto a antiga ("anon"), para funcionar com projetos novos e antigos.
 */
// Tolera erros comuns de colagem: espaços, aspas, barra no fim e o sufixo /rest/v1
// que o painel do Supabase mostra em algumas telas.
const clean = (v: string | undefined) => (v ?? "").trim().replace(/^["']|["']$/g, "").trim();
export const SUPABASE_URL = clean(process.env.NEXT_PUBLIC_SUPABASE_URL).replace(/\/(rest|auth)\/v1\/?$/, "").replace(/\/+$/, "");
export const SUPABASE_PUBLIC_KEY = clean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) || clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLIC_KEY);
