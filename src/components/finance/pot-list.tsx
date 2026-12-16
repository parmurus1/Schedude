"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, PiggyBank, Plus, Target, TrendingUp, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { brl, pct } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PotFormDialog, type PotLike } from "./pot-form";

type Pot = PotLike & { balance: number };

const ICON = { livre: Wallet, poupanca: PiggyBank, investimento: TrendingUp, objetivo: Target } as const;
const KIND_LABEL = { livre: "Gastos livres", poupanca: "Poupança", investimento: "Investimento", objetivo: "Objetivo" } as const;

function allocLabel(p: Pot, isFree: boolean) {
  if (isFree) return p.alloc_type === "none" ? "recebe o que sobrar" : `${p.alloc_type === "percent" ? pct(p.alloc_value / 100) : brl(p.alloc_value)} + o que sobrar`;
  if (p.alloc_type === "percent") return `${pct(p.alloc_value / 100)} das entradas`;
  if (p.alloc_type === "fixed") return `${brl(p.alloc_value)} por entrada`;
  return "sem distribuição automática";
}

export function PotList({ pots, freePotId }: { pots: Pot[]; freePotId: string | null }) {
  const [editing, setEditing] = useState<Pot | null>(null);
  const [creating, setCreating] = useState(false);

  return (
    <>
      <ul className="grid gap-2 sm:grid-cols-2">
        {pots.map((p) => {
          const Icon = ICON[p.kind as keyof typeof ICON] ?? Wallet;
          const isFree = p.id === freePotId;
          const reached = p.target_amount != null && p.balance >= p.target_amount;
          const isBar = /barra/i.test(p.name);
          return (
            <li key={p.id} className={cn("min-w-0 rounded-xl border bg-card p-4", isFree && "border-line-financeiro/50 sm:col-span-2")}>
              <button type="button" onClick={() => setEditing(p)} className="flex w-full min-w-0 items-start gap-3 text-left" aria-label={`Editar pote ${p.name}`}>
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-line-financeiro/15 text-line-financeiro">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{p.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {[KIND_LABEL[p.kind as keyof typeof KIND_LABEL] !== p.name ? KIND_LABEL[p.kind as keyof typeof KIND_LABEL] : null, allocLabel(p, isFree)].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className={cn("tabular shrink-0 font-extrabold", isFree ? "text-2xl" : "text-lg")}>{brl(p.balance)}</span>
              </button>
              {p.target_amount != null ? (
                <div className="mt-3">
                  <Progress value={p.balance} max={p.target_amount} tone="var(--line-financeiro)" label={`Progresso de ${p.name}`} />
                  <p className="mt-1.5 flex justify-between gap-2 text-xs text-muted-foreground">
                    <span className="tabular">
                      {reached ? "Meta alcançada" : `Faltam ${brl(Math.max(0, p.target_amount - p.balance))}`}
                    </span>
                    <span className="tabular">meta {brl(p.target_amount)}</span>
                  </p>
                  {isBar ? (
                    <Link href="/fisico" className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-line-fisico">
                      {reached ? "Hora de comprar — e liberar a barra fixa no treino" : "Libera os exercícios de barra fixa no treino de puxar"}
                      <ChevronRight className="size-4" aria-hidden />
                    </Link>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      <Button variant="ghost" className="mt-2" onClick={() => setCreating(true)}>
        <Plus /> Novo pote
      </Button>
      {editing ? <PotFormDialog key={editing.id} open onOpenChange={(o) => !o && setEditing(null)} pot={editing} isFree={editing.id === freePotId} /> : null}
      {creating ? <PotFormDialog open onOpenChange={setCreating} /> : null}
    </>
  );
}
