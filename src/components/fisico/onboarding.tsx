"use client";

import { useActionState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { saveOnboarding } from "@/lib/actions/training";
import type { ActionResult } from "@/lib/data/types";
import { ACTIVITY } from "@/lib/nutrition/targets";
import { EquipmentPicker, WeekdayPicker } from "./weekday-picker";

type Defaults = { height_cm: number | null; weight_kg: number | null; age_years: number | null; sex: string | null; pushup_max: number | null; training_weekdays: number[]; equipment: string[] };

export function OnboardingForm({ d }: { d: Defaults }) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(saveOnboarding, null);
  useEffect(() => {
    if (state && !state.ok) toast.error(state.error);
    if (state?.ok) toast.success(state.message);
  }, [state]);
  const v = (x: number | null) => (x == null ? "" : String(x).replace(".", ","));

  return (
    <form action={action} className="grid gap-6">
      <div className="rounded-xl border border-line-fisico/40 bg-line-fisico/10 p-4 text-sm leading-relaxed">
        <p className="font-bold">Vamos montar seu treino em casa.</p>
        <p className="text-muted-foreground">
          Sem equipamento, 3 dias por semana, até 1 hora. Começa leve de propósito: no primeiro mês a meta é aparecer e aprender os movimentos. O app sobe a dificuldade quando você estiver pronto.
        </p>
      </div>

      <fieldset className="grid gap-4">
        <legend className="mb-2 text-sm font-bold uppercase tracking-[0.06em] text-muted-foreground">Você</legend>
        <div className="grid grid-cols-3 gap-3">
          <div className="grid gap-2">
            <Label htmlFor="o-h">Altura (cm)</Label>
            <Input id="o-h" name="height_cm" inputMode="decimal" required defaultValue={v(d.height_cm)} className="tabular" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="o-w">Peso (kg)</Label>
            <Input id="o-w" name="weight_kg" inputMode="decimal" defaultValue={v(d.weight_kg)} className="tabular" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="o-a">Idade</Label>
            <Input id="o-a" name="age_years" inputMode="numeric" required defaultValue={v(d.age_years)} className="tabular" />
          </div>
        </div>
        <p className="-mt-2 text-xs text-muted-foreground">O peso só serve para estimar calorias e proteína. Não precisa se pesar de novo, a não ser que queira (no máximo 1× por semana).</p>
        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-2">
            <Label htmlFor="o-sex">Sexo (para a fórmula)</Label>
            <NativeSelect id="o-sex" name="sex" defaultValue={d.sex ?? "masculino"}>
              <option value="masculino">Masculino</option>
              <option value="feminino">Feminino</option>
            </NativeSelect>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="o-act">Rotina fora do treino</Label>
            <NativeSelect id="o-act" name="activity_level" defaultValue="moderado">
              {Object.entries(ACTIVITY).map(([k, a]) => (
                <option key={k} value={k}>{a.label}</option>
              ))}
            </NativeSelect>
          </div>
        </div>
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="mb-2 text-sm font-bold uppercase tracking-[0.06em] text-muted-foreground">Treino</legend>
        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-2">
            <Label htmlFor="o-lvl">Nível</Label>
            <NativeSelect id="o-lvl" name="training_level" defaultValue="iniciante">
              <option value="iniciante">Iniciante (sem rotina de treino)</option>
              <option value="intermediario">Intermediário (treino há meses)</option>
              <option value="avancado">Avançado</option>
            </NativeSelect>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="o-push">Máx. de flexões seguidas</Label>
            <Input id="o-push" name="pushup_max" inputMode="numeric" defaultValue={v(d.pushup_max)} className="tabular" />
          </div>
        </div>
        <div className="grid gap-2">
          <span className="text-sm font-semibold">Dias de treino (3 recomendados)</span>
          <WeekdayPicker defaultValue={d.training_weekdays} />
        </div>
        <div className="grid gap-2">
          <span className="text-sm font-semibold">O que você tem em casa</span>
          <EquipmentPicker defaultValue={d.equipment} />
        </div>
      </fieldset>

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : null}Montar meu treino
      </Button>
    </form>
  );
}
