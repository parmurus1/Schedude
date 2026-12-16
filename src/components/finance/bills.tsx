"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Check, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { deleteBill, payBill, saveBill } from "@/lib/actions/finance";
import type { ActionResult } from "@/lib/data/types";
import { brl } from "@/lib/format";
import { MoneyInput } from "./money-input";

type Opt = { id: string; name: string };
type Bill = { id: string; name: string; amount: number; due_date: string; recurrence: string; category_id: string | null; pot_id: string | null; remind_days_before: number; due_label: string; overdue: boolean; days: number };

export function BillsManager({ bills, pots, categories, freePotId, today }: { bills: Bill[]; pots: Opt[]; categories: Opt[]; freePotId: string | null; today: string }) {
  const [editing, setEditing] = useState<Bill | null>(null);
  const [creating, setCreating] = useState(false);
  const [paying, setPaying] = useState<Bill | null>(null);

  return (
    <>
      <div className="mb-3 flex justify-end">
        <Button onClick={() => setCreating(true)}>
          <Plus /> Nova conta
        </Button>
      </div>
      {bills.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">
          Nenhuma conta em aberto. Cadastre algo que se repete (plano do celular, assinatura) para ser lembrado antes do vencimento.
        </p>
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {bills.map((b) => (
            <li key={b.id} className="flex min-h-16 items-center gap-3 py-2 pl-4 pr-2">
              <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setEditing(b)} aria-label={`Editar ${b.name}`}>
                <p className="truncate font-semibold">{b.name}</p>
                <p className="text-xs text-muted-foreground">
                  {b.overdue ? <Badge variant="attention">venceu {b.due_label}</Badge> : b.days === 0 ? <Badge variant="attention">vence hoje</Badge> : `vence ${b.due_label}`}
                  {b.recurrence === "monthly" ? " · todo mês" : ""}
                </p>
              </button>
              <span className="tabular font-bold">{brl(b.amount)}</span>
              <Button size="sm" variant="secondary" onClick={() => setPaying(b)}>
                <Check /> Paguei
              </Button>
            </li>
          ))}
        </ul>
      )}
      {creating ? <BillFormDialog open onOpenChange={setCreating} pots={pots} categories={categories} today={today} /> : null}
      {editing ? <BillFormDialog key={editing.id} open onOpenChange={(o) => !o && setEditing(null)} bill={editing} pots={pots} categories={categories} today={today} /> : null}
      {paying ? <PayDialog bill={paying} pots={pots} defaultPot={paying.pot_id ?? freePotId} onClose={() => setPaying(null)} /> : null}
    </>
  );
}

function PayDialog({ bill, pots, defaultPot, onClose }: { bill: Bill; pots: Opt[]; defaultPot: string | null; onClose: () => void }) {
  const [pot, setPot] = useState(defaultPot ?? pots[0]?.id ?? "");
  const [pending, start] = useTransition();
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Pagar {bill.name}</DialogTitle>
          <DialogDescription>
            Registra um gasto de <span className="tabular">{brl(bill.amount)}</span> hoje.{bill.recurrence === "monthly" ? " A próxima já fica agendada para o mês que vem." : ""}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="pay-pot">Sai do pote</Label>
          <NativeSelect id="pay-pot" value={pot} onChange={(e) => setPot(e.target.value)}>
            {pots.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </NativeSelect>
        </div>
        <Button
          className="mt-2"
          disabled={pending || !pot}
          onClick={() =>
            start(async () => {
              const r = await payBill(bill.id, pot);
              if (r.ok) {
                toast.success(r.message);
                onClose();
              } else toast.error(r.error);
            })
          }
        >
          {pending ? <Loader2 className="animate-spin" /> : null}Confirmar pagamento
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function BillFormDialog({ open, onOpenChange, bill, pots, categories, today }: { open: boolean; onOpenChange: (o: boolean) => void; bill?: Bill; pots: Opt[]; categories: Opt[]; today: string }) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(saveBill, null);
  const [deleting, startDelete] = useTransition();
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
          <DialogTitle>{bill ? "Editar conta" : "Nova conta"}</DialogTitle>
        </DialogHeader>
        <form action={action} className="grid gap-4">
          {bill ? <input type="hidden" name="id" value={bill.id} /> : null}
          <div className="grid gap-2">
            <Label htmlFor="b-name">Nome</Label>
            <Input id="b-name" name="name" defaultValue={bill?.name} required maxLength={80} placeholder="Ex.: Recarga do celular" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="b-amount">Valor</Label>
              <MoneyInput id="b-amount" name="amount" required defaultValue={bill ? String(bill.amount).replace(".", ",") : ""} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="b-due">Vence em</Label>
              <Input id="b-due" name="due_date" type="date" required defaultValue={bill?.due_date ?? today} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="b-rec">Repete</Label>
              <NativeSelect id="b-rec" name="recurrence" defaultValue={bill?.recurrence ?? "monthly"}>
                <option value="monthly">Todo mês</option>
                <option value="none">Só uma vez</option>
              </NativeSelect>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="b-remind">Lembrar antes</Label>
              <NativeSelect id="b-remind" name="remind_days_before" defaultValue={String(bill?.remind_days_before ?? 2)}>
                {[0, 1, 2, 3, 5, 7].map((d) => (
                  <option key={d} value={d}>{d === 0 ? "No dia" : `${d} ${d === 1 ? "dia" : "dias"}`}</option>
                ))}
              </NativeSelect>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="b-pot">Pote padrão</Label>
              <NativeSelect id="b-pot" name="pot_id" defaultValue={bill?.pot_id ?? ""}>
                <option value="">Escolher na hora</option>
                {pots.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </NativeSelect>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="b-cat">Categoria</Label>
              <NativeSelect id="b-cat" name="category_id" defaultValue={bill?.category_id ?? ""}>
                <option value="">Sem categoria</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </NativeSelect>
            </div>
          </div>
          <div className="flex justify-between gap-2">
            {bill ? (
              <Button
                type="button"
                variant="ghost"
                disabled={deleting}
                onClick={() =>
                  window.confirm(`Apagar a conta "${bill.name}"?`) &&
                  startDelete(async () => {
                    const r = await deleteBill(bill.id);
                    if (r.ok) {
                      toast.success(r.message);
                      onOpenChange(false);
                    } else toast.error(r.error);
                  })
                }
              >
                Apagar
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
