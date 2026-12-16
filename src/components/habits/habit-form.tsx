"use client";

import { useActionState, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { saveHabit } from "@/lib/actions/habits";
import type { ActionResult, Habit } from "@/lib/data/types";
import { WEEKDAYS_SHORT } from "@/lib/dates";
import { HABIT_ICONS } from "./habit-icon";

export function HabitFormDialog({ open, onOpenChange, habit }: { open: boolean; onOpenChange: (o: boolean) => void; habit?: Habit | null }) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(saveHabit, null);
  const [icon, setIcon] = useState(habit?.icon ?? "check");
  const [weekendRest, setWeekendRest] = useState(habit?.weekend_rest ?? false);
  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(state.message ?? "Salvo.");
      onOpenChange(false);
    } else toast.error(state.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  const days = habit?.required_weekdays ?? [0, 1, 2, 3, 4, 5, 6];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{habit ? "Editar hábito" : "Novo hábito"}</DialogTitle>
          <DialogDescription>Escreva o que você faz, em forma positiva. Ex.: “comi fruta ou verdura hoje”.</DialogDescription>
        </DialogHeader>
        <form action={action} className="grid gap-4">
          {habit ? <input type="hidden" name="id" value={habit.id} /> : null}
          <input type="hidden" name="icon" value={icon} />
          <div className="grid gap-2">
            <Label htmlFor="h-name">Hábito</Label>
            <Input id="h-name" name="name" defaultValue={habit?.name ?? ""} required maxLength={80} />
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Ícone</legend>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(HABIT_ICONS).map(([k, Icon]) => (
                <button
                  key={k}
                  type="button"
                  aria-label={k}
                  aria-pressed={icon === k}
                  onClick={() => setIcon(k)}
                  className="grid size-11 place-items-center rounded-md border border-input text-muted-foreground aria-pressed:border-transparent aria-pressed:bg-line-constancia aria-pressed:text-background"
                >
                  <Icon className="size-4" />
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Dias em que conta</legend>
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS_SHORT.map((d, i) => (
                <label key={d}>
                  <input type="checkbox" name="required_weekdays" value={i} defaultChecked={days.includes(i)} className="peer sr-only" />
                  <span className="grid h-11 w-12 cursor-pointer place-items-center rounded-md border border-input text-sm font-semibold capitalize text-muted-foreground peer-checked:border-transparent peer-checked:bg-line-constancia peer-checked:text-background peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
                    {d}
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">Dias fora daqui são folga: não contam e não quebram a sequência.</p>
          </fieldset>
          <label className="flex min-h-11 items-center justify-between gap-3">
            <span>
              <span className="block text-sm font-medium">Folga automática no fim de semana</span>
              <span className="block text-xs text-muted-foreground">Sábado e domingo nunca quebram a sequência.</span>
            </span>
            <Switch name="weekend_rest" checked={weekendRest} onCheckedChange={setWeekendRest} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="h-jokers">Coringas por mês</Label>
              <NativeSelect id="h-jokers" name="jokers_per_month" defaultValue={String(habit?.jokers_per_month ?? 2)}>
                {[0, 1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
              </NativeSelect>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="h-rem">Lembrete <span className="font-normal text-muted-foreground">(opcional)</span></Label>
              <Input id="h-rem" name="reminder_time" type="time" defaultValue={habit?.reminder_time?.slice(0, 5) ?? ""} />
            </div>
          </div>
          <p className="-mt-2 text-xs text-muted-foreground">Coringa: um dia que passou em branco é protegido automaticamente, até esse limite por mês.</p>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={pending}>{pending ? <Loader2 className="animate-spin" /> : null}Salvar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
