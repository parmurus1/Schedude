"use client";

import { useOptimistic, useState, useTransition } from "react";
import { ArrowDownToLine, CalendarClock, MoreVertical, Pencil, Repeat, Trash2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Station } from "@/components/shell/station";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { deleteTask, pullToToday, stopRecurrence, toggleTask } from "@/lib/actions/tasks";
import type { Task } from "@/lib/data/types";
import { fmtShortDay, fmtTime } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { TaskFormDialog } from "./task-form";

type Props = {
  tasks: Task[];
  today: string;
  /** cor da linha (estação) */
  color?: string;
  /** desenha a linha vertical conectando as estações */
  line?: boolean;
  showDate?: boolean;
  overdue?: boolean;
  empty?: React.ReactNode;
};

export function TaskList({ tasks, today, color = "var(--line-tarefas)", line = false, showDate = false, overdue = false, empty }: Props) {
  const [optimistic, setOptimistic] = useOptimistic(tasks, (state, change: { id: string; done: boolean }) =>
    state.map((t) => (t.id === change.id ? { ...t, status: change.done ? "done" : "open" } : t)),
  );
  const [, startTransition] = useTransition();
  const [editing, setEditing] = useState<Task | null>(null);

  if (optimistic.length === 0) return empty ? <>{empty}</> : null;

  function toggle(t: Task) {
    const done = t.status !== "done";
    startTransition(async () => {
      setOptimistic({ id: t.id, done });
      const r = await toggleTask(t.id, done);
      if (!r.ok) toast.error(r.error);
    });
  }

  return (
    <>
      <ul className="relative">
        {line ? <span aria-hidden className="absolute bottom-5 left-[21px] top-5 w-[3px] rounded-full opacity-35" style={{ background: color }} /> : null}
        {optimistic.map((t) => (
          <TaskRow
            key={t.id}
            task={t}
            today={today}
            color={overdue ? "var(--attention)" : color}
            showDate={showDate}
            overdue={overdue}
            onToggle={() => toggle(t)}
            onEdit={() => setEditing(t)}
          />
        ))}
      </ul>
      {editing ? <TaskFormDialog open onOpenChange={(o) => !o && setEditing(null)} task={editing} /> : null}
    </>
  );
}

function TaskRow({
  task: t,
  today,
  color,
  showDate,
  overdue,
  onToggle,
  onEdit,
}: {
  task: Task;
  today: string;
  color: string;
  showDate: boolean;
  overdue: boolean;
  onToggle: () => void;
  onEdit: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const done = t.status === "done";
  const run = (fn: () => Promise<{ ok: boolean; error?: string; message?: string }>) =>
    startTransition(async () => {
      const r = await fn();
      if (r.ok) {
        if (r.message) toast.success(r.message);
      } else toast.error(r.error ?? "Algo deu errado.");
    });

  const meta: React.ReactNode[] = [];
  if (showDate && t.due_date) meta.push(<span key="d">{t.due_date === today ? "hoje" : fmtShortDay(t.due_date)}</span>);
  if (t.due_time) meta.push(<span key="h" className="tabular">{t.due_time.slice(0, 5)}</span>);
  if (t.block_start) meta.push(<span key="b" className="inline-flex items-center gap-1"><CalendarClock className="size-3" />{fmtTime(t.block_start)}</span>);
  if (t.recurrence_id) meta.push(<Repeat key="r" aria-label="recorrente" className="size-3" />);
  if (t.priority === 1) meta.push(<span key="p" className="font-semibold text-attention">prioridade alta</span>);

  return (
    <li className={cn("relative flex items-center gap-1 py-0.5", pending && "opacity-60")}>
      <Station done={done} onToggle={onToggle} color={color} label={done ? `Desmarcar ${t.title}` : `Concluir ${t.title}`} />
      <button type="button" onClick={onEdit} className="min-w-0 flex-1 rounded-md py-2 pl-1 pr-2 text-left outline-none hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring">
        <span className={cn("block truncate font-semibold leading-snug", done && "text-muted-foreground line-through decoration-2")}>{t.title}</span>
        {meta.length ? <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">{meta}</span> : null}
      </button>
      {overdue ? (
        <Button size="sm" variant="outline" onClick={() => run(() => pullToToday([t.id]))} aria-label={`Puxar ${t.title} para hoje`}>
          <ArrowDownToLine /> Hoje
        </Button>
      ) : null}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`Mais opções para ${t.title}`} className="text-muted-foreground">
            <MoreVertical />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onEdit}><Pencil /> Editar</DropdownMenuItem>
          {t.due_date !== today ? <DropdownMenuItem onSelect={() => run(() => pullToToday([t.id]))}><ArrowDownToLine /> Fazer hoje</DropdownMenuItem> : null}
          {t.recurrence_id ? (
            <DropdownMenuItem onSelect={() => run(() => stopRecurrence(t.recurrence_id!))}><XCircle /> Parar de repetir</DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => run(() => deleteTask(t.id))}><Trash2 /> Apagar</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
