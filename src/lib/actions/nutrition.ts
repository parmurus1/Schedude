"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { todayISO } from "@/lib/dates";
import type { ActionResult } from "@/lib/data/types";
import { parseBRNumber } from "@/lib/format";
import { OFF_URL, isBarcode, parseOff, type OffFood } from "@/lib/nutrition/off";
import { checkOffset, portion } from "@/lib/nutrition/targets";

const MEAL = ["cafe", "almoco", "lanche", "jantar", "ceia", "outro"] as const;
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const grams = z.number().positive("Informe os gramas.").max(5000);
const photoPath = z.string().max(300).regex(/^[0-9a-f-]{36}\/[\w.-]+$/).nullable().optional();

function refresh() {
  revalidatePath("/", "layout");
}

// ---------------- Configurações de nutrição ----------------
export async function saveNutritionSettings(_p: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const offset = Math.round(parseBRNumber(fd.get("calorie_offset")));
  const check = checkOffset(offset);
  if (!check.ok) return { ok: false, error: check.reason };
  const protein = parseBRNumber(fd.get("protein_g_per_kg"));
  if (!(protein >= 1.6 && protein <= 2.0)) return { ok: false, error: "Proteína entre 1,6 e 2,0 g por kg." };
  const activity = z.enum(["sedentario", "leve", "moderado", "ativo", "muito_ativo"]).safeParse(fd.get("activity_level"));
  if (!activity.success) return { ok: false, error: "Escolha o nível de atividade." };
  const { supabase, userId } = await requireUser();
  const { error } = await supabase.from("profiles").update({ calorie_offset: offset, protein_g_per_kg: protein, activity_level: activity.data }).eq("user_id", userId);
  if (error) return { ok: false, error: "Não deu para salvar." };
  refresh();
  return { ok: true, message: "Metas atualizadas." };
}

// ---------------- Diário ----------------
const LogFood = z.object({
  kind: z.enum(["taco", "user"]),
  id: z.string().min(1),
  grams,
  meal_type: z.enum(MEAL),
  date: isoDate,
  photo_path: photoPath,
});

export async function logFood(input: z.input<typeof LogFood>): Promise<ActionResult> {
  const p = LogFood.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Confira os campos." };
  const v = p.data;
  const { supabase } = await requireUser();
  const food =
    v.kind === "taco"
      ? (await supabase.from("foods").select("id,name,kcal,protein_g,carbs_g,fat_g").eq("id", Number(v.id)).maybeSingle()).data
      : (await supabase.from("user_foods").select("id,name,kcal,protein_g,carbs_g,fat_g").eq("id", v.id).maybeSingle()).data;
  if (!food) return { ok: false, error: "Alimento não encontrado." };
  const n = portion(
    { kcal: Number(food.kcal ?? 0), protein_g: Number(food.protein_g ?? 0), carbs_g: Number(food.carbs_g ?? 0), fat_g: Number(food.fat_g ?? 0) },
    v.grams,
  );
  const { error } = await supabase.from("food_logs").insert({
    date: v.date,
    meal_type: v.meal_type,
    name: food.name,
    grams: v.grams,
    ...n,
    food_id: v.kind === "taco" ? Number(v.id) : null,
    user_food_id: v.kind === "user" ? v.id : null,
    photo_path: v.photo_path ?? null,
  });
  if (error) return { ok: false, error: "Não deu para registrar." };
  refresh();
  return { ok: true, message: `${food.name} · ${v.grams} g registrado.` };
}

