import type { Metadata } from "next";
import { InvestmentEvolution } from "@/components/charts/finance-charts";
import { InvestmentsManager } from "@/components/finance/investments";
import { fmt, fmtShortDay, todayISO } from "@/lib/dates";
import { getInvestments } from "@/lib/data/finance";

export const metadata: Metadata = { title: "Investimentos" };

export default async function InvestimentosPage() {
  const today = todayISO();
  const { investments, snapshots } = await getInvestments();
  const active = new Set(investments.map((i) => i.id));

  // Série total: em cada data com atualização, soma o último valor conhecido de cada investimento ativo.
  const dates = [...new Set(snapshots.filter((s) => active.has(s.investment_id)).map((s) => s.date))].sort();
  const last = new Map<string, { inv: number; cur: number }>();
  const lastDate = new Map<string, string>();
  const series = dates.map((d) => {
    for (const s of snapshots) if (s.date === d && active.has(s.investment_id)) {
      last.set(s.investment_id, { inv: Number(s.invested_amount), cur: Number(s.current_value) });
      lastDate.set(s.investment_id, d);
    }
    let inv = 0;
    let cur = 0;
    for (const v of last.values()) {
      inv += v.inv;
      cur += v.cur;
    }
    return { label: fmt(d, "d MMM yy"), investido: Math.round(inv * 100) / 100, atual: Math.round(cur * 100) / 100 };
  });

  return (
    <>
      <InvestmentsManager
        today={today}
        investments={investments.map((i) => ({
          ...i,
          invested_amount: Number(i.invested_amount),
          current_value: Number(i.current_value),
          updated_label: lastDate.get(i.id) ? fmtShortDay(lastDate.get(i.id)!) : "—",
        }))}
      />
      <div className="mt-6">
        <InvestmentEvolution data={series} />
      </div>
    </>
  );
}
