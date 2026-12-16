"use client";

import { useState, useTransition } from "react";
import { Camera, Loader2, Plus, Sparkles, Trash2, UtensilsCrossed } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { estimateMealPhoto, type MealSuggestion } from "@/lib/actions/jarvis";
import { deleteFoodLog, updateFoodLog } from "@/lib/actions/nutrition";
import { int, num, parseBRNumber } from "@/lib/format";
import { MEAL_LABEL, MEAL_TYPES, type MealType } from "@/lib/nutrition/meals";
import { AddFoodDialog, type SavedMealLite } from "./add-food";
import { MealBuilderDialog, type EditableMeal } from "./meal-builder";

export type LogItem = {
  id: string;
  meal_type: string;
  name: string;
  grams: number | null;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  photoUrl: string | null;
  items: { name: string; grams: number }[] | null;
};

type Props = {
  date: string;
  defaultMeal: MealType;
  logs: LogItem[];
  savedMeals: (SavedMealLite & { editable: EditableMeal })[];
  aiEnabled: boolean;
  openAdd?: boolean;
};

export function FoodDay({ date, defaultMeal, logs, savedMeals, aiEnabled, openAdd }: Props) {
  const [add, setAdd] = useState<{ meal: MealType } | null>(openAdd ? { meal: defaultMeal } : null);
  const [builder, setBuilder] = useState<{ meal?: EditableMeal } | null>(null);
  const [editing, setEditing] = useState<LogItem | null>(null);

  const groups = MEAL_TYPES.map((m) => ({ ...m, logs: logs.filter((l) => l.meal_type === m.value) })).filter((g) => g.logs.length || ["cafe", "almoco", "lanche", "jantar"].includes(g.value));

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <Button size="lg" onClick={() => setAdd({ meal: defaultMeal })}>
          <Plus /> Registrar comida
        </Button>
        <Button size="lg" variant="secondary" onClick={() => setBuilder({})}>
          <UtensilsCrossed /> Montar prato
        </Button>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4">
        {groups.map((g) => {
          const kcal = g.logs.reduce((a, l) => a + l.kcal, 0);
          return (
            <section key={g.value} aria-label={g.label} className="min-w-0">
              <div className="mb-1.5 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-[0.06em] text-muted-foreground">
                  {g.label}
                  {g.logs.length ? <span className="tabular ml-2 font-semibold normal-case tracking-normal">{int(kcal)} kcal</span> : null}
                </h3>
                <Button size="sm" variant="ghost" onClick={() => setAdd({ meal: g.value })} aria-label={`Adicionar em ${g.label}`}>
                  <Plus />
                </Button>
              </div>
              {g.logs.length === 0 ? (
                <p className="rounded-lg border border-dashed px-4 py-3 text-sm text-muted-foreground">Nada anotado.</p>
              ) : (
                <ul className="divide-y rounded-xl border bg-card">
                  {g.logs.map((l) => (
                    <li key={l.id}>
                      <button type="button" onClick={() => setEditing(l)} className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left" aria-label={`Editar ${l.name}`}>
                        {l.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={l.photoUrl} alt="" className="size-10 shrink-0 rounded-md object-cover" />
                        ) : null}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{l.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {l.items ? l.items.map((i) => i.name.split(",")[0]).join(" · ") : l.grams ? `${num(l.grams)} g` : l.photoUrl && l.kcal === 0 ? "sem valores · toque para completar" : "valores informados"}
                          </span>
                        </span>
                        <span className="tabular shrink-0 text-right text-sm">
                          <strong>{int(l.kcal)}</strong> <span className="text-xs text-muted-foreground">kcal</span>
                          <span className="block text-xs text-muted-foreground">{num(l.protein_g)} g prot</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      {add ? (
        <AddFoodDialog
          open
          onOpenChange={(o) => !o && setAdd(null)}
          date={date}
          defaultMeal={add.meal}
          savedMeals={savedMeals}
          aiEnabled={aiEnabled}
          onBuildMeal={() => {
            setAdd(null);
            setBuilder({});
          }}
        />
      ) : null}
      {builder ? <MealBuilderDialog open onOpenChange={(o) => !o && setBuilder(null)} date={date} defaultMeal={defaultMeal} meal={builder.meal} /> : null}
      {editing ? <EditLogDialog log={editing} aiEnabled={aiEnabled} onClose={() => setEditing(null)} /> : null}

      {savedMeals.length ? (
        <section className="mt-8">
          <h3 className="mb-1.5 text-xs font-bold uppercase tracking-[0.06em] text-muted-foreground">Pratos salvos</h3>
          <ul className="flex flex-wrap gap-2">
            {savedMeals.map((m) => (
              <li key={m.id}>
                <Button variant="secondary" size="sm" onClick={() => setBuilder({ meal: m.editable })}>
                  {m.name}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

function EditLogDialog({ log, aiEnabled, onClose }: { log: LogItem; aiEnabled: boolean; onClose: () => void }) {
  const simple = !log.items && log.grams != null;
  const [grams, setGrams] = useState(log.grams != null ? String(log.grams).replace(".", ",") : "");
  const [vals, setVals] = useState({ name: log.name, kcal: String(log.kcal), protein_g: String(log.protein_g), carbs_g: String(log.carbs_g), fat_g: String(log.fat_g) });
  const [pending, start] = useTransition();
  const [estimating, startEstimate] = useTransition();
  const [suggestion, setSuggestion] = useState<MealSuggestion | null>(null);
  const estimate = () =>
    startEstimate(async () => {
      const r = await estimateMealPhoto(log.id);
      if (!r.ok) return void toast.error(r.error);
      const s = r.suggestion;
      const f = (v: number) => String(v).replace(".", ",");
      setSuggestion(s);
      setVals({ name: s.name, kcal: f(s.kcal), protein_g: f(s.protein_g), carbs_g: f(s.carbs_g), fat_g: f(s.fat_g) });
    });
  const done = (r: { ok: boolean; message?: string; error?: string }) => {
    if (r.ok) {
      toast.success(r.message);
      onClose();
    } else toast.error(r.error);
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{log.name}</DialogTitle>
        </DialogHeader>
        {log.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={log.photoUrl} alt={`Foto de ${log.name}`} className="max-h-64 w-full rounded-lg object-cover" />
        ) : null}
        <p className="text-sm text-muted-foreground">{MEAL_LABEL[log.meal_type as MealType]}</p>
        {log.items ? (
          <ul className="tabular text-sm text-muted-foreground">
            {log.items.map((i, k) => <li key={k}>{i.name} · {int(i.grams)} g</li>)}
          </ul>
        ) : null}
        {simple ? (
          <div className="grid max-w-48 gap-1.5">
            <Label htmlFor="el-g">Gramas</Label>
            <Input id="el-g" inputMode="decimal" value={grams} onChange={(e) => setGrams(e.target.value)} className="tabular" />
            <p className="text-xs text-muted-foreground">Os valores são recalculados pela proporção.</p>
          </div>
        ) : !log.items ? (
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="el-name">Nome</Label>
              <Input id="el-name" value={vals.name} onChange={(e) => setVals({ ...vals, name: e.target.value })} />
            </div>
            <div className="grid grid-cols-4 gap-2">
              {(
                [
                  ["kcal", "kcal"],
                  ["protein_g", "Prot. g"],
                  ["carbs_g", "Carbo g"],
                  ["fat_g", "Gord. g"],
                ] as const
              ).map(([k, l]) => (
                <div key={k} className="grid gap-1.5">
                  <Label htmlFor={`el-${k}`} className="text-xs">{l}</Label>
                  <Input id={`el-${k}`} inputMode="decimal" value={vals[k]} onChange={(e) => setVals({ ...vals, [k]: e.target.value })} className="tabular px-2" />
                </div>
              ))}
            </div>
            {suggestion ? (
              <div className="rounded-md bg-surface-2 px-3 py-2 text-xs text-muted-foreground">
                <p className="font-semibold text-foreground">Sugestão da IA (confiança {suggestion.confidence}). Confira e ajuste antes de salvar.</p>
                <p className="mt-1">{suggestion.items.map((i) => `${i.name} ~${int(i.grams)} g`).join(" · ")}</p>
                <p className="mt-1">É uma estimativa, não prescrição.</p>
              </div>
            ) : log.photoUrl && aiEnabled ? (
              <Button type="button" variant="secondary" size="sm" className="justify-self-start" disabled={estimating} onClick={estimate}>
                {estimating ? <Loader2 className="animate-spin" /> : <Sparkles />}
                {estimating ? "Olhando a foto…" : "Estimar com IA"}
              </Button>
            ) : log.photoUrl && log.kcal === 0 ? (
              <p className="flex gap-2 text-xs text-muted-foreground">
                <Camera className="size-3.5 shrink-0" aria-hidden /> Olhe a foto e preencha uma estimativa, se quiser. Deixar em branco também vale.
              </p>
            ) : null}
          </div>
        ) : (
          <p className="tabular text-sm">
            {int(log.kcal)} kcal · {num(log.protein_g)} g proteína
          </p>
        )}
        <div className="flex justify-between gap-2">
          <Button variant="ghost" disabled={pending} onClick={() => start(async () => done(await deleteFoodLog(log.id)))}>
            <Trash2 /> Apagar
          </Button>
          {!log.items ? (
            <Button
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const n = (s: string) => parseBRNumber(s);
                  done(
                    simple
                      ? await updateFoodLog(log.id, { grams: n(grams) })
                      : await updateFoodLog(log.id, { name: vals.name, kcal: n(vals.kcal), protein_g: n(vals.protein_g), carbs_g: n(vals.carbs_g), fat_g: n(vals.fat_g) }),
                  );
                })
              }
            >
              {pending ? <Loader2 className="animate-spin" /> : null}Salvar
            </Button>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
