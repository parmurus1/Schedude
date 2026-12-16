import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { PageHeader, SectionTitle } from "@/components/shell/page-header";
import { Roundel } from "@/components/shell/roundel";
import { NewTaskButton } from "@/components/tasks/new-task-button";
import { PullAllButton } from "@/components/tasks/pull-all-button";
import { TaskList } from "@/components/tasks/task-list";
import { HabitChecklist } from "@/components/today/habit-checklist";
import { WinsEditor } from "@/components/today/wins-editor";
import { areaByKey } from "@/lib/areas";
import { morningBriefing } from "@/lib/briefing";
import { cap, fmtLongDay, fmtTime, greeting, todayISO } from "@/lib/dates";
import { getTodayContext } from "@/lib/data/today";
import { brl } from "@/lib/format";

export const metadata: Metadata = { title: "Hoje" };

export default async function HojePage() {
  const today = todayISO();
  const ctx = await getTodayContext(today);
  const briefing = morningBriefing(ctx);
  const doneHabits = ctx.habitsToday.filter((h) => h.status).length;

  return (
    <>
      <PageHeader area="hoje" title={greeting()} subtitle={cap(fmtLongDay(today))} />

      <WinsEditor date={today} wins={ctx.wins} />

      <section aria-labelledby="briefing-title" className="mt-6">
        <h2 id="briefing-title" className="sr-only">Briefing do dia</h2>
        <ul className="grid gap-2.5">
          {briefing.map((l) => (
            <li key={l.key} className="flex gap-3 text-[0.9375rem] leading-relaxed">
              <span aria-hidden className="mt-[0.55em] size-2.5 shrink-0 rounded-full" style={{ background: areaByKey[l.area].color }} />
              <span>{l.text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <SectionTitle color="var(--line-tarefas)" action={<NewTaskButton defaultDate={today} label="Tarefa" />}>
          Linha do dia
        </SectionTitle>
        {ctx.events.length ? (
          <ul className="mb-1">
            {ctx.events.map((e) => (
              <li key={e.id} className="flex min-h-11 items-center gap-3 pl-2.5 text-sm">
                <span aria-hidden className="size-[22px] shrink-0 rounded-md bg-line-calendario/25 ring-2 ring-inset ring-line-calendario" />
                <span className="tabular w-12 shrink-0 font-semibold text-muted-foreground">{e.all_day ? "dia" : fmtTime(e.start_at)}</span>
                <span className="truncate font-semibold">{e.title}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <TaskList
          tasks={ctx.tasks}
          today={today}
          line
          empty={<p className="py-2 text-sm text-muted-foreground">Nada marcado para hoje.</p>}
        />
        {ctx.overdue.length ? (
          <div className="mt-4 rounded-lg bg-attention-soft/60 px-2 pb-1 pt-3">
            <div className="flex items-center justify-between gap-2 px-2">
              <p className="text-sm font-bold text-attention">Ficaram de antes</p>
              {ctx.overdue.length > 1 ? <PullAllButton ids={ctx.overdue.map((t) => t.id)} /> : null}
            </div>
            <TaskList tasks={ctx.overdue} today={today} showDate overdue />
          </div>
        ) : null}
      </section>

      <section>
        <SectionTitle color="var(--line-constancia)" action={<span className="tabular text-sm font-semibold text-muted-foreground">{doneHabits}/{ctx.habitsToday.length}</span>}>
          Hábitos de hoje
        </SectionTitle>
        <HabitChecklist date={today} habits={ctx.habitsToday.map((h) => ({ id: h.id, name: h.name, icon: h.icon, status: h.status }))} />
      </section>

      <section className="mt-7">
        <h2 className="sr-only">Atalhos</h2>
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          <ShortcutRow
            href={ctx.training.hasPlan ? "/fisico/treino" : "/fisico"}
            area="fisico"
            title={
              ctx.training.doneToday
                ? "Treino feito hoje"
                : ctx.training.isTrainingDay
                  ? ctx.training.hasPlan
                    ? `Treino ${ctx.training.nextLabel} hoje`
                    : "Dia de treino"
                  : "Descanso do treino"
            }
            detail={ctx.training.isTrainingDay && !ctx.training.doneToday ? "Começar" : "Ver plano"}
          />
          <ShortcutRow
            href="/financeiro"
            area="financeiro"
            title={ctx.money.freeBalance != null ? `${brl(ctx.money.freeBalance)} livres` : "Gastos livres"}
            detail={ctx.money.perDay ? `≈ ${brl(ctx.money.perDay)}/dia` : "Ver potes"}
          />
        </ul>
      </section>
    </>
  );
}

function ShortcutRow({ href, area, title, detail }: { href: string; area: "fisico" | "financeiro"; title: string; detail: string }) {
  return (
    <li>
      <Link href={href} className="flex min-h-14 items-center gap-3 px-4 transition-colors hover:bg-accent/50">
        <Roundel area={area} size="sm" />
        <span className="min-w-0 flex-1 truncate font-semibold">{title}</span>
        <span className="tabular text-sm text-muted-foreground">{detail}</span>
        <ChevronRight className="size-4 text-muted-foreground" />
      </Link>
    </li>
  );
}
