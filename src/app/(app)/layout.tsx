import { BottomNav, Sidebar } from "@/components/shell/app-nav";
import { requireUser } from "@/lib/auth/session";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  await requireUser();
  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <main className="safe-top pb-nav min-w-0 flex-1 lg:pb-10">
        <div className="mx-auto w-full max-w-3xl px-4 pt-4 sm:px-6 lg:pt-8">{children}</div>
      </main>
      <BottomNav />
    </div>
  );
}
