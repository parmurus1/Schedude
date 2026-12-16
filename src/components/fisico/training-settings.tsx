"use client";

import { useActionState, useState, useTransition } from "react";
import { Loader2, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { regeneratePlan, saveTrainingSettings } from "@/lib/actions/training";
import type { ActionResult } from "@/lib/data/types";
import { EquipmentPicker, WeekdayPicker } from "./weekday-picker";

export function TrainingSettingsButton({ weekdays, equipment, pushupMax }: { weekdays: number[]; equipment: string[]; pushupMax: number | null }) {
  const [open, setOpen] = useState(false);
  const [, action, pending] = useActionState<ActionResult | null, FormData>(async (prev, fd) => {
    const r = await saveTrainingSettings(prev, fd);
    if (r.ok) {
      toast.success(r.message);
      setOpen(false);
    } else toast.error(r.error);
    return r;
  }, null);
  const [regen, startRegen] = useTransition();
  return (
    <>
      <Button size="icon" variant="ghost" aria-label="Preferências de treino" onClick={() => setOpen(true)}>
        <Settings2 />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Preferências de treino</DialogTitle>
            <DialogDescription>Mudou a rotina ou ganhou equipamento? Ajuste aqui.</DialogDescription>
          </DialogHeader>
          <form action={action} className="grid gap-5">
            <div className="grid gap-2">
              <span className="text-sm font-semibold">Dias de treino</span>
              <WeekdayPicker defaultValue={weekdays} />
            </div>
            <div className="grid gap-2">
              <span className="text-sm font-semibold">Equipamento</span>
              <EquipmentPicker defaultValue={equipment} />
            </div>
            <div className="grid max-w-56 gap-2">
              <Label htmlFor="ts-push">Máx. de flexões (novo teste)</Label>
              <Input id="ts-push" name="pushup_max" inputMode="numeric" defaultValue={pushupMax ?? ""} className="tabular" />
            </div>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : null}Salvar
            </Button>
          </form>
          <div className="mt-2 border-t pt-4">
            <p className="mb-2 text-sm text-muted-foreground">Recriar o plano volta os exercícios ao ponto de partida (o histórico fica guardado).</p>
            <Button
              variant="secondary"
              disabled={regen}
              onClick={() =>
                window.confirm("Recriar o plano a partir do zero?") &&
                startRegen(async () => {
                  const r = await regeneratePlan(3);
                  if (r.ok) {
                    toast.success(r.message);
                    setOpen(false);
                  } else toast.error(r.error);
                })
              }
            >
              Recriar plano de 3 dias
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function UnlockFourDays({ weeks, active }: { weeks: number; active: boolean }) {
  const [pending, start] = useTransition();
  if (active) return null;
  const ready = weeks >= 4;
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="font-bold">Fase 2 · 4 dias (superior/inferior)</p>
      <p className="mt-1 text-sm text-muted-foreground">
        {ready
          ? "Você completou 4 semanas seguidas com 3 treinos. Se quiser, já dá para passar para 4 dias. Opcional: 3 dias bem feitos continuam ótimos."
          : `Libera depois de 4 semanas seguidas com 3 treinos. Você está com ${weeks} ${weeks === 1 ? "semana" : "semanas"}.`}
      </p>
      <div className="mt-3 flex gap-1" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={i < weeks ? "h-2 flex-1 rounded-full bg-line-fisico" : "h-2 flex-1 rounded-full bg-muted"} />
        ))}
      </div>
      {ready ? (
        <Button
          className="mt-3"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await regeneratePlan(4);
              if (r.ok) toast.success(r.message);
              else toast.error(r.error);
            })
          }
        >
          Passar para 4 dias
        </Button>
      ) : null}
    </div>
  );
}
