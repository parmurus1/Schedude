"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { deleteEvent, saveEvent } from "@/lib/actions/events";
import type { ActionResult, EventRow } from "@/lib/data/types";
import { addDaysISO, fmtTime, toISODate } from "@/lib/dates";

export function EventFormDialog({
  open,
  onOpenChange,
  event,
  defaultDate,
  defaultTime,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  event?: EventRow | null;
  defaultDate: string;
  defaultTime?: string;
}) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(saveEvent, null);
  const [allDay, setAllDay] = useState(event?.all_day ?? false);
  const [deleting, startDelete] = useTransition();

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(state.message ?? "Salvo.");
      onOpenChange(false);
    } else toast.error(state.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const startDate = event ? toISODate(new Date(event.start_at)) : defaultDate;
  const endDate = event?.all_day ? addDaysISO(toISODate(new Date(event.end_at)), -1) : startDate;
  const startTime = event && !event.all_day ? fmtTime(event.start_at) : (defaultTime ?? "");
  const endTime = event && !event.all_day ? fmtTime(event.end_at) : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{event ? "Editar evento" : "Novo evento"}</DialogTitle>
        </DialogHeader>
        <form action={action} className="grid gap-4">
          {event ? <input type="hidden" name="id" value={event.id} /> : null}
          <div className="grid gap-2">
            <Label htmlFor="e-title">Nome</Label>
            <Input id="e-title" name="title" defaultValue={event?.title ?? ""} required maxLength={200} autoFocus={!event} />
          </div>
          <label className="flex min-h-11 items-center justify-between gap-3">
            <span className="text-sm font-medium">Dia inteiro</span>
            <Switch name="all_day" checked={allDay} onCheckedChange={setAllDay} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="e-date">{allDay ? "De" : "Data"}</Label>
              <Input id="e-date" name="date" type="date" defaultValue={startDate} required />
            </div>
            {allDay ? (
              <div className="grid gap-2">
                <Label htmlFor="e-end-date">Até</Label>
                <Input id="e-end-date" name="end_date" type="date" defaultValue={endDate} />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <div className="grid gap-2">
                  <Label htmlFor="e-start">Início</Label>
                  <Input id="e-start" name="start_time" type="time" defaultValue={startTime} required className="px-2" />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="e-end">Fim</Label>
                  <Input id="e-end" name="end_time" type="time" defaultValue={endTime} className="px-2" />
                </div>
              </div>
            )}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="e-loc">Local <span className="font-normal text-muted-foreground">(opcional)</span></Label>
            <Input id="e-loc" name="location" defaultValue={event?.location ?? ""} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="e-notes">Nota <span className="font-normal text-muted-foreground">(opcional)</span></Label>
            <Textarea id="e-notes" name="notes" defaultValue={event?.notes ?? ""} rows={2} />
          </div>
          <DialogFooter>
            {event ? (
              <Button
                type="button"
                variant="ghost"
                className="text-destructive sm:mr-auto"
                disabled={deleting}
                onClick={() =>
                  startDelete(async () => {
                    const r = await deleteEvent(event.id);
                    if (r.ok) {
                      toast.success(r.message ?? "Apagado.");
                      onOpenChange(false);
                    } else toast.error(r.error);
                  })
                }
              >
                <Trash2 /> Apagar
              </Button>
            ) : null}
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : null}
              Salvar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
