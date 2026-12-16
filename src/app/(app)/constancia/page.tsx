import type { Metadata } from "next";
import Link from "next/link";
import { ArchivedHabitRow, HabitCard, type HabitCardData } from "@/components/habits/habit-card";
import { HeatLegend, Heatmap, type HeatCell } from "@/components/habits/heatmap";
import { JournalForm } from "@/components/habits/journal-form";
import { NewHabitButton } from "@/components/habits/new-habit-button";
import { PageHeader, SectionTitle } from "@/components/shell/page-header";
import { requireUser } from "@/lib/auth/session";
import { addDaysISO, fmt, toISODate, todayISO } from "@/lib/dates";
import { fetchAll } from "@/lib/data/fetch-all";
import { habitCells, weekGrid } from "@/lib/habits/heatmap-data";
import { computeHabitStats, levelOf } from "@/lib/habits/streaks";

export const metadata: Metadata = { title: "Constância" };

export default async function ConstanciaPage() {
  const today = todayISO();
  const from = addDaysISO(today, -364);
  const { supabase } = await requireUser();
  const [habits, logs, journal] = await Promise.all([
    supabase.from("habits").select("*").order("position").then((r) => r.data ?? []),
    fetchAll((a, b) => supabase.from("habit_logs").select("habit_id,date,status").order("date").range(a, b)),
    supabase.from("journal_entries").select("*").eq("date", today).maybeSingle().then((r) => r.data),
  ]);
  const active = habits.filter((h) => !h.archived_at);
  const archived = habits.filter((h) => h.archived_at);
  const grid = weekGrid(today);

  const logsByHabit = new Map<string, Map<string, "done" | "joker">>();
  for (const l of logs) {
    if (!logsByHabit.has(l.habit_id)) logsByHabit.set(l.habit_id, new Map());
    logsByHabit.get(l.habit_id)!.set(l.date, l.status as "done" | "joker");
  }

  // Acumula o mapa geral: por dia, cobrados x cumpridos
  const totals = new Map<string, { req: number; ok: number }>();
  const cards: HabitCardData[] = active.map((h) => {
    const habitLogs = logsByHabit.get(h.id) ?? new Map();
    const firstLog = [...habitLogs.keys()].sort()[0];
    const created = toISODate(new Date(h.created_at));
    const start = firstLog && firstLog < created ? firstLog : created;
    const s = computeHabitStats({ ...h, start }, habitLogs, from, today);
    for (const [d, st] of s.days) {
      const t = totals.get(d) ?? { req: 0, ok: 0 };
      if (st === "done" || st === "joker") {
        t.req++;
        t.ok++;
      } else if (st === "miss" || st === "auto-joker") t.req++;
      totals.set(d, t);
    }
    return {
      habit: h,
      weeks: habitCells(grid, today, s.days),
      stats: { current: s.current, longest: s.longest, monthRate: s.monthRate, monthDone: s.monthDone, monthRequired: s.monthRequired, jokersLeft: s.jokersLeft },
      logged: Object.fromEntries(habitLogs),
    };
  });

  const overall: HeatCell[][] = grid.map((w) =>
    w.map((d) => {
      if (d > today || d < from) return { date: d, tone: "none", label: "" };
      const t = totals.get(d);
      if (!t || t.req === 0) return { date: d, tone: t ? "rest" : "none", label: `${fmt(d, "d MMM yyyy")} · folga` };
      const lvl = levelOf(t.ok / t.req);
      return { date: d, tone: lvl === 0 ? "empty" : (`l${lvl}` as HeatCell["tone"]), label: `${fmt(d, "d MMM yyyy")} · ${t.ok} de ${t.req} hábitos` };
    }),
  );

  const bestCurrent = cards.reduce((m, c) => (c.stats.current > m.stats.current ? c : m), cards[0]);
  const last30 = [...totals.entries()].filter(([d]) => d > addDaysISO(today, -30) && d < today);
  const rate30 = last30.reduce((a, [, t]) => a + t.ok, 0) / Math.max(1, last30.reduce((a, [, t]) => a + t.req, 0));

  return (
    <>
      <PageHeader area="constancia" title="Constância" subtitle="Aparecer é o que conta." actions={<NewHabitButton />} />

      <section aria-labelledby="overall-title" className="rounded-xl border bg-card p-4">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="overall-title" className="font-bold">Últimos 12 meses</h2>
          <p className="text-sm text-muted-foreground">
            {last30.length ? <>Últimos 30 dias: <strong className="text-foreground">{Math.round(rate30 * 100)}%</strong> dos hábitos cobrados</> : "Comece marcando hoje."}
          </p>
        </div>
        <Heatmap weeks={overall} ariaLabel={`Mapa geral de constância. Últimos 30 dias: ${Math.round(rate30 * 100)}% dos hábitos cobrados.`} />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <HeatLegend />
          {bestCurrent && bestCurrent.stats.current > 1 ? (
            <p className="text-xs text-muted-foreground">Maior sequência ativa: <strong className="text-foreground">{bestCurrent.habit.name}</strong>, {bestCurrent.stats.current} dias</p>
          ) : null}
        </div>
      </section>

      <SectionTitle color="var(--line-constancia)">Diário de hoje</SectionTitle>
      <JournalForm date={today} entry={journal} />
      <p className="mt-2 text-sm"><Link href="/constancia/diario" className="text-muted-foreground underline">Ver dias anteriores</Link></p>

      <SectionTitle color="var(--line-constancia)">Hábitos</SectionTitle>
      {cards.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum hábito ativo. Crie um no botão +.</p> : null}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {cards.map((c) => <HabitCard key={c.habit.id} data={c} today={today} />)}
      </div>

      {archived.length ? (
        <>
          <SectionTitle>Arquivados</SectionTitle>
          <ul className="divide-y rounded-xl border bg-card">{archived.map((h) => <ArchivedHabitRow key={h.id} habit={h} />)}</ul>
        </>
      ) : null}
    </>
  );
}
