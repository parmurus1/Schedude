// Gera supabase/migrations/20261216000007_seed_taco.sql a partir do TACO.json do repositório
// github.com/marcelosanto/tabela_taco (licença MIT), que transcreve a TACO 4ª ed. (NEPA/UNICAMP, 2011).
// Rode: node scripts/build-taco-seed.mjs caminho/para/TACO.json
import { readFileSync, writeFileSync } from "node:fs";

const src = process.argv[2];
if (!src) {
  console.error("uso: node scripts/build-taco-seed.mjs caminho/para/TACO.json");
  process.exit(1);
}
const data = JSON.parse(readFileSync(src, "utf8"));
// "NA" = não analisado → null; "Tr" = traço → 0; "" → null
const n = (v) => {
  if (v === "Tr" || v === "tr") return "0";
  if (v === "" || v == null || v === "NA" || v === "*") return "null";
  const x = Number(v);
  return Number.isFinite(x) ? String(Math.round(x * 100) / 100) : "null";
};
const q = (v) => `'${String(v).replace(/'/g, "''").replace(/\s+/g, " ").trim()}'`;
const rows = data.map(
  (f) =>
    `  (${f.id}, ${q(f.description)}, ${q(f.category)}, ${n(f.energy_kcal)}, ${n(f.protein_g)}, ${n(f.carbohydrate_g)}, ${n(f.lipid_g)}, ${n(f.fiber_g)}, ${n(f.sodium_mg)})`,
);
const sql = `-- =====================================================================
-- 0007 · Seed: TACO — Tabela Brasileira de Composição de Alimentos, 4ª ed. revisada e ampliada.
-- NEPA/UNICAMP, Campinas, 2011. Reprodução permitida desde que citada a fonte.
-- Transcrição em JSON: github.com/marcelosanto/tabela_taco (MIT).
-- Valores por 100 g de parte comestível. "Tr" (traço) = 0; "NA" = null.
-- Gerado por scripts/build-taco-seed.mjs — ${data.length} alimentos.
-- =====================================================================
insert into public.foods (id, name, category, kcal, protein_g, carbs_g, fat_g, fiber_g, sodium_mg) values
${rows.join(",\n")}
on conflict (id) do update set
  name = excluded.name, category = excluded.category, kcal = excluded.kcal, protein_g = excluded.protein_g,
  carbs_g = excluded.carbs_g, fat_g = excluded.fat_g, fiber_g = excluded.fiber_g, sodium_mg = excluded.sodium_mg;
`;
writeFileSync("supabase/migrations/20261216000007_seed_taco.sql", sql);
console.log(`ok: ${data.length} alimentos`);
