import { test } from "node:test";
import assert from "node:assert/strict";
import { buildNarrative, pushSummary } from "./narrative.ts";
import type { WeeklyData } from "./types.ts";

const base: WeeklyData = {
  weekStart: "2026-12-07",
  weekEnd: "2026-12-13",
  partial: false,
  habits: [
    { name: "Escovar os dentes", done: 7, required: 7 },
    { name: "Leitura", done: 1, required: 5 },
    { name: "Treino", done: 3, required: 3 },
  ],
  habitDaily: [],
  tasks: { created: 6, done: 4, byDay: [] },
  wins: { written: 15, done: 10, days: 5 },
  training: { done: 3, planned: 3, changes: ["Mais uma série: 4 séries"], exercises: [{ name: "Flexão", unit: "reps", best: 11, prevBest: 10 }] },
  nutrition: { daysLogged: 4, avgKcal: 2500, avgProtein: 115, kcalRange: [2580, 2780], proteinRange: [107, 134] },
  money: { spent: 42.5, income: 150, byCategory: [{ name: "Lanches", value: 30 }], pots: [] },
  journal: { entries: 5, avgSleep: 8.2, avgEnergy: 3.8, avgMood: 4 },
};

test("relatório: começa pelo que funcionou e sugere uma melhoria concreta", () => {
  const n = buildNarrative(base);
  assert.ok(n.worked.length >= 1 && n.worked.length <= 3);
  assert.match(n.worked.join(" "), /treinos planejados|subiu de nível|100%/);
  assert.match(n.next, /Leitura ficou em 1 de 5/);
  assert.match(n.numbers.join(" "), /Treinos: 3 de 3/);
});

test("relatório: nunca fala de peso nem usa linguagem de culpa", () => {
  const n = buildNarrative({ ...base, training: { ...base.training, done: 0 }, habits: [{ name: "Leitura", done: 0, required: 5 }] });
  const all = [n.headline, ...n.worked, ...n.numbers, n.next].join(" ").toLowerCase();
  assert.doesNotMatch(all, /peso|kg|estourou|falhou|fracass|culpa|preguiç/);
  assert.match(n.next, /treinos/);
});

test("notificação de domingo não menciona calorias nem peso", () => {
  const s = pushSummary(base);
  assert.doesNotMatch(s.toLowerCase(), /kcal|caloria|peso|kg/);
  assert.match(s, /hábitos/);
});
