/**
 * Open Food Facts (sem chave): leitura de produto por código de barras.
 * Dados sob ODbL — a atribuição aparece em /creditos.
 */
export type OffFood = {
  barcode: string;
  name: string;
  brand: string | null;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number | null;
  serving_g: number | null;
};

export const OFF_URL = (code: string) =>
  `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_pt,generic_name,brands,nutriments,serving_quantity`;

const n = (v: unknown): number | null => {
  const x = typeof v === "string" ? Number(v.replace(",", ".")) : typeof v === "number" ? v : NaN;
  return Number.isFinite(x) ? Math.round(x * 100) / 100 : null;
};

export function isBarcode(code: string): boolean {
  return /^\d{8,14}$/.test(code);
}

/** Converte a resposta da API num alimento por 100 g. `null` se não houver dados úteis. */
export function parseOff(code: string, json: unknown): OffFood | null {
  if (!json || typeof json !== "object") return null;
  const j = json as { status?: number; product?: Record<string, unknown> };
  if (j.status !== 1 || !j.product) return null;
  const p = j.product;
  const nut = (p.nutriments ?? {}) as Record<string, unknown>;
  let kcal = n(nut["energy-kcal_100g"]);
  if (kcal == null) {
    const kj = n(nut["energy_100g"]) ?? n(nut["energy-kj_100g"]);
    if (kj != null) kcal = Math.round((kj / 4.184) * 10) / 10;
  }
  const name = String(p.product_name_pt || p.product_name || p.generic_name || "").trim();
  if (!name && kcal == null) return null;
  const brand = String(p.brands ?? "").split(",")[0]?.trim() || null;
  return {
    barcode: code,
    name: name || `Produto ${code}`,
    brand,
    kcal: kcal ?? 0,
    protein_g: n(nut["proteins_100g"]) ?? 0,
    carbs_g: n(nut["carbohydrates_100g"]) ?? 0,
    fat_g: n(nut["fat_100g"]) ?? 0,
    fiber_g: n(nut["fiber_100g"]),
    serving_g: n(p.serving_quantity),
  };
}
