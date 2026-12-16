import { brl } from "@/lib/format";
import { fmt, fmtShortDay, fmtTime } from "@/lib/dates";
import type { TodayContext } from "@/lib/data/today";

export type BriefingLine = { key: string; area: "tarefas" | "calendario" | "fisico" | "financeiro" | "constancia"; text: string };

/**
 * Briefing determinístico da manhã: o que tem hoje, o que ficou de antes,
 * quanto dá para gastar e qual treino. Sem IA, sem culpa.
 */
export function morningBriefing(ctx: TodayContext): BriefingLine[] {
  const lines: BriefingLine[] = [];
  const open = ctx.tasks.filter((t) => t.status === "open");
  const timed = open.filter((t) => t.due_time).sort((a, b) => a.due_time!.localeCompare(b.due_time!));

  if (open.length === 0 && ctx.overdue.length === 0) {
    lines.push({ key: "t", area: "tarefas", text: "Nenhuma tarefa marcada para hoje. Dia bom para escolher as 3 vitórias com calma." });
  } else {
    let s = open.length === 1 ? "1 tarefa para hoje" : `${open.length} tarefas para hoje`;
    if (timed[0]) s += `, a primeira às ${timed[0].due_time!.slice(0, 5)} (${timed[0].title})`;
    s += ".";
    if (ctx.overdue.length) s += ` ${ctx.overdue.length === 1 ? "1 ficou" : `${ctx.overdue.length} ficaram`} de antes — dá para puxar para hoje ou deixar ir.`;
    lines.push({ key: "t", area: "tarefas", text: s });
  }

  const timedEvents = ctx.events.filter((e) => !e.all_day);
  if (ctx.events.length) {
    const first = timedEvents[0];
    lines.push({
      key: "e",
      area: "calendario",
      text: first
        ? `Agenda: ${first.title} às ${fmtTime(first.start_at)}${ctx.events.length > 1 ? ` e mais ${ctx.events.length - 1}` : ""}.`
        : `Agenda: ${ctx.events.map((e) => e.title).join(", ")}.`,
    });
  }

  if (ctx.training.doneToday) {
    lines.push({ key: "w", area: "fisico", text: "Treino de hoje feito. Agora é comer bem e dormir." });
  } else if (ctx.training.isTrainingDay) {
    lines.push({
      key: "w",
      area: "fisico",
      text: ctx.training.hasPlan ? `Dia de treino: treino ${ctx.training.nextLabel}. Uns 45–60 min, sem equipamento.` : "Dia de treino. Monte seu plano na aba Físico (leva 2 minutos).",
    });
  } else {
    lines.push({ key: "w", area: "fisico", text: "Dia de descanso do treino. Descanso também é parte do progresso." });
  }

  const m = ctx.money;
  if (m.freeBalance != null) {
    if (m.freeBalance <= 0) {
      lines.push({ key: "m", area: "financeiro", text: `O pote de gastos livres está vazio por enquanto.${m.next ? ` A próxima entrada (${brl(m.next.amount)}) cai em ${fmtShortDay(m.next.date)}.` : ""}` });
    } else if (m.perDay != null && m.next) {
      lines.push({
        key: "m",
        area: "financeiro",
        text: `${brl(m.freeBalance)} livres para gastar — cerca de ${brl(m.perDay)} por dia até ${fmt(m.next.date, "d 'de' MMMM")}, quando entra ${brl(m.next.amount)}.`,
      });
    } else {
      lines.push({ key: "m", area: "financeiro", text: `${brl(m.freeBalance)} livres no pote de gastos.` });
    }
  }
  const dueSoon = ctx.bills.filter((b) => b.due_date <= ctx.today);
  if (dueSoon.length) {
    lines.push({ key: "b", area: "financeiro", text: `Conta para hoje: ${dueSoon.map((b) => `${b.name} (${brl(Number(b.amount))})`).join(", ")}.` });
  }

  const pendingHabits = ctx.habitsToday.filter((h) => !h.status);
  if (ctx.habitsToday.length) {
    lines.push({
      key: "h",
      area: "constancia",
      text: pendingHabits.length === 0 ? "Todos os hábitos de hoje marcados. Constância em dia." : `${pendingHabits.length} de ${ctx.habitsToday.length} hábitos ainda para marcar hoje.`,
    });
  }
  return lines;
}
