// Gera supabase/migrations/20261216000008_seed_exercises.sql a partir de src/lib/training/library.ts
// Rode: node scripts/build-exercise-seed.mjs  (Node 22.18+, que entende TypeScript simples)
import { writeFileSync } from "node:fs";
import { EXERCISES } from "../src/lib/training/library.ts";

const q = (v) => (v == null ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const rows = EXERCISES.map(
  (e) =>
    `  (${q(e.slug)}, ${q(e.name)}, ${q(e.group)}, ${e.level}, ${q(e.pattern)}, ${q(e.unit)}, ${e.unilateral ? "true" : "false"}, ${q(e.equipment)}, ${q(e.cues)})`,
);
const sql = `-- =====================================================================
-- 0008 · Seed: biblioteca de exercícios (gerado por scripts/build-exercise-seed.mjs)
-- =====================================================================
insert into public.exercises (slug, name, group_slug, level, pattern, unit, unilateral, equipment, cues) values
${rows.join(",\n")}
on conflict (slug) do update set
  name = excluded.name, group_slug = excluded.group_slug, level = excluded.level, pattern = excluded.pattern,
  unit = excluded.unit, unilateral = excluded.unilateral, equipment = excluded.equipment, cues = excluded.cues;
`;
writeFileSync("supabase/migrations/20261216000008_seed_exercises.sql", sql);
console.log(`ok: ${EXERCISES.length} exercícios`);
