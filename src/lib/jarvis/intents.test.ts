import { test } from "node:test";
import assert from "node:assert/strict";
import { matchIntent } from "./intents.ts";

test("perguntas fixas em linguagem natural", () => {
  assert.equal(matchIntent("Quanto posso gastar hoje?"), "gastar");
  assert.equal(matchIntent("qual meu treino"), "treino");
  assert.equal(matchIntent("Como foi minha semana?"), "semana");
  assert.equal(matchIntent("como foi meu dia"), "revisao");
  assert.equal(matchIntent("bom dia jarvis"), "briefing");
  assert.equal(matchIntent("me conta uma piada"), null);
});

test("comandos simples viram ação para confirmar", async () => {
  const { parseCommand } = await import("./intents.ts");
  const T = "2026-12-16";
  assert.deepEqual(parseCommand("gastei 12,50 no lanche", T), { type: "log_expense", args: { amount: 12.5, description: "Lanche", category: null } });
  assert.deepEqual(parseCommand("Paguei R$ 30 com cinema", T), { type: "log_expense", args: { amount: 30, description: "Cinema", category: null } });
  assert.deepEqual(parseCommand("lembrar de estudar inglês amanhã", T), { type: "create_task", args: { title: "Estudar inglês", due_date: "2026-12-17", priority: 2 } });
  assert.deepEqual(parseCommand("tarefa: arrumar o quarto", T), { type: "create_task", args: { title: "Arrumar o quarto", due_date: null, priority: 2 } });
  assert.deepEqual(parseCommand("joguei bola 60 min ontem", T), { type: "log_workout", args: { date: "2026-12-15", duration_min: 60, notes: "Joguei bola" } });
  assert.equal(parseCommand("corri bastante", T), null);
  assert.equal(parseCommand("gastei muito", T), null);
  assert.equal(parseCommand("quanto posso gastar?", T), null);
});
