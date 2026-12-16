const brlFmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const numFmt = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const intFmt = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const pctFmt = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 0 });

/** R$ 1.234,56 */
export const brl = (v: number | null | undefined) => brlFmt.format(Number(v ?? 0));
/** 1.234,5 */
export const num = (v: number | null | undefined) => numFmt.format(Number(v ?? 0));
export const int = (v: number | null | undefined) => intFmt.format(Number(v ?? 0));
/** 0.42 → 42% */
export const pct = (v: number | null | undefined) => pctFmt.format(Number(v ?? 0));

/** Lê "12,50" ou "12.50" ou "1.234,56" de um input brasileiro. */
export function parseBRNumber(input: FormDataEntryValue | string | null | undefined): number {
  if (input == null) return NaN;
  let s = String(input).trim().replace(/[R$\s]/g, "");
  if (!s) return NaN;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  return Number(s);
}
