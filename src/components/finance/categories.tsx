"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { archiveCategory, saveCategory } from "@/lib/actions/finance";
import type { ActionResult } from "@/lib/data/types";
import { brl } from "@/lib/format";
import { MoneyInput } from "./money-input";

type Cat = { id: string; name: string; monthly_budget: number | null; spent: number };

export function CategoriesManager({ categories, monthLabel }: { categories: Cat[]; monthLabel: string }) {
  const [editing, setEditing] = useState<Cat | null>(null);
  const [creating, setCreating] = useState(false);
  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Gasto em {monthLabel} e o orçamento de cada categoria.</p>
        <Button onClick={() => setCreating(true)}>
          <Plus /> Categoria
        </Button>
      </div>
      <ul className="divide-y rounded-xl border bg-card">
        {categories.map((c) => {
          const over = c.monthly_budget != null && c.spent > c.monthly_budget;
          return (
            <li key={c.id}>
              <button type="button" className="block w-full px-4 py-3 text-left" onClick={() => setEditing(c)} aria-label={`Editar ${c.name}`}>
                <span className="flex items-baseline justify-between gap-3">
                  <span className="truncate font-semibold">{c.name}</span>
                  <span className="tabular shrink-0 text-sm">
                    <strong>{brl(c.spent)}</strong>
                    {c.monthly_budget != null ? <span className="text-muted-foreground"> de {brl(c.monthly_budget)}</span> : null}
                  </span>
                </span>
                {c.monthly_budget != null ? (
                  <>
                    <Progress className="mt-2" value={Math.min(c.spent, c.monthly_budget)} max={c.monthly_budget} tone={over ? "var(--attention)" : "var(--line-financeiro)"} label={`Orçamento de ${c.name}`} />
                    {over ? (
                      <span className="tabular mt-1 block text-xs text-attention">{brl(c.spent - c.monthly_budget)} acima do planejado — dá para ajustar o orçamento ou equilibrar no mês que vem.</span>
                    ) : (
                      <span className="tabular mt-1 block text-xs text-muted-foreground">Ainda cabem {brl(c.monthly_budget - c.spent)}</span>
                    )}
                  </>
                ) : (
                  <span className="mt-1 block text-xs text-muted-foreground">Sem orçamento definido</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {creating ? <CategoryDialog open onOpenChange={setCreating} /> : null}
      {editing ? <CategoryDialog key={editing.id} open onOpenChange={(o) => !o && setEditing(null)} cat={editing} /> : null}
    </>
  );
}

function CategoryDialog({ open, onOpenChange, cat }: { open: boolean; onOpenChange: (o: boolean) => void; cat?: Cat }) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(saveCategory, null);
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
          <DialogTitle>{cat ? "Editar categoria" : "Nova categoria"}</DialogTitle>
          <DialogDescription>O orçamento é um combinado com você mesmo, não uma regra. Deixe vazio se não quiser limite.</DialogDescription>
        </DialogHeader>
        <form action={action} className="grid gap-4">
          {cat ? <input type="hidden" name="id" value={cat.id} /> : null}
          <div className="grid gap-2">
            <Label htmlFor="c-name">Nome</Label>
            <Input id="c-name" name="name" defaultValue={cat?.name} required maxLength={60} />
          </div>
          <div className="grid max-w-56 gap-2">
            <Label htmlFor="c-budget">Orçamento por mês</Label>
            <MoneyInput id="c-budget" name="monthly_budget" defaultValue={cat?.monthly_budget != null ? String(cat.monthly_budget).replace(".", ",") : ""} />
          </div>
          <div className="flex justify-between gap-2">
            {cat ? (
              <Button
                type="button"
                variant="ghost"
                disabled={archiving}
                onClick={() =>
                  start(async () => {
                    const r = await archiveCategory(cat.id);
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
