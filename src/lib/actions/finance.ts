"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { todayISO } from "@/lib/dates";
import type { ActionResult } from "@/lib/data/types";
import { distribute } from "@/lib/finance/distribute";
import { brl, parseBRNumber } from "@/lib/format";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.");
const money = z.number({ message: "Valor inválido." }).positive("O valor precisa ser maior que zero.").max(1_000_000);
const optUuid = z.string().uuid().optional().or(z.literal("")).transform((v) => v || null);

function refresh() {
  revalidatePath("/", "layout");
}

async function potsForDistribution() {
  const { supabase } = await requireUser();
  const [{ data: pots }, { data: balances }, { data: profile }] = await Promise.all([
    supabase.from("fin_pots").select("*").is("archived_at", null).order("position"),
    supabase.from("fin_pot_balances").select("*"),
    supabase.from("profiles").select("free_pot_id").maybeSingle(),
  ]);
  const bal = new Map((balances ?? []).map((b) => [b.pot_id, Number(b.balance)]));
  return {
    pots: (pots ?? []).map((p) => ({
      id: p.id,
      alloc_type: p.alloc_type,
      alloc_value: Number(p.alloc_value),
      kind: p.kind,
      target_amount: p.target_amount == null ? null : Number(p.target_amount),
      balance: bal.get(p.id) ?? 0,
    })),
    freePotId: profile?.free_pot_id ?? null,
  };
}

/** Confirma uma entrada recorrente (mesada) e distribui nos potes. */
export async function receiveIncome(sourceId: string, month: string, date: string, amountOverride?: number): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const { data: src } = await supabase.from("fin_income_sources").select("*").eq("id", sourceId).maybeSingle();
  if (!src) return { ok: false, error: "Entrada não encontrada." };
  const amount = amountOverride && amountOverride > 0 ? amountOverride : Number(src.amount);
  const { pots, freePotId } = await potsForDistribution();
  const splits = distribute(amount, pots, freePotId);
  const group = crypto.randomUUID();
  const rows = (splits.length ? splits : [{ pot_id: null as string | null, amount }]).map((s) => ({
    user_id: userId,
    date,
    kind: "income" as const,
    amount: s.amount,
    description: src.name,
    pot_id: s.pot_id,
    income_source_id: src.id,
    income_month: month,
    group_id: group,
  }));
  const { error } = await supabase.from("fin_transactions").insert(rows);
  if (error) return { ok: false, error: error.code === "23505" ? "Essa entrada já foi registrada neste mês." : "Não deu para registrar a entrada." };
  refresh();
  return { ok: true, message: `${brl(amount)} distribuídos nos potes.` };
}

const IncomeInput = z.object({
  amount: money,
  description: z.string().trim().max(120).optional().transform((v) => v || "Entrada"),
  date: isoDate,
  mode: z.enum(["distribute", "pot"]),
  pot_id: optUuid,
});

