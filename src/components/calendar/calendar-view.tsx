"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { CalendarClock, ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { TaskFormDialog } from "@/components/tasks/task-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NativeSelect } from "@/components/ui/native-select";
import { setTaskBlock, toggleTask } from "@/lib/actions/tasks";
import type { EventRow, Task } from "@/lib/data/types";
import { WEEKDAYS_LETTER, WEEKDAYS_SHORT, cap, fmt, fmtTime, toISODate, weekdayOf } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { EventFormDialog } from "./event-form";

export type CalView = "mes" | "semana" | "dia";

type Props = {
  view: CalView;
  date: string;
  today: string;
  days: string[]; // dias visíveis (mês: grade completa)
  events: EventRow[];
  tasks: Task[];
  prev: string;
  next: string;
};

const HOUR_START = 6;
const HOUR_END = 24;
const HOUR_PX = 56;

function eventDays(e: EventRow): [string, string] {
  const s = toISODate(new Date(e.start_at));
  const end = toISODate(new Date(new Date(e.end_at).getTime() - 1));
  return [s, end < s ? s : end];
}

function minutesOfDay(ts: string) {
  const [h, m] = fmtTime(ts).split(":").map(Number);
  return h * 60 + m;
}

export function CalendarView({ view, date, today, days, events, tasks, prev, next }: Props) {
  const [eventDialog, setEventDialog] = useState<{ event?: EventRow; date: string; time?: string } | null>(null);
  const [taskDialog, setTaskDialog] = useState<{ task?: Task; date?: string } | null>(null);
  const [scheduleTask, setScheduleTask] = useState<Task | null>(null);
  const [pending, start] = useTransition();

  const byDay = useMemo(() => {
    const map = new Map<string, { events: EventRow[]; tasks: Task[] }>();
    for (const d of days) map.set(d, { events: [], tasks: [] });
    for (const e of events) {
      const [s, end] = eventDays(e);
      for (const d of days) if (d >= s && d <= end) map.get(d)!.events.push(e);
    }
    for (const t of tasks) {
      const d = t.block_start ? toISODate(new Date(t.block_start)) : t.due_date;
      if (d && map.has(d)) map.get(d)!.tasks.push(t);
    }
    return map;
  }, [days, events, tasks]);

  const title = cap(
    view === "mes" ? fmt(date, "MMMM 'de' yyyy") : view === "semana" ? `${fmt(days[0], "d MMM")} – ${fmt(days[6], "d MMM")}` : fmt(date, "EEEE, d 'de' MMMM"),
  );

  function block(taskId: string, d: string | null, time: string | null) {
    start(async () => {
      const r = await setTaskBlock(taskId, d, time);
      if (r.ok) toast.success(r.message ?? "Feito.");
      else toast.error(r.error);
    });
  }

  const href = (v: CalView, d: string) => `/calendario?v=${v}&d=${d}`;

  return (
    <div className={cn(pending && "opacity-80")}>
      {/* Barra de navegação */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex items-center">
          <Button asChild variant="ghost" size="icon" aria-label="Anterior">
            <Link href={href(view, prev)} scroll={false}><ChevronLeft className="size-5" /></Link>
          </Button>
          <Button asChild variant="ghost" size="icon" aria-label="Próximo">
            <Link href={href(view, next)} scroll={false}><ChevronRight className="size-5" /></Link>
          </Button>
        </div>
        <h2 className="min-w-0 flex-1 truncate text-lg font-extrabold">{title}</h2>
        {date !== today ? (
          <Button asChild variant="outline" size="sm"><Link href={href(view, today)}>Hoje</Link></Button>
        ) : null}
      </div>
      <div className="mb-4 flex items-center gap-2">
        <div role="tablist" aria-label="Visão" className="inline-flex rounded-lg bg-muted p-1">
          {(["mes", "semana", "dia"] as const).map((v) => (
            <Link
              key={v}
              role="tab"
              aria-selected={v === view}
              href={href(v, date)}
              className={cn(
                "inline-flex h-9 items-center rounded-md px-3.5 text-sm font-semibold text-muted-foreground [@media(pointer:coarse)]:h-10",
                v === view && "bg-background text-foreground shadow-sm",
              )}
            >
              {v === "mes" ? "Mês" : v === "semana" ? "Semana" : "Dia"}
            </Link>
          ))}
        </div>
        <Button className="ml-auto" size="sm" onClick={() => setEventDialog({ date: view === "dia" ? date : today === date || days.includes(today) ? today : date })}>
          <Plus /> Evento
        </Button>
      </div>

      {view === "mes" ? <MonthGrid date={date} today={today} days={days} byDay={byDay} /> : null}
      {view === "semana" ? (
        <WeekList today={today} days={days} byDay={byDay} onEvent={(e) => setEventDialog({ event: e, date: e.start_at })} onTask={(t) => setTaskDialog({ task: t })} />
      ) : null}
      {view === "dia" ? (
        <DayGrid
          date={date}
          today={today}
          data={byDay.get(date) ?? { events: [], tasks: [] }}
          onEvent={(e) => setEventDialog({ event: e, date })}
          onEmptySlot={(time) => setEventDialog({ date, time })}
          onTask={(t) => setTaskDialog({ task: t })}
          onSchedule={(t) => setScheduleTask(t)}
          onDropTask={(id, time) => block(id, date, time)}
          onUnblock={(id) => block(id, null, null)}
          onToggle={(t) =>
            start(async () => {
              const r = await toggleTask(t.id, t.status !== "done");
              if (!r.ok) toast.error(r.error);
            })
          }
          onNewTask={() => setTaskDialog({ date })}
        />
      ) : null}

      {eventDialog ? (
        <EventFormDialog
          open
          onOpenChange={(o) => !o && setEventDialog(null)}
          event={eventDialog.event}
          defaultDate={eventDialog.event ? toISODate(new Date(eventDialog.event.start_at)) : eventDialog.date}
          defaultTime={eventDialog.time}
        />
      ) : null}
      {taskDialog ? <TaskFormDialog open onOpenChange={(o) => !o && setTaskDialog(null)} task={taskDialog.task} defaultDate={taskDialog.date} /> : null}
      {scheduleTask ? (
        <ScheduleDialog
          task={scheduleTask}
          onClose={() => setScheduleTask(null)}
          onConfirm={(time) => {
            block(scheduleTask.id, date, time);
            setScheduleTask(null);
          }}
        />
      ) : null}
    </div>
  );
}

/* ---------------- Mês ---------------- */
function MonthGrid({ date, today, days, byDay }: { date: string; today: string; days: string[]; byDay: Map<string, { events: EventRow[]; tasks: Task[] }> }) {
  const month = date.slice(0, 7);
  return (
    <div>
      <div className="grid grid-cols-7 pb-1 text-center text-xs font-bold uppercase text-muted-foreground">
        {WEEKDAYS_SHORT.map((d, i) => (
          <span key={d}>
            <span className="sm:hidden">{WEEKDAYS_LETTER[i]}</span>
            <span className="hidden sm:inline">{d}</span>
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 overflow-hidden rounded-xl border bg-border [gap:1px]">
        {days.map((d) => {
          const items = byDay.get(d)!;
          const inMonth = d.slice(0, 7) === month;
          const openTasks = items.tasks.filter((t) => t.status === "open");
          const all = [...items.events.map((e) => ({ id: e.id, title: e.title, kind: "e" as const })), ...openTasks.map((t) => ({ id: t.id, title: t.title, kind: "t" as const }))];
          return (
            <Link
              key={d}
              href={`/calendario?v=dia&d=${d}`}
              aria-label={`${fmt(d, "d 'de' MMMM")}: ${items.events.length} eventos, ${openTasks.length} tarefas`}
              className={cn("flex min-h-16 flex-col gap-1 bg-card p-1.5 transition-colors hover:bg-accent sm:min-h-24", !inMonth && "bg-surface-2 text-muted-foreground/60")}
            >
              <span
                className={cn(
                  "tabular grid size-7 place-items-center rounded-full text-sm font-bold",
                  d === today && "bg-signal text-signal-foreground",
                )}
              >
                {Number(d.slice(8))}
              </span>
              {/* Celular: pontos; desktop: títulos */}
              <span className="flex flex-wrap gap-1 sm:hidden">
                {items.events.slice(0, 3).map((e) => <span key={e.id} className="size-1.5 rounded-full bg-line-calendario" />)}
                {openTasks.slice(0, 3).map((t) => <span key={t.id} className="size-1.5 rounded-full bg-line-tarefas" />)}
              </span>
              <span className="hidden flex-col gap-0.5 sm:flex">
                {all.slice(0, 3).map((it) => (
                  <span key={it.id} className={cn("truncate rounded px-1 text-[0.6875rem] font-semibold leading-4", it.kind === "e" ? "bg-line-calendario/20" : "bg-line-tarefas/15")}>
                    {it.title}
                  </span>
                ))}
                {all.length > 3 ? <span className="px-1 text-[0.6875rem] text-muted-foreground">+{all.length - 3}</span> : null}
              </span>
            </Link>
          );
        })}
      </div>
      <p className="mt-3 flex gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-line-calendario" /> Eventos</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-line-tarefas" /> Tarefas</span>
      </p>
    </div>
  );
}

/* ---------------- Semana ---------------- */
function WeekList({
  today,
  days,
  byDay,
  onEvent,
  onTask,
}: {
  today: string;
  days: string[];
  byDay: Map<string, { events: EventRow[]; tasks: Task[] }>;
  onEvent: (e: EventRow) => void;
  onTask: (t: Task) => void;
}) {
  return (
    <ol className="grid gap-2 xl:grid-cols-7 xl:gap-1.5">
      {days.map((d) => {
        const items = byDay.get(d)!;
        const empty = items.events.length === 0 && items.tasks.length === 0;
        return (
          <li key={d} className={cn("rounded-xl border bg-card p-2 xl:min-h-48", d === today && "border-line-hoje/70")}>
            <Link href={`/calendario?v=dia&d=${d}`} className="flex items-baseline gap-2 rounded-md px-1 py-1 hover:bg-accent/50">
              <span className={cn("text-sm font-bold capitalize", d === today ? "text-foreground" : "text-muted-foreground")}>{WEEKDAYS_SHORT[weekdayOf(d)]}</span>
              <span className="tabular text-lg font-extrabold">{Number(d.slice(8))}</span>
            </Link>
            {empty ? <p className="px-1 pb-1 text-xs text-muted-foreground/70">Livre</p> : null}
            <ul className="grid gap-1">
              {items.events.map((e) => (
                <li key={e.id}>
                  <button type="button" onClick={() => onEvent(e)} className="flex w-full items-baseline gap-2 rounded-md bg-line-calendario/15 px-2 py-1.5 text-left text-sm hover:bg-line-calendario/25">
                    <span className="tabular shrink-0 text-xs font-semibold text-muted-foreground">{e.all_day ? "dia" : fmtTime(e.start_at)}</span>
                    <span className="line-clamp-2 font-semibold">{e.title}</span>
                  </button>
                </li>
              ))}
              {items.tasks.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => onTask(t)}
                    className={cn("flex w-full items-baseline gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent", t.status === "done" && "text-muted-foreground line-through")}
                  >
                    <span className="mt-1 size-2 shrink-0 self-start rounded-full border-2 border-line-tarefas" style={t.status === "done" ? { background: "var(--line-tarefas)" } : undefined} />
                    {t.block_start || t.due_time ? (
                      <span className="tabular shrink-0 text-xs font-semibold text-muted-foreground">{t.block_start ? fmtTime(t.block_start) : t.due_time!.slice(0, 5)}</span>
                    ) : null}
                    <span className="line-clamp-2">{t.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------------- Dia (com time-blocking) ---------------- */
function DayGrid({
  date,
  today,
  data,
  onEvent,
  onEmptySlot,
  onTask,
  onSchedule,
  onDropTask,
  onUnblock,
  onToggle,
  onNewTask,
}: {
  date: string;
  today: string;
  data: { events: EventRow[]; tasks: Task[] };
  onEvent: (e: EventRow) => void;
  onEmptySlot: (time: string) => void;
  onTask: (t: Task) => void;
  onSchedule: (t: Task) => void;
  onDropTask: (id: string, time: string) => void;
  onUnblock: (id: string) => void;
  onToggle: (t: Task) => void;
  onNewTask: () => void;
}) {
  const [over, setOver] = useState<number | null>(null);
  const allDay = data.events.filter((e) => e.all_day || eventDays(e)[0] !== eventDays(e)[1]);
  const timed = data.events.filter((e) => !allDay.includes(e));
  const blocks = data.tasks.filter((t) => t.block_start && t.block_end);
  const loose = data.tasks.filter((t) => !t.block_start);
  const hours = Array.from({ length: HOUR_END - HOUR_START }, (_, i) => HOUR_START + i);

  const top = (ts: string) => Math.max(0, ((minutesOfDay(ts) - HOUR_START * 60) / 60) * HOUR_PX);
  const height = (s: string, e: string) => Math.max(26, ((new Date(e).getTime() - new Date(s).getTime()) / 3_600_000) * HOUR_PX - 2);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_16rem]">
      <div>
        {allDay.length ? (
          <ul className="mb-3 grid gap-1">
            {allDay.map((e) => (
              <li key={e.id}>
                <button type="button" onClick={() => onEvent(e)} className="w-full rounded-md bg-line-calendario/20 px-3 py-2 text-left text-sm font-semibold">
                  {e.title}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="relative rounded-xl border bg-card" style={{ height: hours.length * HOUR_PX }}>
          {hours.map((h, i) => (
            <div
              key={h}
              className={cn("absolute inset-x-0 flex border-t first:border-t-0", over === h && "bg-line-tarefas/10")}
              style={{ top: i * HOUR_PX, height: HOUR_PX }}
              onDragOver={(ev) => {
                ev.preventDefault();
                setOver(h);
              }}
              onDragLeave={() => setOver((o) => (o === h ? null : o))}
              onDrop={(ev) => {
                ev.preventDefault();
                setOver(null);
                const id = ev.dataTransfer.getData("text/task-id");
                if (id) onDropTask(id, `${String(h).padStart(2, "0")}:00`);
              }}
            >
              <span className="tabular w-12 shrink-0 pl-2 pt-1 text-xs text-muted-foreground">{String(h).padStart(2, "0")}:00</span>
              <button
                type="button"
                aria-label={`Criar evento às ${h}h`}
                className="flex-1 outline-none focus-visible:bg-accent/50"
                onClick={() => onEmptySlot(`${String(h).padStart(2, "0")}:00`)}
              />
            </div>
          ))}
          {date === today ? <NowLine /> : null}
          {timed.map((e) => (
            <button
              key={e.id}
              type="button"
              onClick={() => onEvent(e)}
              className="absolute left-12 right-2 overflow-hidden rounded-md bg-line-calendario/25 px-2 py-1 text-left ring-1 ring-inset ring-line-calendario/60"
              style={{ top: top(e.start_at), height: height(e.start_at, e.end_at) }}
            >
              <span className="block truncate text-sm font-bold">{e.title}</span>
              <span className="tabular block text-xs text-muted-foreground">{fmtTime(e.start_at)}–{fmtTime(e.end_at)}</span>
            </button>
          ))}
          {blocks.map((t) => (
            <div
              key={t.id}
              draggable
              onDragStart={(ev) => ev.dataTransfer.setData("text/task-id", t.id)}
              className={cn(
                "absolute left-[45%] right-2 flex cursor-grab items-start gap-1 overflow-hidden rounded-md bg-line-tarefas/20 py-1 pl-2 pr-1 ring-1 ring-inset ring-line-tarefas/60 active:cursor-grabbing",
                t.status === "done" && "opacity-60",
              )}
              style={{ top: top(t.block_start!), height: height(t.block_start!, t.block_end!) }}
            >
              <button type="button" onClick={() => onTask(t)} className="min-w-0 flex-1 text-left">
                <span className={cn("block truncate text-sm font-bold", t.status === "done" && "line-through")}>{t.title}</span>
                <span className="tabular block text-xs text-muted-foreground">{fmtTime(t.block_start!)}</span>
              </button>
              <button type="button" aria-label={`Tirar ${t.title} do horário`} onClick={() => onUnblock(t.id)} className="grid size-7 shrink-0 place-items-center rounded text-muted-foreground hover:bg-background/40">
                <X className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <aside aria-labelledby="tray-title" className="lg:sticky lg:top-6 lg:self-start">
        <div className="mb-2 flex items-center justify-between">
          <h3 id="tray-title" className="text-sm font-bold uppercase tracking-[0.06em] text-muted-foreground">Tarefas do dia</h3>
          <Button variant="ghost" size="icon-sm" aria-label="Nova tarefa neste dia" onClick={onNewTask}><Plus /></Button>
        </div>
        <p className="mb-2 text-xs text-muted-foreground">Opcional: arraste para um horário (ou toque no relógio) para reservar um bloco.</p>
        {loose.length === 0 ? <p className="text-sm text-muted-foreground">Nada solto neste dia.</p> : null}
        <ul className="grid gap-1">
          {loose.map((t) => (
            <li
              key={t.id}
              draggable
              onDragStart={(ev) => ev.dataTransfer.setData("text/task-id", t.id)}
              className="flex cursor-grab items-center gap-1 rounded-md border bg-card pl-1 active:cursor-grabbing"
            >
              <button
                type="button"
                role="checkbox"
                aria-checked={t.status === "done"}
                aria-label={t.status === "done" ? `Desmarcar ${t.title}` : `Concluir ${t.title}`}
                onClick={() => onToggle(t)}
                className="grid size-10 place-items-center"
              >
                <span className="size-4 rounded-full border-2 border-line-tarefas" style={t.status === "done" ? { background: "var(--line-tarefas)" } : undefined} />
              </button>
              <button type="button" onClick={() => onTask(t)} className={cn("min-w-0 flex-1 truncate py-2 text-left text-sm font-semibold", t.status === "done" && "text-muted-foreground line-through")}>
                {t.title}
              </button>
              <Button variant="ghost" size="icon-sm" aria-label={`Agendar bloco para ${t.title}`} onClick={() => onSchedule(t)} className="text-muted-foreground">
                <CalendarClock />
              </Button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

function NowLine() {
  const [m] = useState(() => {
    const d = new Date();
    return minutesOfDay(d.toISOString());
  });
  if (m < HOUR_START * 60) return null;
  return (
    <div aria-hidden suppressHydrationWarning className="pointer-events-none absolute left-10 right-0 z-10 flex items-center" style={{ top: ((m - HOUR_START * 60) / 60) * HOUR_PX }}>
      <span className="size-2.5 rounded-full bg-signal" />
      <span className="h-0.5 flex-1 bg-signal" />
    </div>
  );
}

function ScheduleDialog({ task, onClose, onConfirm }: { task: Task; onClose: () => void; onConfirm: (time: string) => void }) {
  const [time, setTime] = useState("09:00");
  const options = Array.from({ length: (HOUR_END - HOUR_START) * 2 }, (_, i) => {
    const h = HOUR_START + Math.floor(i / 2);
    return `${String(h).padStart(2, "0")}:${i % 2 ? "30" : "00"}`;
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Reservar um horário</DialogTitle>
          <DialogDescription>{task.title} · bloco de 1 hora</DialogDescription>
        </DialogHeader>
        <NativeSelect aria-label="Horário" value={time} onChange={(e) => setTime(e.target.value)}>
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </NativeSelect>
        <Button onClick={() => onConfirm(time)}>Reservar</Button>
      </DialogContent>
    </Dialog>
  );
}

