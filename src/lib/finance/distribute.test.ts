import { test } from "node:test";
import assert from "node:assert/strict";
import { distribute, type PotRule } from "./distribute.ts";
import { firstBusinessDay, incomeDateInMonth, nextIncome } from "./income.ts";

const pots: PotRule[] = [
  { id: "livre", alloc_type: "percent", alloc_value: 50, kind: "livre", target_amount: null, balance: 0 },
  { id: "poup", alloc_type: "percent", alloc_value: 20, kind: "poupanca", target_amount: null, balance: 0 },
  { id: "inv", alloc_type: "percent", alloc_value: 10, kind: "investimento", target_amount: null, balance: 0 },
  { id: "barra", alloc_type: "percent", alloc_value: 20, kind: "objetivo", target_amount: 130, balance: 0 },
];
const sum = (s: { amount: number }[]) => Math.round(s.reduce((a, x) => a + x.amount, 0) * 100) / 100;

test("distribui 200 em 50/20/10/20", () => {
  const s = distribute(200, pots, "livre");
  assert.deepEqual(Object.fromEntries(s.map((x) => [x.pot_id, x.amount])), { livre: 100, poup: 40, inv: 20, barra: 40 });
});

test("nunca perde centavo", () => {
  const s = distribute(33.33, pots, "livre");
  assert.equal(sum(s), 33.33);
});

test("objetivo atingido não recebe; vai para gastos livres", () => {
  const s = distribute(200, pots.map((p) => (p.id === "barra" ? { ...p, balance: 130 } : p)), "livre");
  const m = Object.fromEntries(s.map((x) => [x.pot_id, x.amount]));
  assert.equal(m.barra, undefined);
  assert.equal(m.livre, 140);
  assert.equal(sum(s), 200);
});

test("objetivo recebe só o que falta", () => {
  const s = distribute(200, pots.map((p) => (p.id === "barra" ? { ...p, balance: 120 } : p)), "livre");
  const m = Object.fromEntries(s.map((x) => [x.pot_id, x.amount]));
  assert.equal(m.barra, 10);
  assert.equal(sum(s), 200);
});

test("fixo antes de percentual", () => {
  const s = distribute(150, [{ id: "f", alloc_type: "fixed", alloc_value: 50, kind: "poupanca", target_amount: null, balance: 0 }, { id: "livre", alloc_type: "percent", alloc_value: 100, kind: "livre", target_amount: null, balance: 0 }], "livre");
  assert.deepEqual(Object.fromEntries(s.map((x) => [x.pot_id, x.amount])), { f: 50, livre: 100 });
});

test("primeiro dia útil e dia 20", () => {
  assert.equal(firstBusinessDay(2027, 4), "2027-05-03"); // 1/5/2027 é sábado
  assert.equal(incomeDateInMonth({ rule: "day_of_month", day_of_month: 31 }, 2027, 1), "2027-02-28");
  const n = nextIncome(
    [
      { rule: "day_of_month", day_of_month: 20, amount: 200, name: "a" },
      { rule: "first_business_day", day_of_month: null, amount: 150, name: "b" },
    ],
    "2026-12-21",
  );
  assert.deepEqual(n, { date: "2027-01-01", amount: 150, name: "b" });
});
