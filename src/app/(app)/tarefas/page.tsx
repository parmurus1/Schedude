import type { Metadata } from "next";
import { Repeat } from "lucide-react";
import { PageHeader, SectionTitle } from "@/components/shell/page-header";
import { NewTaskButton } from "@/components/tasks/new-task-button";
import { TaskList } from "@/components/tasks/task-list";
import { PullAllButton } from "@/components/tasks/pull-all-button";
import { RecurrenceList } from "@/components/tasks/recurrence-list";
import { requireUser } from "@/lib/auth/session";
import { addDaysISO, cap, fmtLongDay, todayISO } from "@/lib/dates";
import { ensureTaskInstances, getOverdueTasks, sortForDay } from "@/lib/data/tasks";
import type { Task } from "@/lib/data/types";

export const metadata: Metadata = { title: "Tarefas" };

const KIND_LABEL: Record<string, string> = { daily: "Todo dia", weekdays: "Dias úteis", weekly: "Semanal", monthly: "Mensal" };

export default async function TarefasPage() {
  const today = todayISO();
  await ensureTaskInstances(today);
  const { supabase } = await requireUser();
  const until = addDaysISO(today, 14);

  const [overdue, upcoming, undated, recentDone, recurrences] = await Promise.all([
    getOverdueTasks(today),
    supabase.from("tasks").select("*").gte("due_date", today).lte("due_date", until).order("due_date").then((r) => r.data ?? []),
    supabase.from("tasks").select("*").is("due_date", null).eq("status", "open").order("priority").order("created_at").then((r) => r.data ?? []),
    supabase
      .from("tasks")
      .select("*")
      .eq("status", "done")
      .gte("completed_at", `${addDaysISO(today, -7)}T00:00:00-03:00`)
      .is("due_date", null)
      .order("completed_at", { ascending: false })
      .limit(20)
      .then((r) => r.data ?? []),
    supabase.from("task_recurrences").select("*").eq("active", true).order("created_at").then((r) => r.data ?? []),
  ]);

  const byDay = new Map<string, Task[]>();
  for (const t of upcoming) {
    const arr = byDay.get(t.due_date!) ?? [];
    arr.push(t);
    byDay.set(t.due_date!, arr);
  }
  const todayTasks = sortForDay(byDay.get(today) ?? []);
  const tomorrow = addDaysISO(today, 1);
  const laterDays = [...byDay.keys()].filter((d) => d > tomorrow).sort();
  const todayOpen = todayTasks.filter((t) => t.status === "open").length;

  return (
    <>
      <PageHeader
        area="tarefas"
        title="Tarefas"
        subtitle={todayOpen ? `${todayOpen} para hoje` : "Nada pendente para hoje"}
        actions={<NewTaskButton defaultDate={today} compact />}
      />

      {overdue.length ? (
        <section>
          <SectionTitle color="var(--attention)" action={overdue.length > 1 ? <PullAllButton ids={overdue.map((t) => t.id)} /> : null}>
            Ficaram de antes
          </SectionTitle>
          <p className="mb-1 text-sm text-muted-foreground">Sem pressa: traga para hoje o que ainda faz sentido, ou apague o que não faz mais.</p>
          <TaskList tasks={overdue} today={today} showDate overdue />
        </section>
      ) : null}

      <section>
        <SectionTitle color="var(--line-tarefas)">Hoje</SectionTitle>
        <TaskList
          tasks={todayTasks}
          today={today}
          line
          empty={<p className="py-3 text-sm text-muted-foreground">Dia livre de tarefas. Quer adicionar uma?</p>}
        />
      </section>

      {byDay.get(tomorrow)?.length ? (
        <section>
          <SectionTitle>Amanhã</SectionTitle>
          <TaskList tasks={sortForDay(byDay.get(tomorrow)!)} today={today} />
        </section>
      ) : null}

      {laterDays.length ? (
        <section>
          <SectionTitle>Próximos dias</SectionTitle>
          {laterDays.map((d) => (
            <div key={d} className="mb-3">
              <h3 className="py-1 text-sm font-semibold text-muted-foreground">{cap(fmtLongDay(d))}</h3>
              <TaskList tasks={sortForDay(byDay.get(d)!)} today={today} />
            </div>
          ))}
        </section>
      ) : null}

      <section>
        <SectionTitle>Sem data</SectionTitle>
        <TaskList
          tasks={[...undated, ...recentDone]}
          today={today}
          empty={<p className="py-3 text-sm text-muted-foreground">Ideias e coisas sem prazo aparecem aqui.</p>}
        />
      </section>

      {recurrences.length ? (
        <section>
          <SectionTitle>
            <Repeat className="size-3.5" /> Repetem sozinhas
          </SectionTitle>
          <RecurrenceList items={recurrences.map((r) => ({ id: r.id, title: r.title, label: KIND_LABEL[r.kind] ?? r.kind, weekdays: r.weekdays, month_day: r.month_day, kind: r.kind }))} />
        </section>
      ) : null}
    </>
  );
}
