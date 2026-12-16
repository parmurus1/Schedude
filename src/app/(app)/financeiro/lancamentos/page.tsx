import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftRight, ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import { DeleteTxButton } from "@/components/finance/delete-tx-button";
import { Button } from "@/components/ui/button";
import { cap, fmt, fmtShortDay, todayISO } from "@/lib/dates";
import { getCategories, getPots, getTransactions, type Tx } from "@/lib/data/finance";
import { brl } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Lançamentos" };

function shiftMonth(month: string, k: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + k, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

type Line = { id: string; date: string; kind: Tx["kind"]; amount: number; title: string; detail: string; grouped: boolean };

export default async function LancamentosPage(props: PageProps<"/financeiro/lancamentos">) {
  const sp = await props.searchParams;
  const today = todayISO();
  const current = today.slice(0, 7);
  const month = typeof sp.m === "string" && /^\d{4}-\d{2}$/.test(sp.m) ? sp.m : current;
  const [txs, { pots }, categories] = await Promise.all([getTransactions(month), getPots(), getCategories()]);
  const potName = new Map(pots.map((p) => [p.id, p.name]));
  const catName = new Map(categories.map((c) => [c.id, c.name]));

  // Junta as partes de uma mesma distribuição numa linha só.
  const lines: Line[] = [];
  const seen = new Map<string, Line>();
  const parts = new Map<string, number>();
  for (const t of txs) {
    if (t.group_id && seen.has(t.group_id)) {
      const l = seen.get(t.group_id)!;
      l.amount += Number(t.amount);
      const n = (parts.get(t.group_id) ?? 1) + 1;
      parts.set(t.group_id, n);
      l.detail = `distribuída em ${n} potes`;
      continue;
    }
    const line: Line = {
      id: t.id,
      date: t.date,
      kind: t.kind,
      amount: Number(t.amount),
      title: t.description ?? (t.kind === "expense" ? "Gasto" : t.kind === "income" ? "Entrada" : "Transferência"),
      detail:
        t.kind === "transfer"
          ? `${potName.get(t.pot_id ?? "") ?? "?"} → ${potName.get(t.to_pot_id ?? "") ?? "?"}`
          : t.kind === "expense"
            ? [potName.get(t.pot_id ?? ""), t.category_id ? catName.get(t.category_id) : null].filter(Boolean).join(" · ")
            : (potName.get(t.pot_id ?? "") ?? ""),
      grouped: !!t.group_id,
    };
    lines.push(line);
    if (t.group_id) seen.set(t.group_id, line);
  }

  const byDate = new Map<string, Line[]>();
  for (const l of lines) byDate.set(l.date, [...(byDate.get(l.date) ?? []), l]);
  const entrou = lines.filter((l) => l.kind === "income").reduce((a, l) => a + l.amount, 0);
  const saiu = lines.filter((l) => l.kind === "expense").reduce((a, l) => a + l.amount, 0);

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-2">
        <Button asChild size="icon" variant="ghost" aria-label="Mês anterior">
          <Link href={`/financeiro/lancamentos?m=${shiftMonth(month, -1)}`}>
            <ChevronLeft />
          </Link>
        </Button>
        <div className="text-center">
          <p className="text-lg font-bold">{cap(fmt(`${month}-01`, "MMMM 'de' yyyy"))}</p>
          <p className="tabular text-sm text-muted-foreground">
            entrou {brl(entrou)} · saiu {brl(saiu)}
          </p>
        </div>
        {month < current ? (
          <Button asChild size="icon" variant="ghost" aria-label="Próximo mês">
            <Link href={`/financeiro/lancamentos?m=${shiftMonth(month, 1)}`}>
              <ChevronRight />
            </Link>
          </Button>
        ) : (
          <span className="size-11" />
        )}
      </div>

      {lines.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">Nenhum lançamento neste mês.</p>
      ) : (
        <div className="grid grid-cols-1 gap-5">
          {[...byDate.entries()].map(([date, items]) => (
            <section key={date} aria-label={fmtShortDay(date)} className="min-w-0">
              <h2 className="mb-1.5 text-xs font-bold uppercase tracking-[0.06em] text-muted-foreground">{cap(fmtShortDay(date))}</h2>
              <ul className="divide-y rounded-xl border bg-card">
                {items.map((l) => {
                  const Icon = l.kind === "income" ? Plus : l.kind === "expense" ? Minus : ArrowLeftRight;
                  return (
                    <li key={l.id} className="flex min-h-14 items-center gap-3 py-1.5 pl-4 pr-1">
                      <span
                        aria-hidden
                        className={cn(
                          "grid size-8 shrink-0 place-items-center rounded-full",
                          l.kind === "income" ? "bg-positive-soft text-positive" : l.kind === "expense" ? "bg-muted text-foreground" : "bg-muted text-muted-foreground",
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{l.title}</p>
                        {l.detail ? <p className="truncate text-xs text-muted-foreground">{l.detail}</p> : null}
                      </div>
                      <span className={cn("tabular shrink-0 font-bold", l.kind === "income" && "text-positive", l.kind === "transfer" && "text-muted-foreground")}>
                        {l.kind === "income" ? "+" : l.kind === "expense" ? "−" : ""}
                        {brl(l.amount)}
                      </span>
                      <DeleteTxButton id={l.id} label={l.title} grouped={l.grouped} />
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
