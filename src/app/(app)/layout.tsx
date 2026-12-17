import { BottomNav, Sidebar } from "@/components/shell/app-nav";
import { requireUser } from "@/lib/auth/session";
import { DbSetupNeeded } from "@/components/shell/db-setup-needed";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { supabase, userId } = await requireUser();
  // Primeiro acesso: cria perfil, hábitos, potes e categorias padrão (idempotente).
  const { data: profile, error } = await supabase.from("profiles").select("user_id").eq("user_id", userId).maybeSingle();
  // Tabela inexistente = as migrations não rodaram nesse projeto do Supabase.
  if (error && (error.code === "PGRST205" || error.code === "42P01" || /does not exist|schema cache/i.test(error.message))) return <DbSetupNeeded />;
  if (!profile) {
    const { error: e2 } = await supabase.rpc("bootstrap_user");
    if (e2 && (e2.code === "PGRST202" || /could not find the function/i.test(e2.message))) return <DbSetupNeeded />;
  }

  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <main className="safe-top pb-nav min-w-0 flex-1 overflow-x-clip lg:pb-10">
        <div className="mx-auto w-full max-w-4xl px-4 pt-4 sm:px-6 lg:pt-8">{children}</div>
      </main>
      <BottomNav />
    </div>
  );
}
