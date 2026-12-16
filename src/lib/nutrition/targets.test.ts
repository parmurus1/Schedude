import { test } from "node:test";
import assert from "node:assert/strict";
import { checkOffset, portion, targets } from "./targets.ts";

test("TDEE do perfil padrão (17a, 167 cm, 67 kg, moderado) e meta em faixa", () => {
  const t = targets({ sex: "masculino", weightKg: 67, heightCm: 167, age: 17, activity: "moderado", offset: 150 });
  assert.equal(t.tdee, 2530);
  assert.deepEqual(t.kcal, { min: 2580, max: 2780, center: 2680 });
  assert.deepEqual(t.protein, { min: 107, max: 134 });
});

test("piso: recusa abaixo de TDEE − 300 e explica", () => {
  const r = checkOffset(-400);
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.reason, /300 kcal/);
  assert.equal(checkOffset(-300).ok, true);
  assert.equal(checkOffset(150).ok, true);
});

test("meta nunca fica abaixo do piso mesmo com offset inválido", () => {
  const t = targets({ sex: "masculino", weightKg: 67, heightCm: 167, age: 17, activity: "moderado", offset: -900 });
  assert.ok(t.kcal.center >= t.tdee - 300);
});

test("porção por gramas", () => {
  assert.deepEqual(portion({ kcal: 128, protein_g: 2.5, carbs_g: 28.1, fat_g: 0.2 }, 150), { kcal: 192, protein_g: 3.8, carbs_g: 42.2, fat_g: 0.3 });
});
