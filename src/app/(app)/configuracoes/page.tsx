import type { Metadata } from "next";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { PageHeader, SectionTitle } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { signOut } from "@/app/login/actions";
import { encryptionReady } from "@/lib/ai/crypto";
import type { ProviderKind } from "@/lib/ai/types";
import { AiSettingsForm } from "./ai-settings";
import { NotificationSettingsForm, PushToggle } from "./notifications";
import { ThemeToggle } from "./theme-toggle";

export const metadata: Metadata = { title: "Configurações" };

export default async function ConfiguracoesPage() {
  const { email, supabase, userId } = await requireUser();
  const [{ data: ns }, { data: profile }, { data: cred }] = await Promise.all([
    supabase.from("notification_settings").select("*").maybeSingle(),
    supabase.from("profiles").select("ai_provider,ai_model").eq("user_id", userId).maybeSingle(),
    // Só o provedor e a dica; a chave criptografada nunca sai do servidor.
    supabase.from("ai_credentials").select("provider,key_hint").maybeSingle(),
  ]);
  return (
    <>
      <PageHeader area="configuracoes" title="Configurações" subtitle={email} />

      <SectionTitle>Aparência</SectionTitle>
      <div className="flex min-h-14 items-center justify-between gap-4 rounded-lg border bg-card px-4">
        <span className="font-semibold">Tema</span>
        <ThemeToggle />
      </div>

      <SectionTitle>Notificações</SectionTitle>
      <div className="grid gap-4">
        <PushToggle />
        <NotificationSettingsForm
          s={ns ?? { habits_enabled: true, habits_time: "20:30", training_enabled: true, training_time: "17:00", bills_enabled: true, weekly_report_enabled: true }}
        />
      </div>

      <div id="ia" className="scroll-mt-4">
        <SectionTitle>Inteligência artificial</SectionTitle>
      </div>
      <AiSettingsForm
        provider={(profile?.ai_provider ?? "none") as ProviderKind}
        model={profile?.ai_model ?? null}
        saved={cred ? { provider: cred.provider as Exclude<ProviderKind, "none">, hint: cred.key_hint } : null}
        serverReady={encryptionReady()}
      />

      <SectionTitle>Sobre</SectionTitle>
      <div className="rounded-lg border bg-card px-4 py-3 text-sm text-muted-foreground">
        <Link href="/creditos" className="underline">Créditos e fontes de dados</Link>
      </div>

      <SectionTitle>Conta</SectionTitle>
      <form action={signOut}>
        <Button variant="outline" type="submit" className="w-full sm:w-auto">
          <LogOut /> Sair
        </Button>
      </form>
    </>
  );
}
