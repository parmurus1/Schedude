import { test } from "node:test";
import assert from "node:assert/strict";
import { isBarcode, parseOff } from "./off.ts";

const fixture = {
  status: 1,
  product: {
    product_name: "Biscoito Recheado Chocolate",
    product_name_pt: "Biscoito recheado sabor chocolate",
    brands: "Marca X, Grupo Y",
    serving_quantity: "30",
    nutriments: { "energy-kcal_100g": 480, proteins_100g: 5.2, carbohydrates_100g: 68, fat_100g: "20,5", fiber_100g: 2.1 },
  },
};

test("Open Food Facts: converte produto por 100 g", () => {
  const f = parseOff("7891000100103", fixture)!;
  assert.equal(f.name, "Biscoito recheado sabor chocolate");
  assert.equal(f.brand, "Marca X");
  assert.equal(f.kcal, 480);
  assert.equal(f.fat_g, 20.5);
  assert.equal(f.serving_g, 30);
});

test("Open Food Facts: kJ vira kcal; produto inexistente vira null", () => {
  const f = parseOff("12345678", { status: 1, product: { product_name: "Suco", nutriments: { energy_100g: 184 } } })!;
  assert.equal(f.kcal, 44);
  assert.equal(parseOff("12345678", { status: 0 }), null);
  assert.equal(isBarcode("789100010010"), true);
  assert.equal(isBarcode("abc"), false);
});
