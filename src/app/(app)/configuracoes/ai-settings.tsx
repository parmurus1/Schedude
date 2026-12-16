"use client";

import { useActionState, useState, useTransition } from "react";
import { KeyRound, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { removeAiKey, saveAiSettings } from "@/lib/actions/jarvis";
import { DEFAULT_MODELS, PROVIDER_LABEL, type ProviderKind } from "@/lib/ai/types";
import type { ActionResult } from "@/lib/data/types";

const WHERE: Record<Exclude<ProviderKind, "none">, string> = {
  gemini: "aistudio.google.com → Get API key (tem plano gratuito)",
  anthropic: "console.anthropic.com → API Keys",
  openai: "platform.openai.com → API keys",
};

type Props = {
  provider: ProviderKind;
  model: string | null;
  saved: { provider: Exclude<ProviderKind, "none">; hint: string | null } | null;
  serverReady: boolean;
};

/** A chave vai direto para o servidor, é criptografada lá e nunca volta para o navegador. */
export function AiSettingsForm({ provider, model, saved, serverReady }: Props) {
  const [kind, setKind] = useState<ProviderKind>(provider);
  const [removing, startRemove] = useTransition();
  const [, action, pending] = useActionState<ActionResult | null, FormData>(async (prev, fd) => {
    const r = await saveAiSettings(prev, fd);
    if (r.ok) toast.success(r.message);
    else toast.error(r.error);
    return r;
  }, null);
  const hasKeyForKind = saved && saved.provider === kind;

  return (
    <form action={action} className="grid gap-4 rounded-lg border bg-card p-4">
      <p className="text-sm text-muted-foreground">
        Opcional. Sem IA, o Jarvis responde às perguntas rápidas com seus dados e entende comandos simples. Com IA, dá para conversar livremente e estimar pratos pela foto. A IA nunca grava nada sem você confirmar.
      </p>
      <div className="grid gap-1.5">
        <Label htmlFor="ai-provider">Provedor</Label>
        <NativeSelect id="ai-provider" name="provider" value={kind} onChange={(e) => setKind(e.target.value as ProviderKind)}>
          {(Object.keys(PROVIDER_LABEL) as ProviderKind[]).map((k) => (
            <option key={k} value={k}>{PROVIDER_LABEL[k]}</option>
          ))}
        </NativeSelect>
      </div>
      {kind !== "none" ? (
        <>
          {!serverReady ? (
            <p className="rounded-md bg-attention-soft px-3 py-2 text-sm">
              Falta configurar APP_ENCRYPTION_KEY no servidor (veja o README). Sem ela, a chave não é guardada.
            </p>
          ) : null}
          <div className="grid gap-1.5">
            <Label htmlFor="ai-key">Chave de API</Label>
            <Input
              id="ai-key"
              name="key"
              type="password"
              autoComplete="off"
              spellCheck={false}
              placeholder={hasKeyForKind ? `Guardada · termina em ${saved.hint ?? "····"}` : "Cole a chave aqui"}
            />
            <p className="text-xs text-muted-foreground">Onde pegar: {WHERE[kind]}. {hasKeyForKind ? "Para trocar, cole outra. " : ""}Fica criptografada no banco; o app mostra só os 4 últimos caracteres.</p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="ai-model">Modelo (opcional)</Label>
            <Input id="ai-model" name="model" defaultValue={provider === kind ? (model ?? "") : ""} placeholder={DEFAULT_MODELS[kind]} autoComplete="off" spellCheck={false} />
          </div>
        </>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <KeyRound />}Salvar
        </Button>
        {saved ? (
          <Button
            type="button"
            variant="ghost"
            disabled={removing}
            onClick={() =>
              startRemove(async () => {
                const r = await removeAiKey();
                if (r.ok) {
                  toast.success(r.message);
                  setKind("none");
                } else toast.error(r.error);
              })
            }
          >
            <Trash2 />Apagar chave
          </Button>
        ) : null}
      </div>
    </form>
  );
}
