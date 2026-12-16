"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { encryptSecret, encryptionReady } from "@/lib/ai/crypto";
import { userProvider } from "@/lib/ai/server";
import { toAction } from "@/lib/ai/tools";
import { DEFAULT_MODELS, type ChatTurn, type MealEstimate, type ProposedAction } from "@/lib/ai/types";
import type { ActionResult } from "@/lib/data/types";
import { getTodayContext } from "@/lib/data/today";
import { todayISO } from "@/lib/dates";
import { brl } from "@/lib/format";
import { aiContext, answer } from "@/lib/jarvis/answers";
import { QUICK_QUESTIONS, matchIntent, parseCommand, type Intent } from "@/lib/jarvis/intents";
import { collectWeek } from "@/lib/report/collect";
import { buildNarrative } from "@/lib/report/narrative";

const HELP_NO_AI = [
  "Sem IA, eu respondo às perguntas rápidas (os botões abaixo) e entendo comandos simples:",
  "• “gastei 12,50 no lanche”",
  "• “lembrar de estudar inglês amanhã”",
  "• “joguei bola 60 min”",
  "Tudo vira um cartão para você confirmar. Para conversar livremente, dá para plugar uma IA em Configurações (opcional).",
].join("\n");

function refresh() {
  revalidatePath("/jarvis");
}

/** Pergunta ao Jarvis. Perguntas rápidas e comandos simples funcionam sem IA. */
export async function askJarvis(input: { text?: string; intent?: Intent }): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const today = todayISO();
  const chip = input.intent ? QUICK_QUESTIONS.find((q) => q.intent === input.intent) : undefined;
  const text = (chip?.label ?? input.text ?? "").trim().slice(0, 1000);
  if (!text) return { ok: false, error: "Escreva alguma coisa." };

  const { error: e1 } = await supabase.from("jarvis_messages").insert({ role: "user", content: text });
  if (e1) return { ok: false, error: "Não deu para enviar. Tente de novo." };

  let reply = "";
  let action: ProposedAction | null = null;
  try {
    const intent = chip?.intent ?? null;
    const command = intent ? null : parseCommand(text, today);
    if (intent) {
      // Botões rápidos: sempre calculados com seus dados (rápido, exato e sem custo de IA).
      reply = await answer(intent, today);
    } else if (command) {
      action = command;
      reply = "Entendi assim. Confirma?";
    } else {
      const provider = await userProvider(supabase, today);
      if (provider.kind === "none") {
        const m = matchIntent(text);
        reply = m ? await answer(m, today) : HELP_NO_AI;
      } else {
        const { data: past } = await supabase.from("jarvis_messages").select("role,content").order("created_at", { ascending: false }).limit(16);
        const history: ChatTurn[] = (past ?? []).reverse().map((m) => ({ role: m.role as ChatTurn["role"], content: m.content }));
        const ctx = await getTodayContext(today);
        try {
          const r = await provider.chat(history, await aiContext(today, ctx));
          action = r.action;
          reply = r.text || (r.action ? "Posso fazer isso. Confirma?" : "Não entendi bem. Pode reformular?");
        } catch (err) {
          const m = matchIntent(text);
          const why = err instanceof Error ? err.message : "A IA não respondeu.";
          reply = m ? `${why} Enquanto isso, a resposta calculada:\n${await answer(m, today, ctx)}` : `${why}\n\n${HELP_NO_AI}`;
        }
      }
    }
  } catch {
    reply = "Tive um problema para montar essa resposta. Tente de novo em instantes.";
    action = null;
  }

  const { error: e2 } = await supabase.from("jarvis_messages").insert({
    role: "assistant",
    content: reply,
    proposed_action: action,
    action_status: action ? "pending" : null,
  });
  if (e2) return { ok: false, error: "Não deu para guardar a resposta." };
  refresh();
  return { ok: true };
}

