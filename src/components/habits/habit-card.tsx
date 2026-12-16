"use client";

import { useState, useTransition } from "react";
import { Archive, ArchiveRestore, MoreVertical, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { archiveHabit, setHabitLog } from "@/lib/actions/habits";
import type { Habit } from "@/lib/data/types";
import { WEEKDAYS_SHORT } from "@/lib/dates";
import { pct } from "@/lib/format";
import { HabitFormDialog } from "./habit-form";
import { HabitIcon } from "./habit-icon";
import { Heatmap, type HeatCell } from "./heatmap";

export type HabitCardData = {
  habit: Habit;
  weeks: HeatCell[][];
  stats: { current: number; longest: number; monthRate: number | null; monthDone: number; monthRequired: number; jokersLeft: number };
  logged: Record<string, "done" | "joker">;
};

export function HabitCard({ data, today }: { data: HabitCardData; today: string }) {
  const { habit: h, stats } = data;
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();

  const schedule =
    h.required_weekdays.length === 7 && !h.weekend_rest
      ? "todo dia"
      : h.required_weekdays
          .filter((d) => !(h.weekend_rest && (d === 0 || d === 6)))
          .map((d) => WEEKDAYS_SHORT[d])
          .join(", ");

  function toggleDay(date: string) {
    if (date > today) return;
    const current = data.logged[date];
    start(async () => {
      const r = await setHabitLog(h.id, date, current ? null : "done");
      if (!r.ok) toast.error(r.error);
    });
  }

  return (
    <article className="min-w-0 rounded-xl border bg-card p-4" aria-busy={pending}>
      <header className="mb-3 flex items-start gap-3">
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-line-constancia/15 text-line-constancia">
          <HabitIcon name={h.icon} className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-bold leading-tight">{h.name}</h3>
          <p className="text-xs text-muted-foreground">
            {schedule}
            {h.weekend_rest ? " · folga no fim de semana" : ""} · {stats.jokersLeft} {stats.jokersLeft === 1 ? "coringa" : "coringas"} este mês
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={`Opções de ${h.name}`} className="-mr-2 -mt-1 text-muted-foreground"><MoreVertical /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setEditing(true)}><Pencil /> Editar</DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() =>
                start(async () => {
                  const r = await archiveHabit(h.id, true);
                  if (r.ok) toast.success(r.message ?? "Arquivado.");
                  else toast.error(r.error);
                })
              }
            >
              <Archive /> Arquivar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <dl className="mb-3 grid grid-cols-3 gap-2 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Sequência</dt>
          <dd className="text-xl font-extrabold leading-tight">{stats.current} <span className="text-sm font-semibold text-muted-foreground">{stats.current === 1 ? "dia" : "dias"}</span></dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Maior</dt>
          <dd className="text-xl font-extrabold leading-tight">{stats.longest}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Este mês</dt>
          <dd className="text-xl font-extrabold leading-tight">{stats.monthRate == null ? "—" : pct(stats.monthRate)}</dd>
        </div>
      </dl>

      <Heatmap
        weeks={data.weeks}
        size="sm"
        ariaLabel={`${h.name}: sequência atual de ${stats.current} dias, maior de ${stats.longest}. ${stats.monthDone} de ${stats.monthRequired} dias cobrados neste mês.`}
        onCellClick={toggleDay}
      />
      <p className="mt-1 text-[0.6875rem] text-muted-foreground">Esqueceu de marcar algum dia? Toque no quadradinho.</p>
      {editing ? <HabitFormDialog open onOpenChange={setEditing} habit={h} /> : null}
    </article>
  );
}

export function ArchivedHabitRow({ habit }: { habit: Habit }) {
  const [pending, start] = useTransition();
  return (
    <li className="flex min-h-12 items-center gap-3 px-4">
      <HabitIcon name={habit.icon} className="size-4 text-muted-foreground" />
      <span className="flex-1 truncate text-sm text-muted-foreground">{habit.name}</span>
      <Button
        size="sm"
        variant="ghost"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await archiveHabit(habit.id, false);
            if (r.ok) toast.success(r.message ?? "Restaurado.");
            else toast.error(r.error);
          })
        }
      >
        <ArchiveRestore /> Restaurar
      </Button>
    </li>
  );
}
