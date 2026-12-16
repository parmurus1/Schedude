import type { Metadata } from "next";
import { JarvisChat, type ChatMessage } from "@/components/jarvis/chat";
import { ClearChatButton } from "@/components/jarvis/clear-chat";
import { PageHeader } from "@/components/shell/page-header";
import { PROVIDER_LABEL, type ProposedAction, type ProviderKind } from "@/lib/ai/types";
import { encryptionReady } from "@/lib/ai/crypto";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Jarvis" };

export default async function Page() {
  const { supabase, userId } = await requireUser();
  const [{ data: rows }, { data: profile }] = await Promise.all([
    supabase.from("jarvis_messages").select("id,role,content,proposed_action,action_status,created_at").order("created_at", { ascending: false }).limit(60),
    supabase.from("profiles").select("ai_provider").eq("user_id", userId).maybeSingle(),
  ]);
  const kind = (profile?.ai_provider ?? "none") as ProviderKind;
  const aiOn = kind !== "none" && encryptionReady();
  const messages: ChatMessage[] = (rows ?? []).reverse().map((m) => ({
    id: m.id,
    role: m.role as ChatMessage["role"],
    content: m.content,
    action: (m.proposed_action as ProposedAction | null) ?? null,
    status: (m.action_status as ChatMessage["status"]) ?? null,
  }));

  return (
    <>
      <PageHeader
        area="jarvis"
        title="Jarvis"
        subtitle={aiOn ? `Com IA: ${PROVIDER_LABEL[kind]}` : "Sem IA: respostas com seus dados"}
        actions={messages.length ? <ClearChatButton /> : null}
      />
      <JarvisChat messages={messages} aiOn={aiOn} />
    </>
  );
}