type Item = { kind: "taco" | "user"; id: string; grams: number };
async function resolveItems(items: Item[]) {
  const { supabase } = await requireUser();
  const tacoIds = items.filter((i) => i.kind === "taco").map((i) => Number(i.id));
  const userIds = items.filter((i) => i.kind === "user").map((i) => i.id);
  const [{ data: t }, { data: u }] = await Promise.all([
    tacoIds.length ? supabase.from("foods").select("id,name,kcal,protein_g,carbs_g,fat_g").in("id", tacoIds) : Promise.resolve({ data: [] }),
    userIds.length ? supabase.from("user_foods").select("id,name,kcal,protein_g,carbs_g,fat_g").in("id", userIds) : Promise.resolve({ data: [] }),
  ]);
  const map = new Map<string, { name: string; kcal: number; protein_g: number; carbs_g: number; fat_g: number }>();
  for (const f of t ?? []) map.set(`taco:${f.id}`, { name: f.name, kcal: Number(f.kcal ?? 0), protein_g: Number(f.protein_g ?? 0), carbs_g: Number(f.carbs_g ?? 0), fat_g: Number(f.fat_g ?? 0) });
  for (const f of u ?? []) map.set(`user:${f.id}`, { name: f.name, kcal: Number(f.kcal), protein_g: Number(f.protein_g), carbs_g: Number(f.carbs_g), fat_g: Number(f.fat_g) });
  return items
    .map((i) => {
      const f = map.get(`${i.kind}:${i.id}`);
      return f ? { ...i, name: f.name, ...portion(f, i.grams) } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x != null);
}

const sum = (rows: { kcal: number; protein_g: number; carbs_g: number; fat_g: number }[]) => {
  const r1 = (v: number) => Math.round(v * 10) / 10;
  return {
    kcal: r1(rows.reduce((a, r) => a + r.kcal, 0)),
    protein_g: r1(rows.reduce((a, r) => a + r.protein_g, 0)),
    carbs_g: r1(rows.reduce((a, r) => a + r.carbs_g, 0)),
    fat_g: r1(rows.reduce((a, r) => a + r.fat_g, 0)),
  };
};

/** Registra um prato salvo. `factor` ajusta a porção (0,5 = metade; 1,5 = um e meio). */
export async function logSavedMeal(mealId: string, mealType: string, date: string, factor = 1, photo?: string | null): Promise<ActionResult> {
  if (!(factor > 0 && factor <= 5)) return { ok: false, error: "Porção inválida." };
  const mt = z.enum(MEAL).safeParse(mealType);
  if (!mt.success || !isoDate.safeParse(date).success) return { ok: false, error: "Confira a refeição e o dia." };
  const ph = photoPath.safeParse(photo ?? null);
  const { supabase } = await requireUser();
  const { data: meal } = await supabase.from("user_meals").select("*, user_meal_items(*)").eq("id", mealId).maybeSingle();
  if (!meal) return { ok: false, error: "Prato não encontrado." };
  const items = await resolveItems(
    meal.user_meal_items.map((i) => ({ kind: i.food_id != null ? ("taco" as const) : ("user" as const), id: String(i.food_id ?? i.user_food_id), grams: Number(i.grams) * factor })),
  );
  const tot = sum(items);
  const { error } = await supabase.from("food_logs").insert({
    date,
    meal_type: mt.data,
    name: factor === 1 ? meal.name : `${meal.name} (${String(factor).replace(".", ",")}×)`,
    grams: Math.round(items.reduce((a, i) => a + i.grams, 0)),
    ...tot,
    user_meal_id: meal.id,
    items: items.map((i) => ({ name: i.name, grams: i.grams, kcal: i.kcal, protein_g: i.protein_g })),
    photo_path: ph.success ? (ph.data ?? null) : null,
  });
  if (error) return { ok: false, error: "Não deu para registrar." };
  await supabase.from("user_meals").update({ use_count: meal.use_count + 1, last_used_at: new Date().toISOString() }).eq("id", meal.id);
  refresh();
  return { ok: true, message: `${meal.name} registrado.` };
}

const SaveMeal = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Dê um nome ao prato.").max(80),
  default_meal_type: z.enum(MEAL).nullable(),
  items: z.array(z.object({ kind: z.enum(["taco", "user"]), id: z.string().min(1), grams })).min(1, "Adicione pelo menos um alimento.").max(30),
  logNow: z.object({ date: isoDate, meal_type: z.enum(MEAL) }).nullable(),
});

/** Salva (ou atualiza) um prato montado — "o arroz, feijão e frango da mãe, com os gramas". */
export async function saveUserMeal(input: z.input<typeof SaveMeal>): Promise<ActionResult> {
  const p = SaveMeal.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Confira o prato." };
  const v = p.data;
  const { supabase, userId } = await requireUser();
  let mealId = v.id;
  if (mealId) {
    const { error } = await supabase.from("user_meals").update({ name: v.name, default_meal_type: v.default_meal_type }).eq("id", mealId);
    if (error) return { ok: false, error: "Não deu para salvar o prato." };
    await supabase.from("user_meal_items").delete().eq("meal_id", mealId);
  } else {
    const { data, error } = await supabase.from("user_meals").insert({ name: v.name, default_meal_type: v.default_meal_type }).select("id").single();
    if (error || !data) return { ok: false, error: "Não deu para salvar o prato." };
    mealId = data.id;
  }
  const { error: e2 } = await supabase.from("user_meal_items").insert(
    v.items.map((i, k) => ({
      user_id: userId,
      meal_id: mealId!,
      food_id: i.kind === "taco" ? Number(i.id) : null,
      user_food_id: i.kind === "user" ? i.id : null,
      grams: i.grams,
      position: k,
    })),
  );
  if (e2) return { ok: false, error: "Não deu para salvar os itens do prato." };
  if (v.logNow) return logSavedMeal(mealId!, v.logNow.meal_type, v.logNow.date, 1);
  refresh();
  return { ok: true, message: `Prato "${v.name}" salvo.` };
}

