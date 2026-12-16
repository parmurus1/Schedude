"use client";

import { useState, useTransition } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { draftAiNarrative, saveAiNarrative } from "@/lib/actions/jarvis";

/** Leitura da semana pela IA: gera um rascunho, e só vai para o relatório se você guardar. */
export function AiNarrative({ week, saved, aiOn }: { week: string; saved: string | null; aiOn: boolean }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!saved && !aiOn) return null;

  const ask = () =>
    start(async () => {
      const r = await draftAiNarrative(week);
      if (r.ok) setDraft(r.text);
      else toast.error(r.error);
    });
  const keep = () =>
    start(async () => {
      if (!draft) return;
      const r = await saveAiNarrative(week, draft);
      if (r.ok) {
        toast.success(r.message);
        setDraft(null);
      } else toast.error(r.error);
    });

  const text = draft ?? saved;
  return (
    <div className="mt-4 border-t pt-3">
      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.06em] text-muted-foreground">
        <Sparkles className="size-3.5" aria-hidden /> Leitura da IA{draft ? " · rascunho" : ""}
      </p>
      {text ? <p className="mt-1 whitespace-pre-line text-sm leading-relaxed">{text}</p> : null}
      {aiOn ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {draft ? (
            <>
              <Button size="sm" disabled={pending} onClick={keep}>
                {pending ? <Loader2 className="animate-spin" /> : null}Guardar no relatório
              </Button>
              <Button size="sm" variant="ghost" disabled={pending} onClick={() => setDraft(null)}>
                Descartar
              </Button>
            </>
          ) : (
            <Button size="sm" variant="secondary" disabled={pending} onClick={ask}>
              {pending ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {pending ? "Escrevendo…" : saved ? "Pedir outra leitura" : "Pedir uma leitura da IA"}
            </Button>
          )}
        </div>
      ) : null}
    </div>
  );
}
