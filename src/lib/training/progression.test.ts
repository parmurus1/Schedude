import { test } from "node:test";
import assert from "node:assert/strict";
import { consistentWeeks, estimateMinutes, generatePlan } from "./generator.ts";
import { evaluateExercise } from "./progression.ts";

test("gerador: 15 flexões → flexão no chão, faixa conservadora, 3 dias A/B, sem barra", () => {
  const p = generatePlan({ level: "iniciante", days: 3, equipment: [], pushupMax: 15 });
  assert.equal(p.phase, 1);
  const push = p.items.find((i) => i.group_slug === "push")!;
  assert.equal(push.exercise_slug, "flexao");
  assert.equal(push.sets, 3);
  assert.ok(push.target_max <= 10, `topo ${push.target_max} deveria ser conservador`);
  assert.ok(!p.items.some((i) => i.exercise_slug.includes("barra")));
  for (const d of ["A", "B"]) {
    const mins = estimateMinutes(p.items.filter((i) => i.day_label === d));
    assert.ok(mins >= 30 && mins <= 60, `dia ${d}: ${mins} min`);
  }
});

test("gerador: poucas flexões começa inclinada", () => {
  const p = generatePlan({ level: "iniciante", days: 3, equipment: [], pushupMax: 5 });
  assert.equal(p.items.find((i) => i.group_slug === "push")!.exercise_slug, "flexao-inclinada");
});

const base = { group_slug: "push", exercise_slug: "flexao", sets: 3, target_min: 6, target_max: 10, top_since: null as string | null };
const reps = (...r: number[]) => r.map((x) => ({ reps: x, seconds: null }));

test("progressão: topo em todas as séries → +1 série", () => {
  const r = evaluateExercise(base, reps(10, 10, 11), "2026-12-01", []);
  assert.equal(r.change?.kind, "volume");
  assert.equal(r.next.sets, 4);
  assert.equal(r.next.top_since, "2026-12-01");
});

test("progressão: não bateu topo → nada muda", () => {
  const r = evaluateExercise(base, reps(10, 9, 8), "2026-12-01", []);
  assert.equal(r.change, null);
  assert.deepEqual(r.next, base);
});

test("progressão: 4 séries no topo → faixa sobe", () => {
  const r = evaluateExercise({ ...base, sets: 4, top_since: "2026-12-01" }, reps(10, 10, 10, 10), "2026-12-05", []);
  assert.equal(r.change?.kind, "range");
  assert.equal(r.next.target_max, 12);
});

test("progressão: topo sustentado 2 semanas → variação mais difícil", () => {
  const r = evaluateExercise({ ...base, sets: 4, top_since: "2026-12-01" }, reps(12, 12, 12, 12), "2026-12-15", []);
  assert.equal(r.change?.kind, "variation");
  assert.equal(r.next.exercise_slug, "flexao-fechada");
  assert.equal(r.next.sets, 3);
  assert.equal(r.next.top_since, null);
});

test("progressão: abaixo do mínimo zera a contagem", () => {
  const r = evaluateExercise({ ...base, top_since: "2026-12-01" }, reps(10, 5, 4), "2026-12-05", []);
  assert.equal(r.next.top_since, null);
  assert.equal(r.change, null);
});

test("progressão: barra fixa só com barra de porta", () => {
  const st = { group_slug: "rear", exercise_slug: "y-t-w-chao", sets: 4, target_min: 6, target_max: 10, top_since: "2026-11-01" };
  const sem = evaluateExercise(st, reps(10, 10, 10, 10), "2026-12-01", []);
  assert.notEqual(sem.change?.kind, "variation");
  const com = evaluateExercise(st, reps(10, 10, 10, 10), "2026-12-01", ["barra_porta"]);
  assert.equal(com.next.exercise_slug, "negativa-barra");
});

test("constância: semanas seguidas com 3+ treinos", () => {
  const weeks = ["2026-11-09", "2026-11-16", "2026-11-23", "2026-11-30", "2026-12-07", "2026-12-14"];
  const d = ["2026-11-10", "2026-11-12", "2026-11-14", "2026-11-16", "2026-11-18", "2026-11-20", "2026-11-23", "2026-11-25", "2026-11-27", "2026-11-30", "2026-12-02", "2026-12-04", "2026-12-07", "2026-12-09", "2026-12-11", "2026-12-14"];
  assert.equal(consistentWeeks(d, weeks), 5);
});
