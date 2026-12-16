import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles, TrendingUp } from "lucide-react";
import { HabitsWeek, SpendWeek, TasksWeek } from "@/components/charts/report-charts";
import { PageHeader, SectionTitle } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { WEEKDAYS_SHORT, addDaysISO, fmt, todayISO, weekdayOf } from "@/lib/dates";
import { brl, int, num } from "@/lib/format";
import { collectWeek, mondayOf } from "@/lib/report/collect";
import { buildNarrative } from "@/lib/report/narrative";
import type { WeeklyData } from "@/lib/report/types";

export const metadata: Metadata = { title: "Relatório semanal" };

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border bg-card p-3.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="tabular text-2xl font-extrabold leading-tight">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export default async function RelatorioPage(props: PageProps<"/relatorio">) {
  const sp = await props.searchParams;
  const today = todayISO();
  const current = mondayOf(today);
  const week = typeof sp.w === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.w) && sp.w <= current ? mondayOf(sp.w) : current;
  const { supabase, userId } = await requireUser();
  const [{ data: stored }, { data: list }] = await Promise.all([
    supabase.from("weekly_reports").select("*").eq("week_start", week).maybeSingle(),
    supabase.from("weekly_reports").select("week_start").order("week_start", { ascending: false }).limit(12),
  ]);
  const data: WeeklyData = stored && !(stored.data as WeeklyData).partial ? (stored.data as WeeklyData) : await collectWeek(supabase, userId, week, today);
  const n = buildNarrative(data);
  const range = `${fmt(data.weekStart, "d MMM")} – ${fmt(data.weekEnd, "d MMM")}`;
  const habitReq = data.habits.reduce((a, h) => a + h.required, 0);
  const habitDone = data.habits.reduce((a, h) => a + Math.min(h.done, h.required), 0);

  return (
    <>
      <PageHeader area="relatorio" title="Relatório semanal" subtitle={range + (data.partial ? " · parcial" : "")} />
      <div className="mb-4 flex items-center justify-between">
        <Button asChild variant="ghost" size="sm">
          <Link href={`/relatorio?w=${addDaysISO(week, -7)}`}><ChevronLeft /> Semana anterior</Link>
        </Button>
        {week < current ? (
          <Button asChild variant="ghost" size="sm">
            <Link href={`/relatorio?w=${addDaysISO(week, 7)}`}>Próxima <ChevronRight /></Link>
          </Button>
        ) : null}
      </div>

      <article className="rounded-xl border border-line-relatorio/40 bg-card p-5">
        <h2 className="text-xl font-extrabold">{n.headline}</h2>
        {data.partial ? <p className="text-sm text-muted-foreground">A semana ainda não acabou: os números vão até hoje. O relatório fechado sai domingo à noite.</p> : null}
        <h3 className="mt-4 text-xs font-bold uppercase tracking-[0.06em] text-muted-foreground">O que funcionou</h3>
        <ul className="mt-1.5 grid gap-1.5">
          {n.worked.map((w) => (
            <li key={w} className="flex gap-2 leading-relaxed">
              <TrendingUp className="mt-1 size-4 shrink-0 text-positive" aria-hidden /> {w}
            </li>
          ))}
        </ul>
        <h3 className="mt-4 text-xs font-bold uppercase tracking-[0.06em] text-muted-foreground">Em números</h3>
        <ul className="mt-1.5 grid gap-1 text-sm leading-relaxed text-muted-foreground">
          {n.numbers.map((x) => <li key={x}>{x}</li>)}
        </ul>
        <p className="mt-4 flex gap-2 rounded-lg bg-muted px-3 py-2.5 text-sm leading-relaxed">
          <ArrowRight className="mt-0.5 size-4 shrink-0 text-line-relatorio" aria-hidden /> {n.next}
        </p>
        {stored?.ai_narrative ? (
          <div className="mt-4 border-t pt-3">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.06em] text-muted-foreground"><Sparkles className="size-3.5" aria-hidden /> Leitura da IA</p>
            <p className="mt-1 whitespace-pre-line text-sm leading-relaxed">{stored.ai_narrative}</p>
          </div>
        ) : null}
      </article>

      <SectionTitle color="var(--line-relatorio)">Visão geral</SectionTitle>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Hábitos" value={habitReq ? `${Math.round((habitDone / habitReq) * 100)}%` : "—"} hint={habitReq ? `${habitDone} de ${habitReq} dias` : undefined} />
        <Stat label="Treinos" value={`${data.training.done}/${data.training.planned}`} hint="feitos / planejados" />
        <Stat label="Tarefas" value={int(data.tasks.done)} hint={`concluídas · ${data.tasks.created} criadas`} />
        <Stat label="Vitórias do dia" value={int(data.wins.done)} hint={`cumpridas · ${data.wins.written} escritas`} />
      </div>

      <SectionTitle color="var(--line-constancia)">Constância</SectionTitle>
      <HabitsWeek data={data.habits} />

      <SectionTitle color="var(--line-tarefas)">Tarefas</SectionTitle>
      <TasksWeek data={data.tasks.byDay.map((d) => ({ label: WEEKDAYS_SHORT[weekdayOf(d.date)], criadas: d.criadas, concluidas: d.concluidas }))} />

      <SectionTitle color="var(--line-fisico)">Treino e força</SectionTitle>
      {data.training.exercises.length ? (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <caption className="sr-only">Melhor série por exercício, esta semana e a anterior</caption>
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="px-4 py-2 font-semibold">Exercício</th>
                <th className="px-2 py-2 text-right font-semibold">Semana passada</th>
                <th className="px-4 py-2 text-right font-semibold">Esta semana</th>
              </tr>
            </thead>
            <tbody>
              {data.training.exercises.map((e) => {
                const u = e.unit === "seconds" ? " s" : "";
                const up = e.prevBest != null && e.best > e.prevBest;
                return (
                  <tr key={e.name} className="border-b last:border-0">
                    <td className="px-4 py-2">{e.name.split(" (")[0]}</td>
                    <td className="tabular px-2 py-2 text-right text-muted-foreground">{e.prevBest != null ? `${e.prevBest}${u}` : "—"}</td>
                    <td className="tabular px-4 py-2 text-right font-semibold">
                      {e.best}{u} {up ? <TrendingUp className="inline size-3.5 text-positive" aria-label="subiu" /> : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">Nenhum treino registrado nesta semana.</p>
      )}
      {data.training.changes.length ? (
        <ul className="mt-2 grid gap-1">
          {data.training.changes.map((c, i) => <li key={i} className="text-sm text-positive">↑ {c}</li>)}
        </ul>
      ) : null}

      <SectionTitle color="var(--line-fisico)">Comida (dias anotados)</SectionTitle>
      {data.nutrition.daysLogged ? (
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Calorias, média" value={`${int(data.nutrition.avgKcal)} kcal`} hint={data.nutrition.kcalRange ? `faixa ${int(data.nutrition.kcalRange[0])}–${int(data.nutrition.kcalRange[1])}` : undefined} />
          <Stat label="Proteína, média" value={`${int(data.nutrition.avgProtein)} g`} hint={data.nutrition.proteinRange ? `faixa ${data.nutrition.proteinRange[0]}–${data.nutrition.proteinRange[1]} g` : undefined} />
          <p className="col-span-2 text-xs text-muted-foreground">Média dos {data.nutrition.daysLogged} dias com registro. Estimativas, não prescrição; dias sem anotação não contam.</p>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">Nenhuma refeição anotada na semana — tudo bem, é opcional.</p>
      )}

      <SectionTitle color="var(--line-financeiro)">Dinheiro</SectionTitle>
      <div className="grid gap-3">
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Entrou" value={brl(data.money.income)} />
          <Stat label="Saiu" value={brl(data.money.spent)} />
        </div>
        <SpendWeek data={data.money.byCategory} />
        <ul className="divide-y rounded-xl border bg-card text-sm">
          {data.money.pots.map((p) => (
            <li key={p.name} className="flex min-h-11 items-center justify-between px-4">
              <span>{p.name}</span>
              <span className="tabular font-semibold">
                {brl(p.balance)}
                {p.target ? <span className="font-normal text-muted-foreground"> / {brl(p.target)}</span> : null}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {data.journal.entries ? (
        <>
          <SectionTitle color="var(--line-constancia)">Diário</SectionTitle>
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Sono médio" value={data.journal.avgSleep != null ? `${num(data.journal.avgSleep)} h` : "—"} />
            <Stat label="Energia" value={data.journal.avgEnergy != null ? `${num(data.journal.avgEnergy)}/5` : "—"} />
            <Stat label="Humor" value={data.journal.avgMood != null ? `${num(data.journal.avgMood)}/5` : "—"} />
          </div>
        </>
      ) : null}

      {list?.length ? (
        <>
          <SectionTitle>Relatórios fechados</SectionTitle>
          <ul className="flex flex-wrap gap-2">
            {list.map((r) => (
              <li key={r.week_start}>
                <Button asChild size="sm" variant={r.week_start === week ? "secondary" : "ghost"}>
                  <Link href={`/relatorio?w=${r.week_start}`}>{fmt(r.week_start, "d MMM")}</Link>
                </Button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}
