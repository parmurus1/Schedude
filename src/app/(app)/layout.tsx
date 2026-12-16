import { BottomNav, Sidebar } from "@/components/shell/app-nav";
import { requireUser } from "@/lib/auth/session";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { supabase, userId } = await requireUser();
  // Primeiro acesso: cria perfil, hábitos, potes e categorias padrão (idempotente).
  const { data: profile } = await supabase.from("profiles").select("user_id").eq("user_id", userId).maybeSingle();
  if (!profile) await supabase.rpc("bootstrap_user");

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
