"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Erro inesperado: explica as causas mais comuns em vez de uma tela em branco. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = typeof error === "object" && error && "digest" in error ? String((error as { digest?: string }).digest ?? "") : "";
  return (
    <main className="safe-top mx-auto max-w-xl px-5 py-12">
      <h1 className="text-2xl font-extrabold">Algo deu errado nesta tela</h1>
      <p className="mt-3 text-muted-foreground">Na maioria das vezes, é uma destas coisas na configuração:</p>
      <ul className="mt-3 grid list-disc gap-2 pl-5 text-sm leading-relaxed">
        <li>Alguma migration não rodou no Supabase (passo 3 do README). Rode de novo a que faltou.</li>
        <li>Uma variável mudou na Vercel e não houve Redeploy.</li>
        <li>A URL e as chaves do Supabase na Vercel são de projetos diferentes.</li>
      </ul>
      <div className="mt-6 flex gap-2">
        <Button onClick={() => retry()}>Tentar de novo</Button>
        <Button variant="ghost" asChild>
          <a href="/hoje">Ir para Hoje</a>
        </Button>
      </div>
      {digest ? <p className="mt-6 text-xs text-muted-foreground">Código do erro (aparece nos logs da Vercel): {digest}</p> : null}
    </main>
  );
}
