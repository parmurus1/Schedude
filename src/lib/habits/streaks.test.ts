import { test } from "node:test";
import assert from "node:assert/strict";
import { computeHabitStats } from "./streaks.ts";

const everyDay = { required_weekdays: [0, 1, 2, 3, 4, 5, 6], weekend_rest: false, jokers_per_month: 0, start: "2026-12-01" };

test("streak conta dias feitos e quebra em falta sem coringa", () => {
  const logs = new Map<string, "done" | "joker">([
    ["2026-12-01", "done"], ["2026-12-02", "done"], ["2026-12-04", "done"], ["2026-12-05", "done"],
  ]);
  const s = computeHabitStats(everyDay, logs, "2026-12-01", "2026-12-05");
  assert.equal(s.current, 2);
  assert.equal(s.longest, 2);
  assert.equal(s.days.get("2026-12-03"), "miss");
});

test("coringa automático protege o streak", () => {
  const logs = new Map<string, "done" | "joker">([["2026-12-01", "done"], ["2026-12-03", "done"]]);
  const s = computeHabitStats({ ...everyDay, jokers_per_month: 1 }, logs, "2026-12-01", "2026-12-03");
  assert.equal(s.days.get("2026-12-02"), "auto-joker");
  assert.equal(s.current, 2);
  assert.equal(s.jokersLeft, 0);
});

test("folga de fim de semana não quebra", () => {
  // 2026-12-04 é sexta, 05 sáb, 06 dom, 07 seg
  const h = { ...everyDay, weekend_rest: true, start: "2026-12-04" };
  const logs = new Map<string, "done" | "joker">([["2026-12-04", "done"], ["2026-12-07", "done"]]);
  const s = computeHabitStats(h, logs, "2026-12-04", "2026-12-07");
  assert.equal(s.days.get("2026-12-05"), "rest");
  assert.equal(s.current, 2);
});

test("hoje em aberto não quebra", () => {
  const logs = new Map<string, "done" | "joker">([["2026-12-01", "done"]]);
  const s = computeHabitStats(everyDay, logs, "2026-12-01", "2026-12-02");
  assert.equal(s.days.get("2026-12-02"), "pending");
  assert.equal(s.current, 1);
});

test("coringas renovam no mês seguinte", () => {
  const h = { ...everyDay, jokers_per_month: 1, start: "2026-11-29" };
  const logs = new Map<string, "done" | "joker">([["2026-11-29", "done"], ["2026-12-02", "done"]]);
  // 30/11 usa coringa de nov; 01/12 usa coringa de dez
  const s = computeHabitStats(h, logs, "2026-11-29", "2026-12-02");
  assert.equal(s.days.get("2026-11-30"), "auto-joker");
  assert.equal(s.days.get("2026-12-01"), "auto-joker");
  assert.equal(s.current, 2);
});
