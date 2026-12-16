import type { Metadata } from "next";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "Configurar" };

export default function ConfigurarPage() {
  return (
    <main className="safe-top mx-auto max-w-xl px-5 py-12">
      <h1 className="text-2xl font-extrabold">Falta conectar o Supabase</h1>
      {isSupabaseConfigured ? (
        <p className="mt-3 text-muted-foreground">Tudo certo: as variáveis estão configuradas. <a className="underline" href="/login">Ir para o login</a>.</p>
      ) : (
        <>
          <p className="mt-3 text-muted-foreground">
            O app não encontrou as variáveis de ambiente do Supabase. Crie o arquivo <code className="rounded bg-muted px-1">.env.local</code> na
            raiz do projeto (copie de <code className="rounded bg-muted px-1">.env.example</code>) com:
          </p>
          <pre className="mt-4 overflow-x-auto rounded-lg border bg-card p-4 text-sm">{`NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...`}</pre>
          <p className="mt-4 text-sm text-muted-foreground">Depois reinicie o <code>npm run dev</code>. Na Vercel, cadastre as mesmas variáveis em Settings → Environment Variables e faça um novo deploy. O passo a passo completo está no README.</p>
        </>
      )}
    </main>
  );
}
