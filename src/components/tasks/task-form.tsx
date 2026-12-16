"use client";

import { useActionState, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { saveTask } from "@/lib/actions/tasks";
import type { ActionResult, Task } from "@/lib/data/types";
import { WEEKDAYS_SHORT } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { PRIORITIES } from "./priority";

export function TaskFormDialog({
  open,
  onOpenChange,
  task,
  defaultDate,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  task?: Task | null;
  defaultDate?: string;
}) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(saveTask, null);
  const [repeat, setRepeat] = useState("none");
  const [date, setDate] = useState(task?.due_date ?? defaultDate ?? "");

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(state.message ?? "Salvo.");
      onOpenChange(false);
    } else toast.error(state.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const editing = Boolean(task);
  const isRecurringInstance = Boolean(task?.recurrence_id);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Editar tarefa" : "Nova tarefa"}</DialogTitle>
          {isRecurringInstance ? <DialogDescription>Esta é uma ocorrência de uma tarefa recorrente; a mudança vale só para ela.</DialogDescription> : null}
        </DialogHeader>
        <form action={action} className="grid gap-4" key={task?.id ?? "new"}>
          {task ? <input type="hidden" name="id" value={task.id} /> : null}
          <div className="grid gap-2">
            <Label htmlFor="t-title">O que precisa ser feito?</Label>
            <Input id="t-title" name="title" defaultValue={task?.title ?? ""} required maxLength={200} autoFocus={!editing} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="t-date">Data <span className="font-normal text-muted-foreground">(opcional)</span></Label>
              <Input id="t-date" name="due_date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="t-time">Hora <span className="font-normal text-muted-foreground">(opcional)</span></Label>
              <Input id="t-time" name="due_time" type="time" defaultValue={task?.due_time?.slice(0, 5) ?? ""} disabled={!date && repeat === "none"} />
            </div>
          </div>
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">Prioridade</legend>
            <div className="grid grid-cols-3 gap-2">
              {PRIORITIES.map((p) => (
                <label key={p.value} className="relative">
                  <input type="radio" name="priority" value={p.value} defaultChecked={(task?.priority ?? 2) === p.value} className="peer sr-only" />
                  <span className="flex h-11 cursor-pointer items-center justify-center rounded-md border border-input text-sm font-semibold text-muted-foreground transition-colors peer-checked:border-foreground peer-checked:bg-accent peer-checked:text-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
                    {p.label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          {!editing ? (
            <div className="grid gap-2">
              <Label htmlFor="t-repeat">Repetir</Label>
              <NativeSelect id="t-repeat" name="repeat" value={repeat} onChange={(e) => setRepeat(e.target.value)}>
                <option value="none">Não repete</option>
                <option value="daily">Todo dia</option>
                <option value="weekdays">Dias úteis (seg a sex)</option>
                <option value="weekly">Toda semana, em dias específicos</option>
                <option value="monthly">Todo mês, no mesmo dia</option>
              </NativeSelect>
              {repeat === "weekly" ? (
                <div className="flex flex-wrap gap-1.5 pt-1" role="group" aria-label="Dias da semana">
                  {WEEKDAYS_SHORT.map((d, i) => (
                    <label key={d}>
                      <input type="checkbox" name="weekdays" value={i} className="peer sr-only" />
                      <span className="grid h-11 w-12 cursor-pointer place-items-center rounded-md border border-input text-sm font-semibold capitalize text-muted-foreground peer-checked:border-transparent peer-checked:bg-line-tarefas peer-checked:text-background peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
                        {d}
                      </span>
                    </label>
                  ))}
                </div>
              ) : null}
              {repeat === "monthly" ? <p className="text-xs text-muted-foreground">Repete no dia do mês da data escolhida (ou de hoje). Dia 31 vira o último dia em meses menores.</p> : null}
            </div>
          ) : null}
          <div className="grid gap-2">
            <Label htmlFor="t-notes">Nota <span className="font-normal text-muted-foreground">(opcional)</span></Label>
            <Textarea id="t-notes" name="notes" defaultValue={task?.notes ?? ""} rows={2} />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : null}
              {editing ? "Salvar" : "Criar tarefa"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function priorityDot(p: number) {
  return cn("inline-block size-2 rounded-full", p === 1 ? "bg-attention" : p === 2 ? "bg-muted-foreground/60" : "bg-transparent ring-1 ring-muted-foreground/50");
}