export async function addIncome(_p: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const parsed = IncomeInput.safeParse({
    amount: parseBRNumber(fd.get("amount")),
    description: fd.get("description") ?? undefined,
    date: fd.get("date") || todayISO(),
    mode: fd.get("mode") ?? "distribute",
    pot_id: fd.get("pot_id") ?? "",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os campos." };
  const v = parsed.data;
  const { supabase, userId } = await requireUser();
  const group = crypto.randomUUID();
  let splits: { pot_id: string | null; amount: number }[];
  if (v.mode === "pot") splits = [{ pot_id: v.pot_id, amount: v.amount }];
  else {
    const { pots, freePotId } = await potsForDistribution();
    splits = distribute(v.amount, pots, freePotId);
  }
  const { error } = await supabase
    .from("fin_transactions")
    .insert(splits.map((s) => ({ user_id: userId, date: v.date, kind: "income" as const, amount: s.amount, description: v.description, pot_id: s.pot_id, group_id: group })));
  if (error) return { ok: false, error: "Não deu para registrar a entrada." };
  refresh();
  return { ok: true, message: `Entrada de ${brl(v.amount)} registrada.` };
}

const ExpenseInput = z.object({
  amount: money,
  description: z.string().trim().max(120).optional().transform((v) => v || null),
  date: isoDate,
  pot_id: z.string().uuid("Escolha de qual pote sai."),
  category_id: optUuid,
});

export async function addExpense(_p: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const parsed = ExpenseInput.safeParse({
    amount: parseBRNumber(fd.get("amount")),
    description: fd.get("description") ?? undefined,
    date: fd.get("date") || todayISO(),
    pot_id: fd.get("pot_id") ?? "",
    category_id: fd.get("category_id") ?? "",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os campos." };
  const { supabase } = await requireUser();
  const { error } = await supabase.from("fin_transactions").insert({ kind: "expense", ...parsed.data });
  if (error) return { ok: false, error: "Não deu para registrar o gasto." };
  refresh();
  return { ok: true, message: `Gasto de ${brl(parsed.data.amount)} registrado.` };
}

const TransferInput = z
  .object({ amount: money, date: isoDate, pot_id: z.string().uuid("Escolha o pote de origem."), to_pot_id: z.string().uuid("Escolha o pote de destino.") })
  .refine((v) => v.pot_id !== v.to_pot_id, { message: "Origem e destino precisam ser potes diferentes." });

export async function addTransfer(_p: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const parsed = TransferInput.safeParse({
    amount: parseBRNumber(fd.get("amount")),
    date: fd.get("date") || todayISO(),
    pot_id: fd.get("pot_id") ?? "",
    to_pot_id: fd.get("to_pot_id") ?? "",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os campos." };
  const { supabase } = await requireUser();
  const { error } = await supabase.from("fin_transactions").insert({ kind: "transfer", description: "Transferência", ...parsed.data });
  if (error) return { ok: false, error: "Não deu para transferir." };
  refresh();
  return { ok: true, message: `${brl(parsed.data.amount)} transferidos.` };
}

/** Apaga um lançamento (e as outras partes da mesma distribuição, se houver). */
export async function deleteTransaction(id: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { data: tx } = await supabase.from("fin_transactions").select("id,group_id").eq("id", id).maybeSingle();
  if (!tx) return { ok: false, error: "Lançamento não encontrado." };
  const q = tx.group_id ? supabase.from("fin_transactions").delete().eq("group_id", tx.group_id) : supabase.from("fin_transactions").delete().eq("id", id);
  const { error } = await q;
  if (error) return { ok: false, error: "Não deu para apagar." };
  refresh();
  return { ok: true, message: "Lançamento apagado." };
}

// ---------------- Potes ----------------
const PotInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Dê um nome ao pote.").max(60),
  kind: z.enum(["livre", "poupanca", "investimento", "objetivo"]),
  description: z.string().trim().max(200).optional().transform((v) => v || null),
  alloc_type: z.enum(["percent", "fixed", "none"]),
  alloc_value: z.number().min(0).max(100000),
  target_amount: z.number().positive().nullable(),
  target_date: isoDate.optional().or(z.literal("")).transform((v) => v || null),
});

export async function savePot(_p: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const target = parseBRNumber(fd.get("target_amount"));
  const parsed = PotInput.safeParse({
    id: fd.get("id") || undefined,
    name: fd.get("name") ?? "",
    kind: fd.get("kind") ?? "livre",
    description: fd.get("description") ?? undefined,
    alloc_type: fd.get("alloc_type") ?? "none",
    alloc_value: Number.isFinite(parseBRNumber(fd.get("alloc_value"))) ? parseBRNumber(fd.get("alloc_value")) : 0,
    target_amount: Number.isFinite(target) && target > 0 ? target : null,
    target_date: fd.get("target_date") ?? "",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os campos." };
  const { id, ...row } = parsed.data;
  if (row.alloc_type === "percent" && row.alloc_value > 100) return { ok: false, error: "Percentual vai de 0 a 100." };
  const { supabase } = await requireUser();
  if (row.alloc_type === "percent") {
    const { data: others } = await supabase.from("fin_pots").select("id,alloc_value").eq("alloc_type", "percent").is("archived_at", null);
    const sum = (others ?? []).filter((o) => o.id !== id).reduce((a, o) => a + Number(o.alloc_value), 0) + row.alloc_value;
    if (sum > 100) return { ok: false, error: `Os percentuais somariam ${sum}%. Ajuste para no máximo 100%.` };
  }
  const { error } = id ? await supabase.from("fin_pots").update(row).eq("id", id) : await supabase.from("fin_pots").insert({ ...row, position: 99 });
  if (error) return { ok: false, error: "Não deu para salvar o pote." };
  refresh();
  return { ok: true, message: id ? "Pote atualizado." : "Pote criado." };
}

export async function archivePot(id: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { data: bal } = await supabase.from("fin_pot_balances").select("balance").eq("pot_id", id).maybeSingle();
  if (bal && Math.abs(Number(bal.balance)) >= 0.01) return { ok: false, error: "Transfira o saldo para outro pote antes de arquivar." };
  const { data: profile } = await supabase.from("profiles").select("free_pot_id").maybeSingle();
  if (profile?.free_pot_id === id) return { ok: false, error: "O pote de gastos livres não pode ser arquivado." };
  const { error } = await supabase.from("fin_pots").update({ archived_at: new Date().toISOString() }).eq("id", id);
  if (error) return { ok: false, error: "Não deu para arquivar." };
  refresh();
  return { ok: true, message: "Pote arquivado." };
}

// ---------------- Categorias ----------------
export async function saveCategory(_p: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const name = String(fd.get("name") ?? "").trim();
  if (!name) return { ok: false, error: "Dê um nome à categoria." };
  const budget = parseBRNumber(fd.get("monthly_budget"));
  const row = { name: name.slice(0, 60), monthly_budget: Number.isFinite(budget) && budget > 0 ? budget : null };
  const id = String(fd.get("id") ?? "");
  const { supabase } = await requireUser();
  const { error } = id ? await supabase.from("fin_categories").update(row).eq("id", id) : await supabase.from("fin_categories").insert({ ...row, position: 99 });
  if (error) return { ok: false, error: "Não deu para salvar." };
  refresh();
  return { ok: true, message: id ? "Categoria atualizada." : "Categoria criada." };
}

export async function archiveCategory(id: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("fin_categories").update({ archived_at: new Date().toISOString() }).eq("id", id);
  if (error) return { ok: false, error: "Não deu para arquivar." };
  refresh();
  return { ok: true, message: "Categoria arquivada." };
}

// ---------------- Contas a pagar ----------------
const BillInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Dê um nome à conta.").max(80),
  amount: money,
  due_date: isoDate,
  recurrence: z.enum(["none", "monthly"]),
  category_id: optUuid,
  pot_id: optUuid,
  remind_days_before: z.coerce.number().int().min(0).max(30),
});

export async function saveBill(_p: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const parsed = BillInput.safeParse({
    id: fd.get("id") || undefined,
    name: fd.get("name") ?? "",
    amount: parseBRNumber(fd.get("amount")),
    due_date: fd.get("due_date") ?? "",
    recurrence: fd.get("recurrence") ?? "none",
    category_id: fd.get("category_id") ?? "",
    pot_id: fd.get("pot_id") ?? "",
    remind_days_before: fd.get("remind_days_before") ?? 2,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os campos." };
  const { id, ...row } = parsed.data;
  const { supabase } = await requireUser();
  const { error } = id ? await supabase.from("fin_bills").update(row).eq("id", id) : await supabase.from("fin_bills").insert(row);
  if (error) return { ok: false, error: "Não deu para salvar a conta." };
  refresh();
  return { ok: true, message: id ? "Conta atualizada." : "Conta cadastrada." };
}

export async function payBill(id: string, potId: string): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const { data: bill } = await supabase.from("fin_bills").select("*").eq("id", id).maybeSingle();
  if (!bill) return { ok: false, error: "Conta não encontrada." };
  if (bill.paid_at) return { ok: false, error: "Essa conta já está paga." };
  const today = todayISO();
  const { error: e1 } = await supabase.from("fin_transactions").insert({
    user_id: userId,
    kind: "expense",
    amount: Number(bill.amount),
    description: bill.name,
    date: today,
    pot_id: potId,
    category_id: bill.category_id,
    bill_id: bill.id,
  });
  if (e1) return { ok: false, error: "Não deu para registrar o pagamento." };
  await supabase.from("fin_bills").update({ paid_at: new Date().toISOString() }).eq("id", id);
  if (bill.recurrence === "monthly") {
    const [y, m, d] = bill.due_date.split("-").map(Number);
    const nm = m === 12 ? 1 : m + 1;
    const ny = m === 12 ? y + 1 : y;
    const last = new Date(ny, nm, 0).getDate();
    const next = `${ny}-${String(nm).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
    await supabase.from("fin_bills").insert({
      name: bill.name,
      amount: bill.amount,
      due_date: next,
      recurrence: "monthly",
      category_id: bill.category_id,
      pot_id: bill.pot_id,
      remind_days_before: bill.remind_days_before,
    });
  }
  refresh();
  return { ok: true, message: `${bill.name} paga.` };
}

export async function deleteBill(id: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("fin_bills").delete().eq("id", id);
  if (error) return { ok: false, error: "Não deu para apagar." };
  refresh();
  return { ok: true, message: "Conta apagada." };
}

// ---------------- Investimentos (manuais, sem cotação) ----------------
const InvestmentInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Dê um nome ao investimento.").max(80),
  type: z.enum(["poupanca", "cdb", "tesouro", "lci_lca", "acoes", "fii", "cripto", "outro"]),
  invested_amount: z.number().min(0),
  current_value: z.number().min(0),
  start_date: isoDate,
  notes: z.string().trim().max(500).optional().transform((v) => v || null),
});

export async function saveInvestment(_p: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const parsed = InvestmentInput.safeParse({
    id: fd.get("id") || undefined,
    name: fd.get("name") ?? "",
    type: fd.get("type") ?? "outro",
    invested_amount: parseBRNumber(fd.get("invested_amount")),
    current_value: parseBRNumber(fd.get("current_value")),
    start_date: fd.get("start_date") || todayISO(),
    notes: fd.get("notes") ?? undefined,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os valores (use números)." };
  const { id, ...row } = parsed.data;
  const { supabase, userId } = await requireUser();
  let invId = id;
  if (id) {
    const { error } = await supabase.from("fin_investments").update(row).eq("id", id);
    if (error) return { ok: false, error: "Não deu para salvar." };
  } else {
    const { data, error } = await supabase.from("fin_investments").insert(row).select("id").single();
    if (error || !data) return { ok: false, error: "Não deu para salvar." };
    invId = data.id;
  }
  await supabase
    .from("fin_investment_snapshots")
    .upsert(
      { user_id: userId, investment_id: invId!, date: todayISO(), invested_amount: row.invested_amount, current_value: row.current_value },
      { onConflict: "investment_id,date" },
    );
  refresh();
  return { ok: true, message: id ? "Valor atualizado." : "Investimento adicionado." };
}

export async function archiveInvestment(id: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("fin_investments").update({ archived_at: new Date().toISOString() }).eq("id", id);
  if (error) return { ok: false, error: "Não deu para arquivar." };
  refresh();
  return { ok: true, message: "Investimento arquivado." };
}
