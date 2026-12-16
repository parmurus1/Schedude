import type { Metadata } from "next";
import { BillsManager } from "@/components/finance/bills";
import { SectionTitle } from "@/components/shell/page-header";
import { cap, fmtShortDay, todayISO } from "@/lib/dates";
import { getBills, getCategories, getPots } from "@/lib/data/finance";
import { daysUntil } from "@/lib/finance/income";
import { brl } from "@/lib/format";

export const metadata: Metadata = { title: "Contas" };

export default async function ContasPage() {
  const today = todayISO();
  const [{ open, paid }, { pots, freePotId }, categories] = await Promise.all([getBills(), getPots(), getCategories()]);
  return (
    <>
      <BillsManager
        today={today}
        freePotId={freePotId}
        pots={pots.map((p) => ({ id: p.id, name: p.name }))}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        bills={open.map((b) => {
          const days = daysUntil(today, b.due_date);
          return { ...b, amount: Number(b.amount), days, overdue: days < 0, due_label: fmtShortDay(b.due_date) };
        })}
      />
      {paid.length ? (
        <section>
          <SectionTitle>Pagas recentemente</SectionTitle>
          <ul className="divide-y rounded-xl border bg-card text-sm">
            {paid.map((b) => (
              <li key={b.id} className="flex min-h-12 items-center justify-between gap-3 px-4">
                <span className="truncate">{b.name} <span className="text-muted-foreground">· {cap(fmtShortDay(b.due_date))}</span></span>
                <span className="tabular text-muted-foreground">{brl(Number(b.amount))}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
