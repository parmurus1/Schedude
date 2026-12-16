import type { ProposedAction } from "../ai/types.ts";
/** Perguntas fixas que o Jarvis responde sem IA (calculadas com os seus dados). */
export type Intent = "briefing" | "revisao" | "semana" | "gastar" | "treino";

export const QUICK_QUESTIONS: { intent: Intent; label: string }[] = [
  { intent: "briefing", label: "Briefing da manhã" },
  { intent: "revisao", label: "Revisão da noite" },
  { intent: "semana", label: "Como foi minha semana?" },
  { intent: "gastar", label: "Quanto posso gastar hoje?" },
  { intent: "treino", label: "Qual meu treino?" },
];

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function matchIntent(text: string): Intent | null {
  const t = norm(text);
  if (/\b(gast|gastar|dinheiro|grana|posso comprar|saldo|sobra)/.test(t)) return "gastar";
  if (/\b(treino|treinar|exercicio|malhar|academia)/.test(t)) return "treino";
  if (/\bsemana\b/.test(t)) return "semana";
  if (/\b(revisao|como foi (o )?(meu )?dia|fim do dia|noite)\b/.test(t)) return "revisao";
  if (/\b(briefing|bom dia|o que tem hoje|agenda|hoje)\b/.test(t)) return "briefing";
  return null;
}

// ---------- Comandos simples sem IA ----------
// "gastei 12,50 no lanche", "lembrar de estudar amanhã", "joguei bola 60 min".
// Viram um cartão de confirmação, igual ao que a IA propõe.

function plusDays(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function parseCommand(text: string, today: string): ProposedAction | null {
  const raw = text.trim().replace(/\s+/g, " ");
  const t = norm(raw);

  const spent = /^(gastei|paguei|comprei)\b/.exec(t);
  if (spent) {
    const m = /(?:r\$\s*)?(\d{1,5}(?:[.,]\d{1,2})?)(?:\s*(?:reais|conto|pila))?/.exec(t.slice(spent[0].length));
    if (!m) return null;
    const amount = Number(m[1].replace(",", "."));
    if (!(amount > 0)) return null;
    const rest = raw.slice(spent[0].length).replace(/r\$\s*/i, "").replace(m[1], "").replace(/\b(reais|conto|pila)\b/i, "");
    const desc = rest.replace(/^\s*(com|no|na|em|de|num|numa|pra|para)\s+/i, "").replace(/^\s*(com|no|na|em|de|num|numa)\s+/i, "").trim();
    return { type: "log_expense", args: { amount, description: desc ? cap(desc).slice(0, 120) : null, category: null } };
  }

  const task = /^(me lembr[ae]r?|lembr[ae]r?|anot[ae]r?|nova tarefa|criar tarefa|tarefa)\b(?:\s*:)?(?:\s+(?:de|que|para|pra))?\s+/.exec(t);
  if (task) {
    let title = raw.slice(task[0].length).trim();
    let due: string | null = null;
    const tn = norm(title);
    if (/\b(amanha)\b/.test(tn)) due = plusDays(today, 1);
    else if (/\b(hoje)\b/.test(tn)) due = today;
    title = title.replace(/(^|\s)(amanh[ãa]|hoje)(?=[\s.,!?]|$)/iu, " ").replace(/\s+/g, " ").trim();
    if (!title) return null;
    return { type: "create_task", args: { title: cap(title).slice(0, 200), due_date: due, priority: 2 } };
  }

  if (/^(joguei|corri|caminhei|pedalei|nadei|fiz|treinei|andei)\b/.test(t)) {
    const d = /(\d{1,3})\s*(min|minutos?|h|horas?)\b/.exec(t);
    if (!d) return null;
    const n = Number(d[1]);
    const minutes = d[2].startsWith("h") ? n * 60 : n;
    if (minutes < 1 || minutes > 300) return null;
    const notes = raw.replace(new RegExp(`\\s*(por\\s+)?${d[1]}\\s*${d[2]}`, "i"), "").replace(/\bontem\b/i, "").trim();
    const date = /\bontem\b/.test(t) ? plusDays(today, -1) : today;
    return { type: "log_workout", args: { date, duration_min: minutes, notes: cap(notes).slice(0, 500) } };
  }
  return null;
}
