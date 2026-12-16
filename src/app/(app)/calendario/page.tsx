import type { Metadata } from "next";
import { addMonths, endOfMonth, endOfWeek, startOfMonth, startOfWeek } from "date-fns";
import { CalendarView, type CalView } from "@/components/calendar/calendar-view";
import { PageHeader } from "@/components/shell/page-header";
import { requireUser } from "@/lib/auth/session";
import { addDaysISO, dateToISO, isoToDate, todayISO } from "@/lib/dates";
import { ensureTaskInstances } from "@/lib/data/tasks";

export const metadata: Metadata = { title: "Calendário" };

export default async function CalendarioPage({ searchParams }: PageProps<"/calendario">) {
  const sp = await searchParams;
  const today = todayISO();
  const view: CalView = sp.v === "semana" || sp.v === "dia" ? sp.v : "mes";
  const date = typeof sp.d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.d) ? sp.d : today;
  const d = isoToDate(date);

  let first: string;
  let last: string;
  let prev: string;
  let next: string;
  if (view === "mes") {
    first = dateToISO(startOfWeek(startOfMonth(d)));
    last = dateToISO(endOfWeek(endOfMonth(d)));
    prev = dateToISO(startOfMonth(addMonths(d, -1)));
    next = dateToISO(startOfMonth(addMonths(d, 1)));
  } else if (view === "semana") {
    first = dateToISO(startOfWeek(d));
    last = addDaysISO(first, 6);
    prev = addDaysISO(date, -7);
    next = addDaysISO(date, 7);
  } else {
    first = date;
    last = date;
    prev = addDaysISO(date, -1);
    next = addDaysISO(date, 1);
  }
  const days: string[] = [];
  for (let x = first; x <= last; x = addDaysISO(x, 1)) days.push(x);

  await ensureTaskInstances(today);
  const { supabase } = await requireUser();
  const rangeStart = `${first}T00:00:00-03:00`;
  const rangeEnd = `${addDaysISO(last, 1)}T00:00:00-03:00`;
  const [events, tasksByDate, tasksByBlock] = await Promise.all([
    supabase.from("events").select("*").lt("start_at", rangeEnd).gt("end_at", rangeStart).order("start_at").then((r) => r.data ?? []),
    supabase.from("tasks").select("*").gte("due_date", first).lte("due_date", last).then((r) => r.data ?? []),
    supabase.from("tasks").select("*").gte("block_start", rangeStart).lt("block_start", rangeEnd).then((r) => r.data ?? []),
  ]);
  const seen = new Set<string>();
  const tasks = [...tasksByDate, ...tasksByBlock].filter((t) => (seen.has(t.id) ? false : (seen.add(t.id), true)));

  return (
    <>
      <PageHeader area="calendario" title="Calendário" />
      <CalendarView view={view} date={date} today={today} days={days} events={events} tasks={tasks} prev={prev} next={next} />
    </>
  );
}
