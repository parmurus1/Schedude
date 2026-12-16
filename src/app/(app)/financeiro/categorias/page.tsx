import type { Metadata } from "next";
import { CategoriesManager } from "@/components/finance/categories";
import { fmt, todayISO } from "@/lib/dates";
import { getCategories, getTransactions } from "@/lib/data/finance";

export const metadata: Metadata = { title: "Categorias" };

export default async function CategoriasPage() {
  const today = todayISO();
  const [categories, txs] = await Promise.all([getCategories(), getTransactions(today.slice(0, 7))]);
  const spent = new Map<string, number>();
  for (const t of txs) if (t.kind === "expense" && t.category_id) spent.set(t.category_id, (spent.get(t.category_id) ?? 0) + Number(t.amount));
  return (
    <CategoriesManager
      monthLabel={fmt(today, "MMMM")}
      categories={categories.map((c) => ({ id: c.id, name: c.name, monthly_budget: c.monthly_budget == null ? null : Number(c.monthly_budget), spent: Math.round((spent.get(c.id) ?? 0) * 100) / 100 }))}
    />
  );
}
