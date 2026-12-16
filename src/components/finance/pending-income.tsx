"use client";

import { useState, useTransition } from "react";
import { HandCoins, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { receiveIncome } from "@/lib/actions/finance";
import { cap, fmtShortDay } from "@/lib/dates";
import { brl, parseBRNumber } from "@/lib/format";

type Item = { sourceId: string; name: string; amount: number; month: string; date: string };

/** "Chegou a mesada?" — confirma e distribui nos potes. Nunca registra sozinho. */
export function PendingIncome({ items }: { items: Item[] }) {
  if (!items.length) return null;
  return (
    <section aria-label="Entradas esperando confirmação" className="mb-5 grid gap-2">
      {items.map((it) => (
        <PendingRow key={`${it.sourceId}-${it.month}`} item={it} />
      ))}
    </section>
  );
}

function PendingRow({ item }: { item: Item }) {
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(item.amount).replace(".", ","));

  function confirm() {
    const amount = editing ? parseBRNumber(value) : item.amount;
    if (!Number.isFinite(amount) || amount <= 0) return toast.error("Valor inválido.");
    start(async () => {
      const r = await receiveIncome(item.sourceId, item.month, item.date, amount);
      if (r.ok) toast.success(r.message);
      else toast.error(r.error);
    });
  }

  return (
    <div className="rounded-xl border border-line-financeiro/40 bg-line-financeiro/10 p-4">
      <div className="flex items-start gap-3">
        <HandCoins aria-hidden className="mt-0.5 size-5 shrink-0 text-line-financeiro" />
        <div className="min-w-0 flex-1">
          <p className="font-bold">Chegou {item.name.toLowerCase().startsWith("mesada") ? "a" : ""} {item.name}?</p>
          <p className="text-sm text-muted-foreground">
            Previsto para {cap(fmtShortDay(item.date))} · <span className="tabular">{brl(item.amount)}</span>
          </p>
        </div>
      </div>
      {editing ? (
        <div className="mt-3 grid max-w-48 gap-1.5">
          <Label htmlFor={`inc-${item.sourceId}`}>Valor que chegou</Label>
          <Input id={`inc-${item.sourceId}`} inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} className="tabular" />
        </div>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={confirm} disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : null}
          Recebi — distribuir
        </Button>
        {!editing ? (
          <Button variant="ghost" onClick={() => setEditing(true)}>
            Veio outro valor
          </Button>
        ) : null}
      </div>
    </div>
  );
}
