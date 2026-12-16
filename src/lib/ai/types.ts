export type ProviderKind = "none" | "gemini" | "anthropic" | "openai";

export const DEFAULT_MODELS: Record<Exclude<ProviderKind, "none">, string> = {
  gemini: "gemini-2.5-flash",
  anthropic: "claude-haiku-5-5",
  openai: "gpt-4o-mini",
};

export const PROVIDER_LABEL: Record<ProviderKind, string> = {
  none: "Sem IA (padrão)",
  gemini: "Google Gemini",
  anthropic: "Anthropic Claude",
  openai: "OpenAI",
};

export type ChatTurn = { role: "user" | "assistant"; content: string };

/** Ação proposta pela IA. NUNCA é executada sem o usuário tocar em "Confirmar". */
export type ProposedAction =
  | { type: "create_task"; args: { title: string; due_date: string | null; priority: 1 | 2 | 3 } }
  | { type: "log_expense"; args: { amount: number; description: string | null; category: string | null } }
  | { type: "log_workout"; args: { date: string; duration_min: number | null; notes: string } };

export type ChatResult = { text: string; action: ProposedAction | null };

export type MealEstimate = {
  name: string;
  items: { name: string; grams: number; kcal: number; protein_g: number; carbs_g: number; fat_g: number }[];
  confidence: "baixa" | "media" | "alta";
};

export type ImageInput = { base64: string; mime: string };

export interface AIProvider {
  kind: ProviderKind;
  estimateMealFromPhoto(image: ImageInput): Promise<MealEstimate>;
  chat(history: ChatTurn[], context: string): Promise<ChatResult>;
  weeklyNarrative(facts: string): Promise<string>;
}