/** Executa a ação proposta, só depois do toque em "Confirmar". */
export async function confirmAction(messageId: string): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const today = todayISO();
  const { data: msg } = await supabase.from("jarvis_messages").select("id,proposed_action,action_status").eq("id", messageId).maybeSingle();
  if (!msg?.proposed_action || msg.action_status !== "pending") return { ok: false, error: "Essa ação já foi resolvida." };
  const raw = msg.proposed_action as { type?: string; args?: unknown };
  // Revalida tudo de novo: o que está no banco não é confiável só por estar lá.
  const action = toAction(String(raw.type ?? ""), raw.args, today);
  if (!action) return { ok: false, error: "Ação inválida. Faça pelo app normalmente." };

  let done = "";
  if (action.type === "create_task") {
    const { error } = await supabase.from("tasks").insert({ title: action.args.title, due_date: action.args.due_date, priority: action.args.priority });
    if (error) return { ok: false, error: "Não deu para criar a tarefa." };
    revalidatePath("/", "layout");
    done = "Tarefa criada.";
  } else if (action.type === "log_expense") {
    const { data: profile } = await supabase.from("profiles").select("free_pot_id").eq("user_id", userId).maybeSingle();
    if (!profile?.free_pot_id) return { ok: false, error: "Configure o pote de gastos livres em Financeiro primeiro." };
    let category_id: string | null = null;
    if (action.args.category) {
      const { data: cats } = await supabase.from("fin_categories").select("id,name").is("archived_at", null);
      const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
      category_id = cats?.find((c) => norm(c.name) === norm(action.args.category!))?.id ?? null;
    }
    const { error } = await supabase.from("fin_transactions").insert({
      kind: "expense",
      amount: action.args.amount,
      description: action.args.description,
      date: today,
      pot_id: profile.free_pot_id,
      category_id,
    });
    if (error) return { ok: false, error: "Não deu para registrar o gasto." };
    revalidatePath("/", "layout");
    done = `Gasto de ${brl(action.args.amount)} registrado.`;
  } else {
    if (action.args.date > today) return { ok: false, error: "Não dá para registrar atividade no futuro." };
    const { error } = await supabase.from("workout_sessions").insert({
      date: action.args.date,
      day_label: null, // atividade extra: conta como sessão, não avança o plano
      duration_min: action.args.duration_min,
      notes: action.args.notes,
      finished_at: new Date().toISOString(),
    });
    if (error) return { ok: false, error: "Não deu para registrar a atividade." };
    revalidatePath("/", "layout");
    done = "Atividade registrada.";
  }

  await supabase.from("jarvis_messages").update({ action_status: "confirmed" }).eq("id", messageId);
  refresh();
  return { ok: true, message: done };
}

export async function dismissAction(messageId: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  await supabase.from("jarvis_messages").update({ action_status: "dismissed" }).eq("id", messageId).eq("action_status", "pending");
  refresh();
  return { ok: true };
}

export async function clearChat(): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const { error } = await supabase.from("jarvis_messages").delete().eq("user_id", userId);
  if (error) return { ok: false, error: "Não deu para limpar a conversa." };
  refresh();
  return { ok: true, message: "Conversa apagada." };
}

// ---------------- Configuração da IA (opcional) ----------------
const AiInput = z.object({
  provider: z.enum(["none", "gemini", "anthropic", "openai"]),
  model: z.string().trim().max(80).regex(/^[\w.\-:/]*$/, "Nome de modelo inválido.").optional().transform((v) => v || null),
  key: z.string().trim().max(400).optional().transform((v) => v || null),
});

