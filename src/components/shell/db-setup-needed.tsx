/** Mostrado quando o login funciona mas as tabelas não existem (migrations não rodaram). */
export function DbSetupNeeded() {
  return (
    <main className="safe-top mx-auto max-w-xl px-5 py-12">
      <h1 className="text-2xl font-extrabold">Falta criar as tabelas no Supabase</h1>
      <p className="mt-3 text-muted-foreground">
        O login funcionou, mas o banco desse projeto ainda está vazio. Isso acontece quando as migrations não rodaram, ou rodaram em outro projeto do Supabase.
      </p>
      <ol className="mt-4 grid list-decimal gap-2 pl-5 text-sm leading-relaxed">
        <li>No Supabase, abra o mesmo projeto da URL configurada na Vercel → <strong>SQL Editor → New query</strong>.</li>
        <li>No GitHub, abra cada arquivo de <code className="rounded bg-muted px-1">supabase/migrations/</code> na ordem dos números (0001 até 0008), copie, cole e clique em <strong>Run</strong>.</li>
        <li>Se algum der erro, rode de novo o mesmo arquivo antes de seguir. Depois volte aqui e recarregue a página.</li>
      </ol>
      <p className="mt-4 text-sm text-muted-foreground">Passo 3 do README.</p>
    </main>
  );
}
