"use client";

import Link from "next/link";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { ArrowUp, Check, Dumbbell, ListTodo, Loader2, Wallet, X } from "lucide-react";
import { toast } from "sonner";
import { Roundel } from "@/components/shell/roundel";
import { Button } from "@/components/ui/button";
import { askJarvis, confirmAction, dismissAction } from "@/lib/actions/jarvis";
import { describeAction } from "@/lib/ai/tools";
import type { ProposedAction } from "@/lib/ai/types";
import { QUICK_QUESTIONS, type Intent } from "@/lib/jarvis/intents";
import { cn } from "@/lib/utils";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  action: ProposedAction | null;
  status: "pending" | "confirmed" | "dismissed" | null;
};

const ACTION_ICON = { create_task: ListTodo, log_expense: Wallet, log_workout: Dumbbell } as const;

export function JarvisChat({ messages, aiOn }: { messages: ChatMessage[]; aiOn: boolean }) {
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const [optimistic, addOptimistic] = useOptimistic(messages, (cur, content: string) => [
    ...cur,
    { id: `tmp-${cur.length}`, role: "user" as const, content, action: null, status: null },
  ]);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [optimistic.length, pending]);

  const send = (input: { text?: string; intent?: Intent }, label: string) => {
    if (pending) return;
    start(async () => {
      addOptimistic(label);
      const r = await askJarvis(input);
      if (!r.ok) toast.error(r.error);
    });
  };

  const submit = () => {
    const t = text.trim();
    if (!t) return;
    setText("");
    send({ text: t }, t);
    inputRef.current?.focus();
  };

  return (
    <div className="flex min-h-[calc(100dvh-var(--nav-height)-11rem)] flex-col lg:min-h-[calc(100dvh-10rem)]">
      {optimistic.length === 0 ? (
        <section className="rounded-2xl border bg-card p-5">
          <p className="font-semibold">Oi! Eu organizo o que já está no app para você.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Toque numa pergunta abaixo ou escreva algo como “gastei 12 no lanche” ou “lembrar de estudar amanhã”.
            {aiOn ? " Com a IA ligada, dá para conversar à vontade." : ""} Eu só gravo depois que você confirma.
          </p>
          {!aiOn ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Quer conversar livremente ou estimar pratos pela foto?{" "}
              <Link href="/configuracoes#ia" className="font-semibold text-foreground underline underline-offset-2">Ligue uma IA (opcional)</Link>.
            </p>
          ) : null}
        </section>
      ) : (
        <ol className="flex flex-col gap-3" aria-label="Conversa com o Jarvis" aria-live="polite">
          {optimistic.map((m) => (
            <li key={m.id} className={cn("flex gap-2", m.role === "user" ? "justify-end" : "justify-start")}>
              {m.role === "assistant" ? <Roundel area="jarvis" size="sm" className="mt-1" /> : null}
              <div className={cn("flex max-w-[85%] flex-col gap-2", m.role === "user" && "items-end")}>
                <p
                  className={cn(
                    "whitespace-pre-line rounded-2xl px-4 py-2.5 text-[0.95rem] leading-relaxed",
                    m.role === "user" ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-tl-md border bg-card",
                  )}
                >
                  {m.content}
                </p>
                {m.action ? <ActionCard id={m.id} action={m.action} status={m.status} /> : null}
              </div>
            </li>
          ))}
          {pending ? (
            <li className="flex gap-2">
              <Roundel area="jarvis" size="sm" className="mt-1" />
              <p className="flex items-center gap-2 rounded-2xl rounded-tl-md border bg-card px-4 py-2.5 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden /> Pensando…
              </p>
            </li>
          ) : null}
        </ol>
      )}
      <div ref={endRef} className="flex-1" />

      <div className="sticky bottom-[calc(var(--nav-height)+env(safe-area-inset-bottom))] z-10 -mx-4 mt-4 bg-background/95 px-4 pb-3 pt-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:bottom-0">
        <div className="-mx-4 mb-2 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {QUICK_QUESTIONS.map((q) => (
            <Button key={q.intent} type="button" variant="secondary" size="sm" className="shrink-0 rounded-full" disabled={pending} onClick={() => send({ intent: q.intent }, q.label)}>
              {q.label}
            </Button>
          ))}
        </div>
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <label htmlFor="jarvis-input" className="sr-only">Mensagem para o Jarvis</label>
          <textarea
            id="jarvis-input"
            ref={inputRef}
            rows={1}
            value={text}
            maxLength={1000}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={aiOn ? "Pergunte ou peça algo…" : "Ex.: gastei 8 no açaí"}
            className="field-sizing-content max-h-36 min-h-11 flex-1 resize-none rounded-2xl border bg-card px-4 py-2.5 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <Button type="submit" size="icon" className="size-11 shrink-0 rounded-full" disabled={pending || !text.trim()} aria-label="Enviar">
            <ArrowUp />
          </Button>
        </form>
      </div>
    </div>
  );
}

function ActionCard({ id, action, status }: { id: string; action: ProposedAction; status: ChatMessage["status"] }) {
  const [pending, start] = useTransition();
  const Icon = ACTION_ICON[action.type];
  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        if (r.message) toast.success(r.message);
      } else toast.error(r.error);
    });

  return (
    <div className="w-full min-w-64 rounded-xl border bg-surface-2 p-3">
      <p className="flex items-start gap-2 text-sm font-semibold">
        <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
        {describeAction(action)}
      </p>
      {status === "pending" ? (
        <div className="mt-3 flex gap-2">
          <Button size="sm" disabled={pending} onClick={() => run(() => confirmAction(id))}>
            {pending ? <Loader2 className="animate-spin" /> : <Check />}Confirmar
          </Button>
          <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => dismissAction(id))}>
            <X />Agora não
          </Button>
        </div>
      ) : (
        <p className="mt-1.5 text-xs text-muted-foreground">{status === "confirmed" ? "Feito." : "Deixado de lado."}</p>
      )}
    </div>
  );
}