export async function saveAiSettings(_p: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const parsed = AiInput.safeParse({ provider: fd.get("provider") ?? "none", model: fd.get("model") ?? undefined, key: fd.get("key") ?? undefined });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os campos." };
  const v = parsed.data;
  const { supabase, userId } = await requireUser();

  if (v.provider === "none") {
    const { error } = await supabase.from("profiles").update({ ai_provider: "none" }).eq("user_id", userId);
    if (error) return { ok: false, error: "Não deu para salvar." };
    revalidatePath("/", "layout");
    return { ok: true, message: "IA desligada. O app segue funcionando com as respostas calculadas." };
  }

  if (!encryptionReady()) return { ok: false, error: "Falta APP_ENCRYPTION_KEY no servidor (veja o README). Sem ela a chave não pode ser guardada com segurança." };

  const { data: cred } = await supabase.from("ai_credentials").select("provider").maybeSingle();
  if (v.key) {
    if (v.key.length < 20 || /\s/.test(v.key)) return { ok: false, error: "Essa chave parece incompleta. Copie de novo do site do provedor." };
    const { error } = await supabase
      .from("ai_credentials")
      .upsert({ user_id: userId, provider: v.provider, key_ciphertext: encryptSecret(v.key), key_hint: v.key.slice(-4), updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    if (error) return { ok: false, error: "Não deu para guardar a chave." };
  } else if (!cred || cred.provider !== v.provider) {
    return { ok: false, error: "Cole a chave de API desse provedor." };
  }

  const { error } = await supabase.from("profiles").update({ ai_provider: v.provider, ai_model: v.model }).eq("user_id", userId);
  if (error) return { ok: false, error: "Não deu para salvar." };
  revalidatePath("/", "layout");
  return { ok: true, message: `IA ligada (${v.model ?? DEFAULT_MODELS[v.provider]}).` };
}

export async function removeAiKey(): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  await supabase.from("ai_credentials").delete().eq("user_id", userId);
  const { error } = await supabase.from("profiles").update({ ai_provider: "none" }).eq("user_id", userId);
  if (error) return { ok: false, error: "Não deu para remover." };
  revalidatePath("/", "layout");
  return { ok: true, message: "Chave apagada e IA desligada." };
}

// ---------------- Foto do prato → sugestão (o usuário confirma) ----------------
export type MealSuggestion = { name: string; kcal: number; protein_g: number; carbs_g: number; fat_g: number; items: MealEstimate["items"]; confidence: MealEstimate["confidence"] };

export async function estimateMealPhoto(logId: string): Promise<{ ok: true; suggestion: MealSuggestion } | { ok: false; error: string }> {
  const { supabase } = await requireUser();
  const provider = await userProvider(supabase, todayISO());
  if (provider.kind === "none") return { ok: false, error: "Ligue uma IA em Configurações para estimar pela foto (opcional)." };
  const { data: log } = await supabase.from("food_logs").select("photo_path").eq("id", logId).maybeSingle();
  if (!log?.photo_path) return { ok: false, error: "Esse registro não tem foto." };
  const { data: file, error } = await supabase.storage.from("meal-photos").download(log.photo_path);
  if (error || !file) return { ok: false, error: "Não deu para abrir a foto." };
  try {
    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const est = await provider.estimateMealFromPhoto({ base64, mime: file.type || "image/jpeg" });
    if (!est.items.length) return { ok: false, error: "A IA não reconheceu comida nessa foto. Preencha à mão, se quiser." };
    const sum = (k: "kcal" | "protein_g" | "carbs_g" | "fat_g") => Math.round(est.items.reduce((a, i) => a + i[k], 0) * 10) / 10;
    return { ok: true, suggestion: { name: est.name, kcal: Math.round(sum("kcal")), protein_g: sum("protein_g"), carbs_g: sum("carbs_g"), fat_g: sum("fat_g"), items: est.items, confidence: est.confidence } };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "A IA não respondeu." };
  }
}

// ---------------- Leitura da semana pela IA (o usuário decide se guarda) ----------------
export async function draftAiNarrative(weekStart: string): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(weekStart)) return { ok: false, error: "Semana inválida." };
  const { supabase, userId } = await requireUser();
  const today = todayISO();
  const provider = await userProvider(supabase, today);
  if (provider.kind === "none") return { ok: false, error: "Ligue uma IA em Configurações (opcional)." };
  const d = await collectWeek(supabase, userId, weekStart, today);
  const n = buildNarrative(d);
  const facts = [n.headline, ...n.worked, ...n.numbers, `Sugestão calculada: ${n.next}`].join("\n");
  try {
    return { ok: true, text: (await provider.weeklyNarrative(facts)).trim().slice(0, 1500) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "A IA não respondeu." };
  }
}

export async function saveAiNarrative(weekStart: string, text: string): Promise<ActionResult> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(weekStart)) return { ok: false, error: "Semana inválida." };
  const clean = text.trim().slice(0, 1500);
  if (!clean) return { ok: false, error: "Texto vazio." };
  const { supabase, userId } = await requireUser();
  const { data: row } = await supabase.from("weekly_reports").select("id").eq("week_start", weekStart).maybeSingle();
  if (!row) {
    const { storeWeeklyReport } = await import("@/lib/report/collect");
    await storeWeeklyReport(supabase, userId, weekStart, todayISO());
  }
  const { error } = await supabase.from("weekly_reports").update({ ai_narrative: clean }).eq("week_start", weekStart);
  if (error) return { ok: false, error: "Não deu para guardar." };
  revalidatePath("/relatorio");
  return { ok: true, message: "Leitura guardada no relatório." };
}
