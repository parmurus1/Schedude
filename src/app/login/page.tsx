import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" && sp.next.startsWith("/") ? sp.next : "/hoje";
  return (
    <main className="safe-top grid min-h-dvh place-items-center px-5">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-3">
          <span aria-hidden className="grid size-12 place-items-center rounded-full bg-signal text-xl font-black text-signal-foreground">J</span>
          <div>
            <h1 className="text-2xl font-extrabold leading-tight">Jarvis</h1>
            <p className="text-sm text-muted-foreground">Sua vida, uma linha por vez.</p>
          </div>
        </div>
        <LoginForm next={next} />
      </div>
    </main>
  );
}
