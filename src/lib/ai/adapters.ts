/**
 * Montagem de requisições e leitura de respostas de cada provedor (puro, testável).
 * Chamadas via fetch, sem SDK: menos dependências e nada vai para o bundle do cliente.
 */
import { z } from "zod";
import { TOOLS, toAction } from "./tools.ts";
import type { ChatResult, ChatTurn, ImageInput, MealEstimate } from "./types.ts";

export type HttpRequest = { url: string; headers: Record<string, string>; body: unknown };

// ---------------- Anthropic (Messages API) ----------------
export const anthropic = {
  chat(model: string, key: string, system: string, history: ChatTurn[]): HttpRequest {
    return {
      url: "https://api.anthropic.com/v1/messages",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: {
        model,
        max_tokens: 1024,
        system,
        messages: history.map((m) => ({ role: m.role, content: m.content })),
        tools: TOOLS.map((t) => ({ name: t.name, description: t.description, input_schema: t.parameters })),
      },
    };
  },
  vision(model: string, key: string, system: string, prompt: string, image: ImageInput): HttpRequest {
    return {
      url: "https://api.anthropic.com/v1/messages",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: {
        model,
        max_tokens: 1024,
        system,
        messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: image.mime, data: image.base64 } }, { type: "text", text: prompt }] }],
      },
    };
  },
  text(model: string, key: string, system: string, prompt: string): HttpRequest {
    return {
      url: "https://api.anthropic.com/v1/messages",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: { model, max_tokens: 700, system, messages: [{ role: "user", content: prompt }] },
    };
  },
  parse(json: unknown, today: string): ChatResult {
    const j = json as { content?: { type: string; text?: string; name?: string; input?: unknown }[] };
    const blocks = j.content ?? [];
    const text = blocks.filter((b) => b.type === "text").map((b) => b.text ?? "").join("\n").trim();
    const tool = blocks.find((b) => b.type === "tool_use");
    return { text, action: tool?.name ? toAction(tool.name, tool.input, today) : null };
  },
};

// ---------------- OpenAI (Chat Completions) ----------------
export const openai = {
  chat(model: string, key: string, system: string, history: ChatTurn[]): HttpRequest {
    return {
      url: "https://api.openai.com/v1/chat/completions",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: {
        model,
        messages: [{ role: "system", content: system }, ...history],
        tools: TOOLS.map((t) => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.parameters } })),
      },
    };
  },
  vision(model: string, key: string, system: string, prompt: string, image: ImageInput): HttpRequest {
    return {
      url: "https://api.openai.com/v1/chat/completions",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: {
        model,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: [{ type: "text", text: prompt }, { type: "image_url", image_url: { url: `data:${image.mime};base64,${image.base64}` } }] },
        ],
      },
    };
  },
  text(model: string, key: string, system: string, prompt: string): HttpRequest {
    return {
      url: "https://api.openai.com/v1/chat/completions",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: { model, messages: [{ role: "system", content: system }, { role: "user", content: prompt }] },
    };
  },
  parse(json: unknown, today: string): ChatResult {
    const msg = (json as { choices?: { message?: { content?: string | null; tool_calls?: { function?: { name?: string; arguments?: string } }[] } }[] }).choices?.[0]?.message;
    const call = msg?.tool_calls?.[0]?.function;
    return { text: (msg?.content ?? "").trim(), action: call?.name ? toAction(call.name, call.arguments, today) : null };
  },
};

// ---------------- Google Gemini (generateContent) ----------------
const geminiUrl = (model: string) => `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
export const gemini = {
  chat(model: string, key: string, system: string, history: ChatTurn[]): HttpRequest {
    return {
      url: geminiUrl(model),
      headers: { "x-goog-api-key": key, "content-type": "application/json" },
      body: {
        systemInstruction: { parts: [{ text: system }] },
        contents: history.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
        tools: [{ functionDeclarations: TOOLS.map((t) => ({ name: t.name, description: t.description, parameters: t.parameters })) }],
      },
    };
  },
  vision(model: string, key: string, system: string, prompt: string, image: ImageInput): HttpRequest {
    return {
      url: geminiUrl(model),
      headers: { "x-goog-api-key": key, "content-type": "application/json" },
      body: {
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ inline_data: { mime_type: image.mime, data: image.base64 } }, { text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" },
      },
    };
  },
  text(model: string, key: string, system: string, prompt: string): HttpRequest {
    return {
      url: geminiUrl(model),
      headers: { "x-goog-api-key": key, "content-type": "application/json" },
      body: { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: prompt }] }] },
    };
  },
  parse(json: unknown, today: string): ChatResult {
    const parts = (json as { candidates?: { content?: { parts?: { text?: string; functionCall?: { name?: string; args?: unknown } }[] } }[] }).candidates?.[0]?.content?.parts ?? [];
    const text = parts.map((p) => p.text ?? "").join("").trim();
    const call = parts.find((p) => p.functionCall)?.functionCall;
    return { text, action: call?.name ? toAction(call.name, call.args, today) : null };
  },
};

// ---------------- Estimativa de prato (JSON) ----------------
const n = z.coerce.number().min(0).max(5000);
const MealSchema = z.object({
  name: z.string().trim().min(1).max(120),
  items: z.array(z.object({ name: z.string().trim().min(1).max(120), grams: n, kcal: n, protein_g: n, carbs_g: n, fat_g: n })).min(1).max(15),
  confidence: z.enum(["baixa", "media", "alta"]).catch("baixa"),
});

/** Extrai o JSON da resposta (tolera ```json ... ```). Inválido → null. */
export function parseMealEstimate(text: string): MealEstimate | null {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const p = MealSchema.safeParse(JSON.parse(m[0]));
    return p.success ? p.data : null;
  } catch {
    return null;
  }
}
