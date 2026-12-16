"use client";

import { useActionState, useEffect, useState } from "react";
import { ArrowLeftRight, Loader2, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { addExpense, addIncome, addTransfer } from "@/lib/actions/finance";
import type { ActionResult } from "@/lib/data/types";
import { brl } from "@/lib/format";
import { MoneyInput } from "./money-input";

type PotOpt = { id: string; name: string; balance: number };
type CatOpt = { id: string; name: string };
export type TxKind = "gasto" | "entrada" | "transferir";

function useResult(state: ActionResult | null, close: () => void) {
  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(state.message ?? "Salvo.");
      close();
    } else toast.error(state.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
}

export function TxDialog({
  open,
  onOpenChange,
  initial = "gasto",
  pots,
  categories,
  freePotId,
  today,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initial?: TxKind;
  pots: PotOpt[];
  categories: CatOpt[];
  freePotId: string | null;
  today: string;
}) {
  const [tab, setTab] = useState<TxKind>(initial);
  const close = () => onOpenChange(false);
  const [expState, expAction, expPending] = useActionState<ActionResult | null, FormData>(addExpense, null);
  const [incState, incAction, incPending] = useActionState<ActionResult | null, FormData>(addIncome, null);
  const [trState, trAction, trPending] = useActionState<ActionResult | null, FormData>(addTransfer, null);
  const [incMode, setIncMode] = useState("distribute");
  useResult(expState, close);
  useResult(incState, close);
  useResult(trState, close);
  const potOptions = pots.map((p) => <option key={p.id} value={p.id}>{p.name} · {brl(p.balance)}</option>);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar</DialogTitle>
        </DialogHeader>
        <Tabs value={tab} onValueChange={(v) => setTab(v as TxKind)}>
          <TabsList className="w-full">
            <TabsTrigger value="gasto"><Minus /> Gasto</TabsTrigger>
            <TabsTrigger value="entrada"><Plus /> Entrada</TabsTrigger>
            <TabsTrigger value="transferir"><ArrowLeftRight /> Mover</TabsTrigger>
          </TabsList>

          <TabsContent value="gasto">
            <form action={expAction} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="x-amount">Quanto?</Label>
                <MoneyInput id="x-amount" name="amount" required autoFocus />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="x-desc">Com o quê? <span className="font-normal text-muted-foreground">(opcional)</span></Label>
                <Input id="x-desc" name="description" maxLength={120} placeholder="Ex.: lanche com a galera" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="x-pot">Sai do pote</Label>
                  <NativeSelect id="x-pot" name="pot_id" defaultValue={freePotId ?? pots[0]?.id}>{potOptions}</NativeSelect>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="x-cat">Categoria</Label>
                  <NativeSelect id="x-cat" name="category_id" defaultValue="">
                    <option value="">Sem categoria</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </NativeSelect>
                </div>
              </div>
              <div className="grid max-w-48 gap-2">
                <Label htmlFor="x-date">Dia</Label>
                <Input id="x-date" name="date" type="date" defaultValue={today} />
              </div>
              <Button type="submit" disabled={expPending}>{expPending ? <Loader2 className="animate-spin" /> : null}Registrar gasto</Button>
            </form>
          </TabsContent>

          <TabsContent value="entrada">
            <form action={incAction} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="i-amount">Quanto entrou?</Label>
                <MoneyInput id="i-amount" name="amount" required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="i-desc">De onde? <span className="font-normal text-muted-foreground">(opcional)</span></Label>
                <Input id="i-desc" name="description" maxLength={120} placeholder="Ex.: presente da vó" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="i-mode">Para onde vai</Label>
                <NativeSelect id="i-mode" name="mode" value={incMode} onChange={(e) => setIncMode(e.target.value)}>
                  <option value="distribute">Distribuir nos potes (regra de cada pote)</option>
                  <option value="pot">Tudo num pote só</option>
                </NativeSelect>
              </div>
              {incMode === "pot" ? (
                <div className="grid gap-2">
                  <Label htmlFor="i-pot">Pote</Label>
                  <NativeSelect id="i-pot" name="pot_id" defaultValue={freePotId ?? pots[0]?.id}>{potOptions}</NativeSelect>
                </div>
              ) : null}
              <div className="grid max-w-48 gap-2">
                <Label htmlFor="i-date">Dia</Label>
                <Input id="i-date" name="date" type="date" defaultValue={today} />
              </div>
              <Button type="submit" disabled={incPending}>{incPending ? <Loader2 className="animate-spin" /> : null}Registrar entrada</Button>
            </form>
          </TabsContent>

          <TabsContent value="transferir">
            <form action={trAction} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="t-amount">Quanto mover?</Label>
                <MoneyInput id="t-amount" name="amount" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="t-from">De</Label>
                  <NativeSelect id="t-from" name="pot_id" defaultValue={pots[0]?.id}>{potOptions}</NativeSelect>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="t-to">Para</Label>
                  <NativeSelect id="t-to" name="to_pot_id" defaultValue={pots[1]?.id}>{potOptions}</NativeSelect>
                </div>
              </div>
              <input type="hidden" name="date" value={today} />
              <Button type="submit" disabled={trPending}>{trPending ? <Loader2 className="animate-spin" /> : null}Mover dinheiro</Button>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
