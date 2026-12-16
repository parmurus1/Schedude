import { test } from "node:test";
import assert from "node:assert/strict";
import { anthropic, gemini, openai, parseMealEstimate } from "./adapters.ts";
import { describeAction, toAction } from "./tools.ts";

const today = "2026-12-16";

test("Anthropic: tool_use vira ação proposta validada", () => {
  const r = anthropic.parse({ content: [{ type: "text", text: "Posso anotar?" }, { type: "tool_use", name: "log_expense", input: { amount: 12.5, description: "lanche" } }] }, today);
  assert.equal(r.text, "Posso anotar?");
  assert.deepEqual(r.action, { type: "log_expense", args: { amount: 12.5, description: "lanche", category: null } });
  const req = anthropic.chat("m", "k", "sys", [{ role: "user", content: "oi" }]) as { headers: Record<string, string>; body: { tools: unknown[] } };
  assert.equal(req.headers["x-api-key"], "k");
  assert.equal(req.body.tools.length, 3);
});

test("OpenAI: tool_calls com argumentos em string", () => {
  const r = openai.parse({ choices: [{ message: { content: null, tool_calls: [{ function: { name: "create_task", arguments: '{"title":"Estudar","due_date":"2026-12-18"}' } }] } }] }, today);
  assert.deepEqual(r.action, { type: "create_task", args: { title: "Estudar", due_date: "2026-12-18", priority: 2 } });
});

test("Gemini: functionCall e texto", () => {
  const r = gemini.parse({ candidates: [{ content: { parts: [{ text: "Bora!" }, { functionCall: { name: "log_workout", args: { notes: "futebol", duration_min: 60 } } }] } }] }, today);
  assert.equal(r.text, "Bora!");
  assert.deepEqual(r.action, { type: "log_workout", args: { date: today, duration_min: 60, notes: "futebol" } });
});

test("argumento inválido não vira ação", () => {
  assert.equal(toAction("log_expense", { amount: -5 }, today), null);
  assert.equal(toAction("apagar_tudo", {}, today), null);
  assert.match(describeAction({ type: "log_expense", args: { amount: 10, description: null, category: null } }), /R\$\s?10,00/);
});

test("estimativa de prato: JSON dentro de cerca de código", () => {
  const e = parseMealEstimate('```json\n{"name":"Prato feito","items":[{"name":"Arroz","grams":150,"kcal":190,"protein_g":4,"carbs_g":42,"fat_g":0.3}],"confidence":"media"}\n```');
  assert.equal(e?.items[0].grams, 150);
  assert.equal(parseMealEstimate("não sei"), null);
});
