/**
 * Metas nutricionais — ESTIMATIVAS, não prescrição.
 * Mifflin-St Jeor × fator de atividade = gasto diário estimado (TDEE).
 * Regra de saúde do app: meta padrão = manutenção ou leve superávit; nunca abaixo de TDEE − 300.
 */
export type Sex = "masculino" | "feminino";
export type Activity = "sedentario" | "leve" | "moderado" | "ativo" | "muito_ativo";

export const ACTIVITY: Record<Activity, { factor: number; label: string; hint: string }> = {
  sedentario: { factor: 1.2, label: "Sedentário", hint: "quase sempre sentado, sem treino" },
  leve: { factor: 1.375, label: "Leve", hint: "anda um pouco, treina 1–3×/semana" },
  moderado: { factor: 1.55, label: "Moderado", hint: "treina 3–5×/semana ou se mexe bastante" },
  ativo: { factor: 1.725, label: "Ativo", hint: "treina quase todo dia ou pratica esporte" },
  muito_ativo: { factor: 1.9, label: "Muito ativo", hint: "treino pesado diário + trabalho físico" },
};

export const FLOOR_OFFSET = -300;
export const MAX_OFFSET = 500;

export function bmr(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === "masculino" ? 5 : -161);
}

export function tdee(sex: Sex, weightKg: number, heightCm: number, age: number, activity: Activity): number {
  return bmr(sex, weightKg, heightCm, age) * ACTIVITY[activity].factor;
}

/** Valida o ajuste calórico escolhido. Retorna a mensagem explicando o porquê, se recusado. */
export function checkOffset(offset: number): { ok: true } | { ok: false; reason: string } {
  if (!Number.isFinite(offset)) return { ok: false, reason: "Valor inválido." };
  if (offset < FLOOR_OFFSET)
    return {
      ok: false,
      reason:
        "O app não aceita meta mais de 300 kcal abaixo do seu gasto estimado. Com 17 anos o corpo ainda está crescendo, e cortar mais que isso prejudica energia, humor, sono, desempenho no treino e o próprio crescimento. Para recompor (ganhar músculo e perder gordura), manutenção ou leve superávit com proteína adequada funcionam melhor.",
    };
  if (offset > MAX_OFFSET) return { ok: false, reason: "Acima de +500 kcal o ganho tende a ser mais gordura do que músculo. Use no máximo +500." };
  return { ok: true };
}

export type Targets = {
  tdee: number;
  kcal: { min: number; max: number; center: number };
  protein: { min: number; max: number };
};

const r10 = (v: number) => Math.round(v / 10) * 10;

/** Meta em FAIXA (±100 kcal) — flexível ao que é servido em casa. */
export function targets(p: { sex: Sex; weightKg: number; heightCm: number; age: number; activity: Activity; offset: number }): Targets {
  const t = tdee(p.sex, p.weightKg, p.heightCm, p.age, p.activity);
  const off = Math.max(FLOOR_OFFSET, Math.min(MAX_OFFSET, p.offset));
  const center = t + off;
  return {
    tdee: r10(t),
    kcal: { min: r10(center - 100), max: r10(center + 100), center: r10(center) },
    protein: { min: Math.round(p.weightKg * 1.6), max: Math.round(p.weightKg * 2.0) },
  };
}

/** Nutrientes de uma porção a partir dos valores por 100 g. */
export function portion(per100: { kcal: number | null; protein_g: number | null; carbs_g: number | null; fat_g: number | null }, grams: number) {
  const f = grams / 100;
  const r1 = (v: number | null) => Math.round((v ?? 0) * f * 10) / 10;
  return { kcal: r1(per100.kcal), protein_g: r1(per100.protein_g), carbs_g: r1(per100.carbs_g), fat_g: r1(per100.fat_g) };
}
