import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";
import { BalanceEvolution, InOut, SpendByCategory } from "@/components/charts/finance-charts";
import { PendingIncome } from "@/components/finance/pending-income";
import { PotList } from "@/components/finance/pot-list";
import { QuickActions } from "@/components/finance/quick-actions";
import { SectionTitle } from "@/components/shell/page-header";
import { cap, fmt, fmtShortDay, todayISO } from "@/lib/dates";
import { getBills, getCategories, getFinanceCharts, getIncomeSources, getPendingIncomes, getPots } from "@/lib/data/finance";
import { daysUntil, nextIncome } from "@/lib/finance/income";
import { brl } from "@/lib/format";

export const metadata: Metadata = { title: "Financeiro" };

export default async function FinanceiroPage() {
  const today = todayISO();
  const [{ pots, freePotId }, categories, pending, sources, bills] = await Promise.all([getPots(), getCategories(), getPendingIncomes(today), getIncomeSources(), getBills()]);
  const charts = await getFinanceCharts(today, categories);

  const free = pots.find((p) => p.id === freePotId);
  const next = nextIncome(sources.map((s) => ({ ...s, amount: Number(s.amount) })), today);
  const days = next ? daysUntil(today, next.date) : null;
  const perDay = free && days ? Math.max(0, free.balance) / days : null;
  const thisMonth = charts.inOut[charts.inOut.length - 1];
  const soon = bills.open.filter((b) => daysUntil(today, b.due_date) <= 10);
  const potOpts = pots.map((p) => ({ id: p.id, name: p.name, balance: p.balance }));
  const catOpts = categories.map((c) => ({ id: c.id, name: c.name }));

  return (
    <>
      <PendingIncome items={pending.map((p) => ({ sourceId: p.source.id, name: p.source.name, amount: Number(p.source.amount), month: p.month, date: p.date }))} />

      <section aria-label="Resumo" className="mb-4 rounded-xl border bg-card p-4">
        <p className="text-sm text-muted-foreground">Livre para gastar</p>
        <p className="tabular text-4xl font-extrabold tracking-tight">{brl(free?.balance ?? 0)}</p>
        {perDay != null && next ? (
          <p className="mt-1 text-sm text-muted-foreground">
            Cerca de <strong className="tabular text-foreground">{brl(perDay)}</strong> por dia até a próxima entrada — {fmtShortDay(next.date)}, daqui a {days} {days === 1 ? "dia" : "dias"}.
          </p>
        ) : null}
        <dl className="mt-4 grid grid-cols-2 gap-3 border-t pt-3 text-sm">
          <div>
            <dt className="text-muted-foreground">Entrou em {fmt(today, "MMMM")}</dt>
            <dd className="tabular text-lg font-bold">{brl(thisMonth?.entrou)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Saiu em {fmt(today, "MMMM")}</dt>
            <dd className="tabular text-lg font-bold">{brl(thisMonth?.saiu)}</dd>
          </div>
        </dl>
      </section>

      <Suspense>
        <QuickActions pots={potOpts} categories={catOpts} freePotId={freePotId} today={today} />
      </Suspense>

      <section>
        <SectionTitle color="var(--line-financeiro)">Potes</SectionTitle>
        <PotList pots={pots.map((p) => ({ ...p, alloc_value: Number(p.alloc_value), target_amount: p.target_amount == null ? null : Number(p.target_amount) }))} freePotId={freePotId} />
      </section>

      {soon.length ? (
        <section>
          <SectionTitle color="var(--attention)" action={<Link href="/financeiro/contas" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-muted-foreground">Contas <ChevronRight className="size-4" aria-hidden /></Link>}>
            Contas chegando
          </SectionTitle>
          <ul className="divide-y rounded-xl border bg-card">
            {soon.map((b) => {
              const d = daysUntil(today, b.due_date);
              return (
                <li key={b.id} className="flex min-h-14 items-center justify-between gap-3 px-4 py-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{b.name}</p>
                    <p className="text-xs text-muted-foreground">{d < 0 ? `Venceu ${cap(fmtShortDay(b.due_date))}` : d === 0 ? "Vence hoje" : `Vence em ${d} ${d === 1 ? "dia" : "dias"}`}</p>
                  </div>
                  <span className="tabular font-bold">{brl(Number(b.amount))}</span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section>
        <SectionTitle color="var(--line-financeiro)">Gráficos</SectionTitle>
        <div className="grid gap-4">
          <SpendByCategory data={charts.byCategory} monthLabel={fmt(today, "MMMM")} />
          <BalanceEvolution data={charts.balance} />
          <InOut data={charts.inOut} />
        </div>
      </section>
    </>
  );
}
