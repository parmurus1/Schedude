import "server-only";
import { anthropic, gemini, openai, parseMealEstimate, type HttpRequest } from "./adapters";
import { DEFAULT_MODELS, type AIProvider, type ChatResult, type ProviderKind } from "./types";

/** Regras que valem para QUALQUER IA plugada no app (vão em todo prompt de sistema). */
export const HEALTH_RULES = `Regras inegociáveis:
- O usuário tem 17 anos. Nunca sugira déficit calórico agressivo; o padrão é manutenção ou leve superávit, proteína 1,6–2,0 g/kg. Nunca abaixo do gasto estimado − 300 kcal.
- O placar não é o peso: valorize força, constância, sono e energia. Não comente peso nem aparência.
- Zero linguagem de culpa ou punição (nada de "você estourou", "falhou", "preguiça").
- Números de nutrição são estimativas, não prescrição; sugira validar com médico ou nutricionista quando for o caso. Quem cozinha em casa são os pais: seja flexível ao que é servido.
- Responda em português do Brasil, curto e direto, como um assistente pessoal parceiro.`;

const CHAT_SYSTEM = (context: string, today: string) => `Você é o Jarvis, assistente pessoal de organização de um adolescente brasileiro (fuso America/Sao_Paulo). Hoje é ${today}.
${HEALTH_RULES}
- Você pode PROPOR ações com as ferramentas (criar tarefa, registrar gasto, registrar atividade). Elas só acontecem se o usuário confirmar no app; diga isso de forma natural.
- Use os dados abaixo para responder; não invente números.

Dados atuais do usuário:
${context}`;

const MEAL_SYSTEM = `Você estima a composição de um prato de comida brasileira a partir de uma foto. ${HEALTH_RULES}
Responda SOMENTE com JSON no formato:
{"name": "nome curto do prato", "items": [{"name": "alimento", "grams": 0, "kcal": 0, "protein_g": 0, "carbs_g": 0, "fat_g": 0}], "confidence": "baixa|media|alta"}
Use porções caseiras realistas e valores próximos da tabela TACO. Se não for comida, devolva items vazio.`;

const NARRATIVE_SYSTEM = `Você escreve um parágrafo curto (máx. 90 palavras) de leitura da semana para um adolescente, a partir de números reais. ${HEALTH_RULES}
Comece pelo que funcionou, cite números reais, termine com UMA sugestão prática para a próxima semana. Sem listas, sem emojis.`;

async function call(req: HttpRequest): Promise<unknown> {
  const res = await fetch(req.url, { method: "POST", headers: req.headers, body: JSON.stringify(req.body), signal: AbortSignal.timeout(45_000), cache: "no-store" });
  const keyRefused = "A chave de IA foi recusada. Confira em Configurações.";
  if (res.status === 401 || res.status === 403) throw new Error(keyRefused);
  // O Gemini responde 400 (API_KEY_INVALID) para chave errada.
  if (res.status === 400 && /api[_ ]?key/i.test(await res.text().catch(() => ""))) throw new Error(keyRefused);
  if (res.status === 429) throw new Error("Limite do provedor de IA atingido. Tente mais tarde.");
  if (!res.ok) throw new Error(`O provedor de IA respondeu com erro (${res.status}).`);
  return res.json();
}

/** Sem IA: o app funciona inteiro com respostas calculadas (ver lib/jarvis/answers). */
export const noneProvider: AIProvider = {
  kind: "none",
  async estimateMealFromPhoto() {
    throw new Error("Estimar pela foto precisa de uma IA configurada (opcional).");
  },
  async chat(): Promise<ChatResult> {
    return { text: "", action: null };
  },
  async weeklyNarrative(facts: string) {
    return facts;
  },
};

export function makeProvider(kind: ProviderKind, key: string | null, model: string | null, today: string): AIProvider {
  if (kind === "none" || !key) return noneProvider;
  const m = model?.trim() || DEFAULT_MODELS[kind];
  const a = kind === "anthropic" ? anthropic : kind === "openai" ? openai : gemini;
  return {
    kind,
    async chat(history, context) {
      return a.parse(await call(a.chat(m, key, CHAT_SYSTEM(context, today), history.slice(-16))), today);
    },
    async estimateMealFromPhoto(image) {
      const r = a.parse(await call(a.vision(m, key, MEAL_SYSTEM, "Estime este prato.", image)), today);
      const est = parseMealEstimate(r.text);
      if (!est) throw new Error("A IA não conseguiu estimar este prato. Preencha à mão.");
      return est;
    },
    async weeklyNarrative(facts) {
      const r = a.parse(await call(a.text(m, key, NARRATIVE_SYSTEM, facts)), today);
      if (!r.text) throw new Error("A IA não devolveu texto.");
      return r.text;
    },
  };
}
