import "server-only";
import { morningBriefing } from "@/lib/briefing";
import { requireUser } from "@/lib/auth/session";
import { WEEKDAYS_SHORT, addDaysISO, fmtShortDay, weekdayOf } from "@/lib/dates";
import { getActivePlan } from "@/lib/data/physical";
import { getTodayContext, type TodayContext } from "@/lib/data/today";
import { brl } from "@/lib/format";
import { collectWeek, mondayOf } from "@/lib/report/collect";
import { buildNarrative } from "@/lib/report/narrative";
import { estimateMinutes } from "@/lib/training/generator";
import { EXERCISE_BY_SLUG } from "@/lib/training/library";
import type { Intent } from "./intents";

/** Respostas calculadas (sem IA), sempre com números reais e sem culpa. */
export async function answer(intent: Intent, today: string, ctx?: TodayContext): Promise<string> {
  const c = ctx ?? (await getTodayContext(today));
  switch (intent) {
    case "briefing":
      return morningBriefing(c).map((l) => `• ${l.text}`).join("\n");
    case "revisao":
      return eveningReview(c);
    case "gastar":
      return spend(c);
    case "treino":
      return training(today, c);
    case "semana": {
      const { supabase, userId } = await requireUser();
      const week = mondayOf(today);
      const d = await collectWeek(supabase, userId, week, today);
      const n = buildNarrative(d);
      return [`${n.headline} (${fmtShortDay(week)} a ${fmtShortDay(addDaysISO(week, 6))}).`, ...n.worked.map((w) => `✓ ${w}`), ...n.numbers, n.next].join("\n");
    }
  }
}

function eveningReview(c: TodayContext): string {
  const tasks = c.tasks;
  const done = tasks.filter((t) => t.status === "done");
  const open = tasks.filter((t) => t.status === "open");
  const habitsDone = c.habitsToday.filter((h) => h.status);
  const habitsOpen = c.habitsToday.filter((h) => !h.status);
  const winsSet = c.wins.filter((w) => w.text.trim());
  const winsDone = winsSet.filter((w) => w.done);
  const lines: string[] = [];
  const good: string[] = [];
  if (winsDone.length) good.push(`${winsDone.length} de ${winsSet.length} vitórias do dia`);
  if (done.length) good.push(`${done.length} ${done.length === 1 ? "tarefa feita" : "tarefas feitas"}`);
  if (habitsDone.length) good.push(`${habitsDone.length} de ${c.habitsToday.length} hábitos`);
  if (c.training.doneToday) good.push("treino feito");
  lines.push(good.length ? `Hoje rolou: ${good.join(", ")}.` : "Dia mais leve hoje — acontece, e amanhã é outro dia.");
  if (habitsOpen.length) lines.push(`Ainda dá tempo: ${habitsOpen.map((h) => h.name.toLowerCase()).join(", ")}.`);
  if (open.length) lines.push(`${open.length === 1 ? "1 tarefa ficou" : `${open.length} tarefas ficaram`} em aberto: dá para puxar para amanhã sem drama.`);
  lines.push("Antes de dormir: que tal anotar no diário como foi o dia, humor e energia? E escolher as 3 vitórias de amanhã.");
  return lines.join("\n");
}

function spend(c: TodayContext): string {
  const m = c.money;
  if (m.freeBalance == null) return "Ainda não há pote de gastos livres configurado. Veja em Financeiro.";
  if (m.freeBalance <= 0)
    return `O pote de gastos livres está em ${brl(m.freeBalance)}.${m.next ? ` A próxima entrada chega ${fmtShortDay(m.next.date)}.` : ""} Se precisar, dá para mover de outro pote em Financeiro.`;
  return [
    `Você tem ${brl(m.freeBalance)} livres.`,
    m.next && m.perDay != null ? `Até a próxima entrada, em ${fmtShortDay(m.next.date)} (daqui a ${m.daysToIncome} ${m.daysToIncome === 1 ? "dia" : "dias"}), dá cerca de ${brl(m.perDay)} por dia.` : null,
    c.bills.length ? `Atenção: ${c.bills.map((b) => `${b.name} (${brl(Number(b.amount))}, ${fmtShortDay(b.due_date)})`).join(", ")} vence${c.bills.length > 1 ? "m" : ""} em breve.` : null,
  ]
    .filter(Boolean)
    .join(" ");
}

async function training(today: string, c: TodayContext): Promise<string> {
  const active = await getActivePlan();
  if (!active) return "Você ainda não montou o treino. Vá em Físico → Treino, leva 1 minuto.";
  const { plan, days } = active;
  const label = plan.next_day_label;
  const items = days.get(label) ?? [];
  const list = items.map((it) => {
    const ex = EXERCISE_BY_SLUG[it.exercise_slug];
    return `• ${ex?.name ?? it.exercise_slug}: ${it.sets} × ${it.target_min}–${it.target_max}${ex?.unit === "seconds" ? " s" : ""}`;
  });
  let head: string;
  if (c.training.doneToday) head = `Treino de hoje já foi. O próximo é o ${label}:`;
  else if (c.training.isTrainingDay) head = `Hoje é dia de treino ${label} (~${estimateMinutes(items)} min):`;
  else {
    let next = today;
    for (let i = 1; i <= 7; i++) if (plan.weekdays.includes(weekdayOf(addDaysISO(today, i)))) { next = addDaysISO(today, i); break; }
    head = `Hoje é descanso. Próximo: treino ${label} ${WEEKDAYS_SHORT[weekdayOf(next)]}, ${fmtShortDay(next)}:`;
  }
  return [head, ...list, "Aquecimento antes e alongamento depois."].join("\n");
}

/** Resumo compacto dos dados para a IA (sem peso, sem dados sensíveis desnecessários). */
export async function aiContext(today: string, c: TodayContext): Promise<string> {
  const lines = [
    `Hoje: ${today} (${WEEKDAYS_SHORT[weekdayOf(today)]}).`,
    `Tarefas de hoje: ${c.tasks.map((t) => `${t.title}${t.status === "done" ? " (feita)" : ""}`).join("; ") || "nenhuma"}.`,
    `Atrasadas: ${c.overdue.length}.`,
    `Hábitos de hoje: ${c.habitsToday.map((h) => `${h.name}${h.status ? " ✓" : ""}`).join("; ") || "nenhum"}.`,
    `3 vitórias: ${c.wins.filter((w) => w.text.trim()).map((w) => `${w.text}${w.done ? " ✓" : ""}`).join("; ") || "não definidas"}.`,
    await spend(c),
    await training(today, c),
  ];
  const { supabase } = await requireUser();
  const { data: cats } = await supabase.from("fin_categories").select("name").is("archived_at", null);
  lines.push(`Categorias de gasto: ${(cats ?? []).map((x) => x.name).join(", ")}.`);
  return lines.join("\n");
}
