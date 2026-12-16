import { test } from "node:test";
import assert from "node:assert/strict";
import { inWindow, joinNames } from "./schedule.ts";

test("janela de envio", () => {
  assert.equal(inWindow("20:29", "20:30", 3), false);
  assert.equal(inWindow("20:30", "20:30", 3), true);
  assert.equal(inWindow("23:29", "20:30", 3), true);
  assert.equal(inWindow("23:30", "20:30", 3), false);
});

test("lista de nomes em português", () => {
  assert.equal(joinNames(["Leitura"]), "leitura");
  assert.equal(joinNames(["Leitura", "Dormir cedo", "Treino"]), "leitura, dormir cedo e treino");
});
