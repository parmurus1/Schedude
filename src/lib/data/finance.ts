import "server-only";
import { requireUser } from "@/lib/auth/session";
import { addDaysISO, fmt, isoToDate } from "@/lib/dates";
import { incomeDateInMonth } from "@/lib/finance/income";
import { fetchAll } from "./fetch-all";
import type { Row } from "./types";

export type Pot = Row<"fin_pots"> & { balance: number };
export type Category = Row<"fin_categories">;
export type Tx = Row<"fin_transactions">;

export async function getPots() {
  const { supabase } = await requireUser();
  const [{ data: pots }, { data: balances }, { data: profile }] = await Promise.all([
    supabase.from("fin_pots").select("*").is("archived_at", null).order("position").order("created_at"),
    supabase.from("fin_pot_balances").select("*"),
    supabase.from("profiles").select("free_pot_id").maybeSingle(),
  ]);
  const bal = new Map((balances ?? []).map((b) => [b.pot_id, Number(b.balance)]));
  return {
    pots: (pots ?? []).map((p) => ({ ...p, balance: bal.get(p.id) ?? 0 })) as Pot[],
    freePotId: profile?.free_pot_id ?? null,
  };
}

export async function getCategories() {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("fin_categories").select("*").is("archived_at", null).order("position").order("name");
  return data ?? [];
}

/** Entradas recorrentes cuja data já chegou (este mês e o anterior) e ainda não foram confirmadas. */
export async function getPendingIncomes(today: string) {
  const { supabase } = await requireUser();
  const t = isoToDate(today);
  const months = [-1, 0].map((k) => {
    const d = new Date(t.getFullYear(), t.getMonth() + k, 1);
    return { y: d.getFullYear(), m: d.getMonth(), key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01` };
  });
  const [{ data: sources }, { data: received }] = await Promise.all([
    supabase.from("fin_income_sources").select("*").eq("active", true),
    supabase.from("fin_transactions").select("income_source_id,income_month").eq("kind", "income").gte("income_month", months[0].key),
  ]);
  const got = new Set((received ?? []).map((r) => `${r.income_source_id}|${r.income_month}`));
  const pending: { source: Row<"fin_income_sources">; month: string; date: string }[] = [];
  for (const s of sources ?? []) {
    const createdDay = s.created_at.slice(0, 10);
    for (const mo of months) {
      const date = incomeDateInMonth(s, mo.y, mo.m);
      if (date > today || date < createdDay) continue;
      if (!got.has(`${s.id}|${mo.key}`)) pending.push({ source: s, month: mo.key, date });
    }
  }
  return pending.sort((a, b) => a.date.localeCompare(b.date));
}

export type FinanceCharts = {
  byCategory: { name: string; value: number; budget: number | null }[];
  balance: { date: string; label: string; value: number }[];
  inOut: { month: string; label: string; entrou: number; saiu: number }[];
};

/** Dados dos três gráficos da visão geral. */
export async function getFinanceCharts(today: string, categories: Category[]): Promise<FinanceCharts> {
  const { supabase } = await requireUser();
  const txs = await fetchAll<Tx>((a, b) => supabase.from("fin_transactions").select("*").order("date").range(a, b));
  const monthStart = `${today.slice(0, 7)}-01`;

  // Gasto por categoria (mês atual)
  const catName = new Map(categories.map((c) => [c.id, c]));
  const spent = new Map<string, number>();
  for (const t of txs) {
    if (t.kind !== "expense" || t.date < monthStart || t.date > today) continue;
    const k = t.category_id ?? "sem";
    spent.set(k, (spent.get(k) ?? 0) + Number(t.amount));
  }
  const byCategory = [...spent.entries()]
    .map(([k, v]) => ({ name: catName.get(k)?.name ?? "Sem categoria", value: Math.round(v * 100) / 100, budget: catName.get(k)?.monthly_budget ? Number(catName.get(k)!.monthly_budget) : null }))
    .sort((a, b) => b.value - a.value);

  // Evolução do saldo total (90 dias)
  const start = addDaysISO(today, -89);
  let running = 0;
  const net = new Map<string, number>();
  for (const t of txs) {
    const delta = t.kind === "income" ? Number(t.amount) : t.kind === "expense" ? -Number(t.amount) : 0;
    if (t.date < start) running += delta;
    else net.set(t.date, (net.get(t.date) ?? 0) + delta);
  }
  const balance: FinanceCharts["balance"] = [];
  for (let d = start; d <= today; d = addDaysISO(d, 1)) {
    running += net.get(d) ?? 0;
    balance.push({ date: d, label: fmt(d, "d MMM"), value: Math.round(running * 100) / 100 });
  }

  // Entrou x saiu (6 meses)
  const t0 = isoToDate(today);
  const inOut: FinanceCharts["inOut"] = [];
  for (let k = 5; k >= 0; k--) {
    const d = new Date(t0.getFullYear(), t0.getMonth() - k, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    inOut.push({ month: key, label: fmt(`${key}-01`, "MMM"), entrou: 0, saiu: 0 });
  }
  const idx = new Map(inOut.map((r, i) => [r.month, i]));
  for (const t of txs) {
    const i = idx.get(t.date.slice(0, 7));
    if (i == null) continue;
    if (t.kind === "income") inOut[i].entrou += Number(t.amount);
    if (t.kind === "expense") inOut[i].saiu += Number(t.amount);
  }
  inOut.forEach((r) => {
    r.entrou = Math.round(r.entrou * 100) / 100;
    r.saiu = Math.round(r.saiu * 100) / 100;
  });
  return { byCategory, balance, inOut };
}

export async function getIncomeSources() {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("fin_income_sources").select("*").eq("active", true).order("created_at");
  return data ?? [];
}

export async function getBills() {
  const { supabase } = await requireUser();
  const [{ data: open }, { data: paid }] = await Promise.all([
    supabase.from("fin_bills").select("*").is("paid_at", null).order("due_date"),
    supabase.from("fin_bills").select("*").not("paid_at", "is", null).order("paid_at", { ascending: false }).limit(10),
  ]);
  return { open: open ?? [], paid: paid ?? [] };
}

/** Lançamentos de um mês (yyyy-MM). */
export async function getTransactions(month: string) {
  const { supabase } = await requireUser();
  const start = `${month}-01`;
  const [y, m] = month.split("-").map(Number);
  const end = `${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, "0")}-01`;
  return fetchAll<Tx>((a, b) =>
    supabase.from("fin_transactions").select("*").gte("date", start).lt("date", end).order("date", { ascending: false }).order("created_at", { ascending: false }).range(a, b),
  );
}

export async function getInvestments() {
  const { supabase } = await requireUser();
  const [{ data: inv }, snaps] = await Promise.all([
    supabase.from("fin_investments").select("*").is("archived_at", null).order("created_at"),
    fetchAll<Row<"fin_investment_snapshots">>((a, b) => supabase.from("fin_investment_snapshots").select("*").order("date").range(a, b)),
  ]);
  return { investments: inv ?? [], snapshots: snaps };
}
