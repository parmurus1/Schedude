"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { archiveInvestment, saveInvestment } from "@/lib/actions/finance";
import type { ActionResult } from "@/lib/data/types";
import { brl, pct } from "@/lib/format";
import { cn } from "@/lib/utils";
import { MoneyInput } from "./money-input";

export const INV_TYPES: Record<string, string> = {
  poupanca: "Poupança",
  cdb: "CDB",
  tesouro: "Tesouro Direto",
  lci_lca: "LCI/LCA",
  acoes: "Ações",
  fii: "Fundo imobiliário",
  cripto: "Cripto",
  outro: "Outro",
};

type Inv = { id: string; name: string; type: string; invested_amount: number; current_value: number; start_date: string; notes: string | null; updated_label: string };

export function InvestmentsManager({ investments, today }: { investments: Inv[]; today: string }) {
  const [editing, setEditing] = useState<Inv | null>(null);
  const [creating, setCreating] = useState(false);
  const totalInv = investments.reduce((a, i) => a + i.invested_amount, 0);
  const totalCur = investments.reduce((a, i) => a + i.current_value, 0);
  return (
    <>
      <section aria-label="Total investido" className="mb-4 rounded-xl border bg-card p-4">
        <p className="text-sm text-muted-foreground">Valor atual</p>
        <p className="tabular text-3xl font-extrabold">{brl(totalCur)}</p>
        <p className="tabular text-sm text-muted-foreground">
          aplicado {brl(totalInv)}
          {totalInv > 0 ? ` · ${totalCur >= totalInv ? "+" : "−"}${brl(Math.abs(totalCur - totalInv))} (${pct((totalCur - totalInv) / totalInv)})` : ""}
        </p>
      </section>
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Toque num investimento para atualizar o valor.</p>
        <Button onClick={() => setCreating(true)}>
          <Plus /> Adicionar
        </Button>
      </div>
      {investments.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">
          Nenhum investimento cadastrado. Quando aplicar o dinheiro do pote Investimento (poupança, CDB, Tesouro…), registre aqui e atualize o valor de vez em quando.
        </p>
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {investments.map((i) => {
            const diff = i.current_value - i.invested_amount;
            return (
              <li key={i.id}>
                <button type="button" className="flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left" onClick={() => setEditing(i)} aria-label={`Atualizar ${i.name}`}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{i.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {INV_TYPES[i.type]} · atualizado {i.updated_label}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="tabular block font-bold">{brl(i.current_value)}</span>
                    <span className={cn("tabular block text-xs", diff >= 0 ? "text-positive" : "text-muted-foreground")}>
                      {diff >= 0 ? "+" : "−"}
                      {brl(Math.abs(diff))}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {creating ? <InvestmentDialog open onOpenChange={setCreating} today={today} /> : null}
      {editing ? <InvestmentDialog key={editing.id} open onOpenChange={(o) => !o && setEditing(null)} inv={editing} today={today} /> : null}
    </>
  );
}

const n = (v: number | undefined) => (v == null ? "" : String(v).replace(".", ","));

function InvestmentDialog({ open, onOpenChange, inv, today }: { open: boolean; onOpenChange: (o: boolean) => void; inv?: Inv; today: string }) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(saveInvestment, null);
  const [archiving, start] = useTransition();
  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(state.message);
      onOpenChange(false);
    } else toast.error(state.error);
  }, [state, onOpenChange]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{inv ? inv.name : "Novo investimento"}</DialogTitle>
          <DialogDescription>Sem cotação automática: você confere no app do banco e anota aqui. Cada atualização vira um ponto no gráfico.</DialogDescription>
        </DialogHeader>
        <form action={action} className="grid gap-4">
          {inv ? <input type="hidden" name="id" value={inv.id} /> : null}
          <div className="grid grid-cols-[1fr_10rem] gap-3">
            <div className="grid gap-2">
              <Label htmlFor="v-name">Nome</Label>
              <Input id="v-name" name="name" defaultValue={inv?.name} required maxLength={80} placeholder="Ex.: CDB banco digital" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="v-type">Tipo</Label>
              <NativeSelect id="v-type" name="type" defaultValue={inv?.type ?? "cdb"}>
                {Object.entries(INV_TYPES).map(([k, l]) => (
                  <option key={k} value={k}>{l}</option>
                ))}
              </NativeSelect>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="v-inv">Total aplicado</Label>
              <MoneyInput id="v-inv" name="invested_amount" required defaultValue={n(inv?.invested_amount)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="v-cur">Valor hoje</Label>
              <MoneyInput id="v-cur" name="current_value" required defaultValue={n(inv?.current_value)} autoFocus={!!inv} />
            </div>
          </div>
          {!inv ? (
            <div className="grid max-w-48 gap-2">
              <Label htmlFor="v-start">Desde</Label>
              <Input id="v-start" name="start_date" type="date" defaultValue={today} />
            </div>
          ) : (
            <input type="hidden" name="start_date" value={inv.start_date} />
          )}
          <div className="grid gap-2">
            <Label htmlFor="v-notes">Notas <span className="font-normal text-muted-foreground">(opcional)</span></Label>
            <Textarea id="v-notes" name="notes" defaultValue={inv?.notes ?? ""} maxLength={500} rows={2} />
          </div>
          <div className="flex justify-between gap-2">
            {inv ? (
              <Button
                type="button"
                variant="ghost"
                disabled={archiving}
                onClick={() =>
                  window.confirm(`Arquivar "${inv.name}"? O histórico fica guardado.`) &&
                  start(async () => {
                    const r = await archiveInvestment(inv.id);
                    if (r.ok) {
                      toast.success(r.message);
                      onOpenChange(false);
                    } else toast.error(r.error);
                  })
                }
              >
                Arquivar
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : null}Salvar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
