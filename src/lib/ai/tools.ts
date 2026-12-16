/**
 * Ferramentas que a IA pode PROPOR no chat. Todas viram um cartão de confirmação;
 * nada é gravado sem o usuário confirmar.
 */
import { z } from "zod";
import type { ProposedAction } from "./types.ts";

export type ToolDef = { name: ProposedAction["type"]; description: string; parameters: Record<string, unknown> };

export const TOOLS: ToolDef[] = [
  {
    name: "create_task",
    description: "Propõe criar uma tarefa. Use quando o usuário pedir para lembrar/anotar algo a fazer.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string", description: "Título curto da tarefa, em português." },
        due_date: { type: "string", description: "Data no formato AAAA-MM-DD, se o usuário disse quando. Omitir se não disse." },
        priority: { type: "integer", description: "1 = alta, 2 = normal, 3 = baixa. Padrão 2." },
      },
      required: ["title"],
    },
  },
  {
    name: "log_expense",
    description: "Propõe registrar um gasto que o usuário contou que fez (sai do pote de gastos livres).",
    parameters: {
      type: "object",
      properties: {
        amount: { type: "number", description: "Valor em reais, positivo." },
        description: { type: "string", description: "Com o quê foi o gasto." },
        category: { type: "string", description: "Nome da categoria mais próxima, se houver uma óbvia." },
      },
      required: ["amount"],
    },
  },
  {
    name: "log_workout",
    description: "Propõe registrar uma atividade física que o usuário contou que fez (ex.: futebol, caminhada, treino fora do plano).",
    parameters: {
      type: "object",
      properties: {
        date: { type: "string", description: "Data AAAA-MM-DD. Padrão: hoje." },
        duration_min: { type: "integer", description: "Duração em minutos, se informada." },
        notes: { type: "string", description: "O que foi feito." },
      },
      required: ["notes"],
    },
  },
];

const iso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Schemas = {
  create_task: z.object({ title: z.string().trim().min(1).max(200), due_date: iso.nullish().transform((v) => v ?? null), priority: z.coerce.number().int().min(1).max(3).default(2) }),
  log_expense: z.object({ amount: z.coerce.number().positive().max(100000), description: z.string().trim().max(120).nullish().transform((v) => v || null), category: z.string().trim().max(60).nullish().transform((v) => v || null) }),
  log_workout: z.object({ date: iso.nullish(), duration_min: z.coerce.number().int().min(1).max(300).nullish().transform((v) => v ?? null), notes: z.string().trim().min(1).max(500) }),
};

/** Valida o que a IA mandou. Argumento inválido = nenhuma ação proposta. */
export function toAction(name: string, rawArgs: unknown, today: string): ProposedAction | null {
  let args = rawArgs;
  if (typeof args === "string") {
    try {
      args = JSON.parse(args);
    } catch {
      return null;
    }
  }
  if (name === "create_task") {
    const p = Schemas.create_task.safeParse(args);
    return p.success ? { type: "create_task", args: { ...p.data, priority: p.data.priority as 1 | 2 | 3 } } : null;
  }
  if (name === "log_expense") {
    const p = Schemas.log_expense.safeParse(args);
    return p.success ? { type: "log_expense", args: p.data } : null;
  }
  if (name === "log_workout") {
    const p = Schemas.log_workout.safeParse(args);
    return p.success ? { type: "log_workout", args: { date: p.data.date ?? today, duration_min: p.data.duration_min, notes: p.data.notes } } : null;
  }
  return null;
}

export function describeAction(a: ProposedAction): string {
  const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
  if (a.type === "create_task") return `Criar tarefa “${a.args.title}”${a.args.due_date ? ` para ${a.args.due_date.split("-").reverse().join("/")}` : ""}`;
  if (a.type === "log_expense") return `Registrar gasto de ${brl(a.args.amount)}${a.args.description ? ` (${a.args.description})` : ""}${a.args.category ? ` em ${a.args.category}` : ""}`;
  return `Registrar atividade: ${a.args.notes}${a.args.duration_min ? `, ${a.args.duration_min} min` : ""}`;
}