export async function deleteUserMeal(id: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("user_meals").delete().eq("id", id);
  if (error) return { ok: false, error: "Não deu para apagar." };
  refresh();
  return { ok: true, message: "Prato apagado." };
}

const Manual = z.object({
  name: z.string().trim().min(1, "Dê um nome.").max(120),
  meal_type: z.enum(MEAL),
  date: isoDate,
  kcal: z.number().min(0).max(5000),
  protein_g: z.number().min(0).max(500),
  carbs_g: z.number().min(0).max(1000),
  fat_g: z.number().min(0).max(500),
  photo_path: photoPath,
});

/** Lançamento manual (ou "só a foto", com valores zerados para completar depois). */
export async function logManual(input: z.input<typeof Manual>): Promise<ActionResult> {
  const p = Manual.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Confira os campos." };
  const { supabase } = await requireUser();
  const { error } = await supabase.from("food_logs").insert({ ...p.data, photo_path: p.data.photo_path ?? null });
  if (error) return { ok: false, error: "Não deu para registrar." };
  refresh();
  return { ok: true, message: "Registrado." };
}

export async function updateFoodLog(id: string, values: { grams?: number; kcal?: number; protein_g?: number; carbs_g?: number; fat_g?: number; name?: string }): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { data: log } = await supabase.from("food_logs").select("*").eq("id", id).maybeSingle();
  if (!log) return { ok: false, error: "Registro não encontrado." };
  let patch: { grams?: number; kcal?: number; protein_g?: number; carbs_g?: number; fat_g?: number; name?: string } = {};
  // Mudou só os gramas de um alimento simples → recalcula proporcionalmente.
  if (values.grams && log.grams && values.kcal == null && !log.items) {
    const f = values.grams / Number(log.grams);
    const r1 = (v: number) => Math.round(v * f * 10) / 10;
    patch = { grams: values.grams, kcal: r1(Number(log.kcal)), protein_g: r1(Number(log.protein_g)), carbs_g: r1(Number(log.carbs_g)), fat_g: r1(Number(log.fat_g)) };
  } else {
    for (const k of ["grams", "kcal", "protein_g", "carbs_g", "fat_g"] as const) {
      const x = values[k];
      if (x != null && Number.isFinite(x) && x >= 0) patch[k] = x;
    }
    if (values.name?.trim()) patch.name = values.name.trim().slice(0, 120);
  }
  const { error } = await supabase.from("food_logs").update(patch).eq("id", id);
  if (error) return { ok: false, error: "Não deu para atualizar." };
  refresh();
  return { ok: true, message: "Atualizado." };
}

export async function deleteFoodLog(id: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { data: log } = await supabase.from("food_logs").select("photo_path").eq("id", id).maybeSingle();
  const { error } = await supabase.from("food_logs").delete().eq("id", id);
  if (error) return { ok: false, error: "Não deu para apagar." };
  if (log?.photo_path) await supabase.storage.from("meal-photos").remove([log.photo_path]);
  refresh();
  return { ok: true, message: "Registro apagado." };
}

