"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { archivePot, savePot } from "@/lib/actions/finance";
import type { ActionResult } from "@/lib/data/types";

export type PotLike = {
  id: string;
  name: string;
  kind: string;
  description: string | null;
  alloc_type: string;
  alloc_value: number;
  target_amount: number | null;
  target_date: string | null;
};

const num = (v: number | null) => (v == null ? "" : String(v).replace(".", ","));

export function PotFormDialog({ open, onOpenChange, pot, isFree }: { open: boolean; onOpenChange: (o: boolean) => void; pot?: PotLike; isFree?: boolean }) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(savePot, null);
  const [kind, setKind] = useState(pot?.kind ?? "objetivo");
  const [alloc, setAlloc] = useState(pot?.alloc_type ?? "percent");
  const [archiving, startArchive] = useTransition();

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
          <DialogTitle>{pot ? "Editar pote" : "Novo pote"}</DialogTitle>
          <DialogDescription>Quando entra dinheiro, cada pote recebe sua parte: valores fixos primeiro, depois os percentuais. O que sobrar vai para Gastos livres.</DialogDescription>
        </DialogHeader>
        <form action={action} className="grid gap-4">
          {pot ? <input type="hidden" name="id" value={pot.id} /> : null}
          <div className="grid gap-2">
            <Label htmlFor="p-name">Nome</Label>
            <Input id="p-name" name="name" defaultValue={pot?.name} required maxLength={60} placeholder="Ex.: Fone novo" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="p-kind">Tipo</Label>
            <NativeSelect id="p-kind" name="kind" value={kind} onChange={(e) => setKind(e.target.value)} disabled={isFree}>
              <option value="livre">Gastos livres</option>
              <option value="poupanca">Poupança</option>
              <option value="investimento">Investimento</option>
              <option value="objetivo">Objetivo (com meta)</option>
            </NativeSelect>
            {isFree ? <input type="hidden" name="kind" value="livre" /> : null}
          </div>
          <div className="grid grid-cols-[1fr_8rem] gap-3">
            <div className="grid gap-2">
              <Label htmlFor="p-alloc">Recebe das entradas</Label>
              <NativeSelect id="p-alloc" name="alloc_type" value={alloc} onChange={(e) => setAlloc(e.target.value)}>
                <option value="percent">Percentual</option>
                <option value="fixed">Valor fixo (R$)</option>
                <option value="none">Nada automático</option>
              </NativeSelect>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="p-val">{alloc === "percent" ? "%" : "R$"}</Label>
              <Input id="p-val" name="alloc_value" inputMode="decimal" defaultValue={num(pot?.alloc_value ?? 10)} disabled={alloc === "none"} className="tabular" />
            </div>
          </div>
          {kind === "objetivo" ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="p-target">Meta (R$)</Label>
                <Input id="p-target" name="target_amount" inputMode="decimal" defaultValue={num(pot?.target_amount ?? null)} className="tabular" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="p-date">Até <span className="font-normal text-muted-foreground">(opcional)</span></Label>
                <Input id="p-date" name="target_date" type="date" defaultValue={pot?.target_date ?? ""} />
              </div>
            </div>
          ) : null}
          <div className="grid gap-2">
            <Label htmlFor="p-desc">Nota <span className="font-normal text-muted-foreground">(opcional)</span></Label>
            <Input id="p-desc" name="description" defaultValue={pot?.description ?? ""} maxLength={200} />
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            {pot && !isFree ? (
              <Button
                type="button"
                variant="ghost"
                disabled={archiving}
                onClick={() =>
                  startArchive(async () => {
                    const r = await archivePot(pot.id);
                    if (r.ok) {
                      toast.success(r.message);
                      onOpenChange(false);
                    } else toast.error(r.error);
                  })
                }
              >
                Arquivar pote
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
