"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { deleteUserMeal, saveUserMeal } from "@/lib/actions/nutrition";
import { int, parseBRNumber } from "@/lib/format";
import { MEAL_TYPES, type MealType } from "@/lib/nutrition/meals";
import { portion } from "@/lib/nutrition/targets";
import { FoodSearch } from "./food-search";

type Per100 = { kcal: number; protein_g: number; carbs_g: number; fat_g: number };
export type BuilderItem = { kind: "taco" | "user"; id: string; name: string; grams: string; per100: Per100 };
export type EditableMeal = { id: string; name: string; default_meal_type: string | null; items: { kind: "taco" | "user"; id: string; name: string; grams: number; per100: Per100 }[] };

/** Montar prato salvo: o "prato de sempre" da casa, com os gramas de cada coisa. */
export function MealBuilderDialog({ open, onOpenChange, date, defaultMeal, meal }: { open: boolean; onOpenChange: (o: boolean) => void; date: string; defaultMeal: MealType; meal?: EditableMeal }) {
  const [name, setName] = useState(meal?.name ?? "");
  const [type, setType] = useState<string>(meal?.default_meal_type ?? defaultMeal);
  const [items, setItems] = useState<BuilderItem[]>(meal?.items.map((i) => ({ ...i, grams: String(i.grams).replace(".", ",") })) ?? []);
  const [pending, start] = useTransition();

  const tot = items.reduce(
    (a, i) => {
      const g = parseBRNumber(i.grams);
      const n = portion(i.per100, Number.isFinite(g) ? g : 0);
      return { kcal: a.kcal + n.kcal, protein: a.protein + n.protein_g };
    },
    { kcal: 0, protein: 0 },
  );

  function save(logNow: boolean) {
    const parsed = items.map((i) => ({ kind: i.kind, id: i.id, grams: parseBRNumber(i.grams) }));
    if (parsed.some((i) => !(i.grams > 0))) return void toast.error("Confira os gramas de cada item.");
    start(async () => {
      const r = await saveUserMeal({
        id: meal?.id,
        name,
        default_meal_type: (type as MealType) ?? null,
        items: parsed,
        logNow: logNow ? { date, meal_type: type as MealType } : null,
      });
      if (r.ok) {
        toast.success(logNow ? `Prato salvo e registrado.` : r.message);
        onOpenChange(false);
      } else toast.error(r.error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{meal ? "Editar prato" : "Montar prato"}</DialogTitle>
          <DialogDescription>Monte uma vez o que costuma ser servido; nas próximas é um toque (e dá para ajustar a porção).</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-[1fr_9rem] gap-2">
          <div className="grid gap-1.5">
            <Label htmlFor="mb-name">Nome do prato</Label>
            <Input id="mb-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Almoço de sempre" maxLength={80} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="mb-type">Costuma ser</Label>
            <NativeSelect id="mb-type" value={type} onChange={(e) => setType(e.target.value)}>
              {MEAL_TYPES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </NativeSelect>
          </div>
        </div>

        {items.length ? (
          <ul className="divide-y rounded-lg border">
            {items.map((it, k) => (
              <li key={`${it.kind}-${it.id}-${k}`} className="flex items-center gap-2 py-1.5 pl-3 pr-1">
                <span className="min-w-0 flex-1 text-sm font-semibold leading-snug">{it.name}</span>
                <Input
                  aria-label={`Gramas de ${it.name}`}
                  inputMode="decimal"
                  value={it.grams}
                  onChange={(e) => setItems(items.map((x, j) => (j === k ? { ...x, grams: e.target.value } : x)))}
                  className="tabular h-10 w-20 text-right"
                />
                <span className="text-xs text-muted-foreground">g</span>
                <Button size="icon" variant="ghost" aria-label={`Tirar ${it.name}`} onClick={() => setItems(items.filter((_, j) => j !== k))}>
                  <Trash2 className="size-4 text-muted-foreground" />
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        <p className="tabular text-sm">
          Total: <strong>{int(tot.kcal)} kcal</strong> · {int(tot.protein)} g proteína
        </p>

        <div className="grid gap-1.5">
          <span className="text-sm font-semibold">Adicionar alimento</span>
          <FoodSearch
            key={items.length}
            onPick={(f) => setItems([...items, { kind: f.kind, id: f.id, name: f.name, grams: String(f.serving_g ?? 100), per100: { kcal: f.kcal, protein_g: f.protein_g, carbs_g: f.carbs_g, fat_g: f.fat_g } }])}
          />
        </div>

        <div className="flex flex-wrap justify-between gap-2 pt-1">
          {meal ? (
            <Button
              variant="ghost"
              disabled={pending}
              onClick={() =>
                window.confirm(`Apagar o prato "${meal.name}"? Os registros antigos continuam no diário.`) &&
                start(async () => {
                  const r = await deleteUserMeal(meal.id);
                  if (r.ok) {
                    toast.success(r.message);
                    onOpenChange(false);
                  } else toast.error(r.error);
                })
              }
            >
              Apagar
            </Button>
          ) : (
            <span />
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" disabled={pending || !items.length || !name.trim()} onClick={() => save(false)}>
              Só salvar
            </Button>
            <Button disabled={pending || !items.length || !name.trim()} onClick={() => save(true)}>
              {pending ? <Loader2 className="animate-spin" /> : null}Salvar e registrar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