// ---------------- Alimentos próprios + código de barras ----------------
export async function lookupBarcode(code: string): Promise<{ ok: true; food: OffFood; saved: { id: string } | null } | { ok: false; error: string }> {
  const c = code.replace(/\D/g, "");
  if (!isBarcode(c)) return { ok: false, error: "Código inválido: precisa ter de 8 a 14 números." };
  const { supabase } = await requireUser();
  const { data: mine } = await supabase.from("user_foods").select("*").eq("barcode", c).maybeSingle();
  if (mine)
    return {
      ok: true,
      saved: { id: mine.id },
      food: { barcode: c, name: mine.name, brand: mine.brand, kcal: Number(mine.kcal), protein_g: Number(mine.protein_g), carbs_g: Number(mine.carbs_g), fat_g: Number(mine.fat_g), fiber_g: mine.fiber_g == null ? null : Number(mine.fiber_g), serving_g: mine.serving_g == null ? null : Number(mine.serving_g) },
    };
  try {
    const res = await fetch(OFF_URL(c), { headers: { "User-Agent": "JarvisPWA/1.0 (uso pessoal)" }, signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!res.ok) return { ok: false, error: "Produto não encontrado no Open Food Facts. Cadastre os valores da embalagem à mão." };
    const food = parseOff(c, await res.json());
    if (!food) return { ok: false, error: "Produto não encontrado no Open Food Facts. Cadastre os valores da embalagem à mão." };
    return { ok: true, food, saved: null };
  } catch {
    return { ok: false, error: "Sem conexão com o Open Food Facts agora. Dá para cadastrar os valores da embalagem à mão." };
  }
}

const UserFood = z.object({
  name: z.string().trim().min(1, "Dê um nome ao alimento.").max(120),
  brand: z.string().trim().max(80).nullable(),
  barcode: z.string().regex(/^\d{8,14}$/).nullable(),
  source: z.enum(["manual", "openfoodfacts"]),
  kcal: z.number().min(0).max(1000),
  protein_g: z.number().min(0).max(100),
  carbs_g: z.number().min(0).max(100),
  fat_g: z.number().min(0).max(100),
  fiber_g: z.number().min(0).max(100).nullable(),
  serving_g: z.number().positive().max(2000).nullable(),
});

/** Salva um alimento próprio (valores por 100 g). Retorna o id para registrar em seguida. */
export async function saveUserFood(input: z.input<typeof UserFood>): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const p = UserFood.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Confira os valores por 100 g." };
  const { supabase } = await requireUser();
  const q = p.data.barcode
    ? supabase.from("user_foods").upsert(p.data, { onConflict: "user_id,barcode" }).select("id").single()
    : supabase.from("user_foods").insert(p.data).select("id").single();
  const { data, error } = await q;
  if (error || !data) return { ok: false, error: "Não deu para salvar o alimento." };
  return { ok: true, id: data.id };
}

export async function searchFoods(q: string) {
  const query = q.trim();
  if (query.length < 2) return [];
  const { supabase } = await requireUser();
  const { data } = await supabase.rpc("search_foods", { q: query, lim: 20 });
  return (data ?? []).map((r) => ({
    kind: r.kind as "taco" | "user",
    id: r.id,
    name: r.name,
    detail: r.detail,
    kcal: Number(r.kcal ?? 0),
    protein_g: Number(r.protein_g ?? 0),
    carbs_g: Number(r.carbs_g ?? 0),
    fat_g: Number(r.fat_g ?? 0),
    serving_g: r.serving_g == null ? null : Number(r.serving_g),
  }));
}

// ---------------- Medidas (tudo opcional) ----------------
export async function saveMeasurement(_p: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const val = (k: string) => {
    const x = parseBRNumber(fd.get(k));
    return Number.isFinite(x) && x > 0 ? x : null;
  };
  const date = String(fd.get("date") || todayISO());
  if (!isoDate.safeParse(date).success) return { ok: false, error: "Data inválida." };
  const row = {
    date,
    weight_kg: val("weight_kg"),
    waist_cm: val("waist_cm"),
    chest_cm: val("chest_cm"),
    arm_cm: val("arm_cm"),
    thigh_cm: val("thigh_cm"),
    notes: String(fd.get("notes") ?? "").trim().slice(0, 500) || null,
    photo_path: photoPath.safeParse(fd.get("photo_path") || null).data ?? null,
  };
  if (row.weight_kg != null && (row.weight_kg < 30 || row.weight_kg > 200)) return { ok: false, error: "Peso fora do esperado (kg)." };
  if (!row.weight_kg && !row.waist_cm && !row.chest_cm && !row.arm_cm && !row.thigh_cm && !row.photo_path && !row.notes)
    return { ok: false, error: "Preencha pelo menos uma medida ou uma foto." };
  const { supabase, userId } = await requireUser();
  const { data: existing } = await supabase.from("body_measurements").select("photo_path").eq("date", date).maybeSingle();
  const { error } = await supabase
    .from("body_measurements")
    .upsert({ ...row, user_id: userId, photo_path: row.photo_path ?? existing?.photo_path ?? null }, { onConflict: "user_id,date" });
  if (error) return { ok: false, error: "Não deu para salvar." };
  refresh();
  return { ok: true, message: "Registro salvo." };
}

export async function deleteMeasurement(id: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const { data: m } = await supabase.from("body_measurements").select("photo_path").eq("id", id).maybeSingle();
  const { error } = await supabase.from("body_measurements").delete().eq("id", id);
  if (error) return { ok: false, error: "Não deu para apagar." };
  if (m?.photo_path) await supabase.storage.from("progress-photos").remove([m.photo_path]);
  refresh();
  return { ok: true, message: "Registro apagado." };
}
