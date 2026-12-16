export const MEAL_TYPES = [
  { value: "cafe", label: "Café da manhã" },
  { value: "almoco", label: "Almoço" },
  { value: "lanche", label: "Lanche" },
  { value: "jantar", label: "Jantar" },
  { value: "ceia", label: "Ceia" },
  { value: "outro", label: "Outro" },
] as const;
export type MealType = (typeof MEAL_TYPES)[number]["value"];
export const MEAL_LABEL = Object.fromEntries(MEAL_TYPES.map((m) => [m.value, m.label])) as Record<MealType, string>;

/** Refeição provável pela hora (São Paulo). */
export function mealByHour(h: number): MealType {
  if (h < 10) return "cafe";
  if (h < 15) return "almoco";
  if (h < 18) return "lanche";
  if (h < 22) return "jantar";
  return "ceia";
}
