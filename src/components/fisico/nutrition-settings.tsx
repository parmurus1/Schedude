"use client";

import { useActionState, useState } from "react";
import { Loader2, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { saveNutritionSettings } from "@/lib/actions/nutrition";
import type { ActionResult } from "@/lib/data/types";
import { int } from "@/lib/format";
import { ACTIVITY, FLOOR_OFFSET, checkOffset } from "@/lib/nutrition/targets";

const PRESETS = [
  { v: 0, label: "Manutenção", hint: "come o que gasta" },
  { v: 150, label: "Leve superávit +150", hint: "recomposição (padrão)" },
  { v: 200, label: "Leve superávit +200", hint: "se o treino estiver puxado" },
];

export function NutritionSettingsButton({ offset, proteinPerKg, activity, tdee }: { offset: number; proteinPerKg: number; activity: string; tdee: number | null }) {
  const [open, setOpen] = useState(false);
  const [off, setOff] = useState(String(offset));
  const offNum = Number(off.replace(",", "."));
  const check = checkOffset(Math.round(offNum));
  const [, action, pending] = useActionState<ActionResult | null, FormData>(async (prev, fd) => {
    const r = await saveNutritionSettings(prev, fd);
    if (r.ok) {
      toast.success(r.message);
      setOpen(false);
    } else toast.error(r.error);
    return r;
  }, null);

  return (
    <>
      <Button size="icon" variant="ghost" aria-label="Ajustar metas" onClick={() => setOpen(true)}>
        <SlidersHorizontal />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajustar metas</DialogTitle>
            <DialogDescription>Estimativas para orientar, não para cumprir à risca. Recomposição funciona melhor com manutenção ou leve superávit + proteína.</DialogDescription>
          </DialogHeader>
          <form action={action} className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="ns-act">Rotina (fora o treino)</Label>
              <NativeSelect id="ns-act" name="activity_level" defaultValue={activity}>
                {Object.entries(ACTIVITY).map(([k, a]) => (
                  <option key={k} value={k}>{a.label} — {a.hint}</option>
                ))}
              </NativeSelect>
            </div>
            <fieldset className="grid gap-2">
              <legend className="mb-1 text-sm font-semibold">Ajuste sobre o gasto estimado{tdee ? ` (${int(tdee)} kcal)` : ""}</legend>
              <div className="grid gap-1.5">
                {PRESETS.map((p) => (
                  <label key={p.v} className="flex min-h-11 items-center gap-3 rounded-md border px-3 text-sm has-[:checked]:border-line-fisico has-[:checked]:bg-line-fisico/10">
                    <input type="radio" name="preset" checked={offNum === p.v} onChange={() => setOff(String(p.v))} className="accent-[var(--line-fisico)]" />
                    <span className="font-semibold">{p.label}</span>
                    <span className="text-muted-foreground">· {p.hint}</span>
                  </label>
                ))}
              </div>
              <div className="grid max-w-48 gap-1.5">
                <Label htmlFor="ns-off">Outro valor (kcal)</Label>
                <Input id="ns-off" name="calorie_offset" inputMode="numeric" value={off} onChange={(e) => setOff(e.target.value)} className="tabular" />
              </div>
              {!check.ok ? <p className="rounded-md bg-attention-soft px-3 py-2 text-sm text-attention">{check.reason}</p> : null}
              <p className="text-xs text-muted-foreground">Limite do app: nunca abaixo de {FLOOR_OFFSET} kcal do gasto estimado.</p>
            </fieldset>
            <div className="grid max-w-56 gap-1.5">
              <Label htmlFor="ns-prot">Proteína (g por kg)</Label>
              <NativeSelect id="ns-prot" name="protein_g_per_kg" defaultValue={String(proteinPerKg)}>
                {["1.6", "1.7", "1.8", "1.9", "2"].map((v) => <option key={v} value={v}>{v.replace(".", ",")} g/kg</option>)}
              </NativeSelect>
            </div>
            <Button type="submit" disabled={pending || !check.ok}>
              {pending ? <Loader2 className="animate-spin" /> : null}Salvar
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
