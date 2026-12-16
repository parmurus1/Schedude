"use client";

import { useRef, useState, useTransition } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { deleteMeasurement, saveMeasurement } from "@/lib/actions/nutrition";
import { uploadPhoto } from "@/lib/storage/upload";

export function MeasurementForm({ today }: { today: string }) {
  const form = useRef<HTMLFormElement>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      ref={form}
      className="grid gap-4 rounded-xl border bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          try {
            if (photo) fd.set("photo_path", await uploadPhoto("progress-photos", photo, String(fd.get("date") || today)));
          } catch (err) {
            return void toast.error((err as Error).message);
          }
          const r = await saveMeasurement(null, fd);
          if (r.ok) {
            toast.success(r.message);
            form.current?.reset();
            setPhoto(null);
          } else toast.error(r.error);
        });
      }}
    >
      <div className="grid max-w-48 gap-1.5">
        <Label htmlFor="m-date">Dia</Label>
        <Input id="m-date" name="date" type="date" defaultValue={today} max={today} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {(
          [
            ["waist_cm", "Cintura (cm)"],
            ["chest_cm", "Peito (cm)"],
            ["arm_cm", "Braço (cm)"],
            ["thigh_cm", "Coxa (cm)"],
            ["weight_kg", "Peso (kg) · opcional"],
          ] as const
        ).map(([k, l]) => (
          <div key={k} className="grid gap-1.5">
            <Label htmlFor={`m-${k}`} className="text-xs">{l}</Label>
            <Input id={`m-${k}`} name={k} inputMode="decimal" className="tabular" />
          </div>
        ))}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="m-notes">Como está se sentindo? <span className="font-normal text-muted-foreground">(opcional)</span></Label>
        <Textarea id="m-notes" name="notes" rows={2} maxLength={500} placeholder="Ex.: camiseta mais justa no braço, mais disposição de manhã" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button asChild variant="secondary">
          <label className="cursor-pointer">
            <Camera /> {photo ? "Trocar foto" : "Foto de progresso"}
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
          </label>
        </Button>
        {photo ? <span className="truncate text-sm text-muted-foreground">{photo.name}</span> : null}
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : null}Salvar registro
      </Button>
    </form>
  );
}

export function DeleteMeasurementButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      size="icon"
      variant="ghost"
      aria-label="Apagar registro"
      disabled={pending}
      onClick={() =>
        window.confirm("Apagar este registro (e a foto, se houver)?") &&
        start(async () => {
          const r = await deleteMeasurement(id);
          if (r.ok) toast.success(r.message);
          else toast.error(r.error);
        })
      }
    >
      <Trash2 className="size-4 text-muted-foreground" />
    </Button>
  );
}
