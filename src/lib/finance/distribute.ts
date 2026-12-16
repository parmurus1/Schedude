/**
 * Distribui uma entrada entre os potes.
 * 1) valores fixos primeiro (limitados ao que sobra),
 * 2) percentuais sobre o restante,
 * 3) sobra (arredondamento ou % < 100) vai para o pote de gastos livres.
 * Potes de objetivo já atingido não recebem: a parte deles vai para gastos livres.
 * Trabalha em centavos para não perder dinheiro no arredondamento.
 */
export type PotRule = {
  id: string;
  alloc_type: "percent" | "fixed" | "none" | string;
  alloc_value: number;
  kind: string;
  target_amount: number | null;
  balance: number;
  archived?: boolean;
};

export type Split = { pot_id: string; amount: number };

export function distribute(amount: number, pots: PotRule[], freePotId: string | null): Split[] {
  const total = Math.round(amount * 100);
  if (total <= 0) return [];
  const active = pots.filter((p) => !p.archived);
  const reached = (p: PotRule) => p.kind === "objetivo" && p.target_amount != null && p.balance >= p.target_amount;
  const cents = new Map<string, number>();
  const add = (id: string, c: number) => cents.set(id, (cents.get(id) ?? 0) + c);

  let left = total;
  for (const p of active.filter((p) => p.alloc_type === "fixed" && p.alloc_value > 0)) {
    let want = Math.round(p.alloc_value * 100);
    if (p.kind === "objetivo" && p.target_amount != null) want = Math.min(want, Math.max(0, Math.round((p.target_amount - p.balance) * 100)));
    const c = Math.min(left, want);
    if (c > 0 && !reached(p)) {
      add(p.id, c);
      left -= c;
    }
  }
  const base = left;
  for (const p of active.filter((p) => p.alloc_type === "percent" && p.alloc_value > 0)) {
    let c = Math.floor((base * p.alloc_value) / 100);
    if (reached(p)) continue;
    if (p.kind === "objetivo" && p.target_amount != null) c = Math.min(c, Math.max(0, Math.round((p.target_amount - p.balance) * 100)));
    c = Math.min(c, left);
    if (c > 0) {
      add(p.id, c);
      left -= c;
    }
  }
  if (left > 0) {
    const fallback = freePotId ?? active[0]?.id ?? null;
    if (fallback) add(fallback, left);
  }
  return [...cents.entries()].filter(([, c]) => c > 0).map(([pot_id, c]) => ({ pot_id, amount: c / 100 }));
}
