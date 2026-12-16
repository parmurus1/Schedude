"use client";

import { useCallback, useState, useTransition } from "react";
import { Camera, ChevronLeft, Loader2, ScanBarcode, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { logFood, logManual, logSavedMeal, lookupBarcode, saveUserFood } from "@/lib/actions/nutrition";
import type { ActionResult } from "@/lib/data/types";
import { int, num, parseBRNumber } from "@/lib/format";
import { MEAL_TYPES, type MealType } from "@/lib/nutrition/meals";
import { portion } from "@/lib/nutrition/targets";
import { uploadPhoto } from "@/lib/storage/upload";
import { BarcodeScanner, canScan } from "./barcode-scanner";
import { FoodSearch, type FoodHit } from "./food-search";

export type SavedMealLite = { id: string; name: string; kcal: number; protein_g: number; items: { name: string; grams: number }[]; default_meal_type: string | null };
type Tab = "buscar" | "pratos" | "codigo" | "manual";

type Props = {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  date: string;
  defaultMeal: MealType;
  savedMeals: SavedMealLite[];
  initialTab?: Tab;
  aiEnabled: boolean;
  onBuildMeal: () => void;
};

export function AddFoodDialog({ open, onOpenChange, date, defaultMeal, savedMeals, initialTab, aiEnabled, onBuildMeal }: Props) {
  const [tab, setTab] = useState<Tab>(initialTab ?? (savedMeals.length ? "pratos" : "buscar"));
  const [meal, setMeal] = useState<MealType>(defaultMeal);
  const [photo, setPhoto] = useState<File | null>(null);
  const [pending, start] = useTransition();

  /** Envia a foto (se houver) e roda a ação com o caminho. */
  function run(fn: (photoPath: string | null) => Promise<ActionResult>) {
    start(async () => {
      let path: string | null = null;
      try {
        if (photo) path = await uploadPhoto("meal-photos", photo, date);
      } catch (e) {
        toast.error((e as Error).message);
        return;
      }
      const r = await fn(path);
      if (r.ok) {
        toast.success(r.message);
        onOpenChange(false);
      } else toast.error(r.error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Registrar comida</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-[1fr_auto] items-end gap-2">
          <div className="grid gap-1.5">
            <Label htmlFor="af-meal">Refeição</Label>
            <NativeSelect id="af-meal" value={meal} onChange={(e) => setMeal(e.target.value as MealType)}>
              {MEAL_TYPES.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </NativeSelect>
          </div>
          <PhotoPicker photo={photo} onChange={setPhoto} />
        </div>
        {photo ? (
          <p className="text-xs text-muted-foreground">
            A foto fica salva junto do registro.{" "}
            {aiEnabled ? "A sugestão por IA aparece no registro para você confirmar." : "Estimar pela foto exige IA (opcional, em Configurações)."}
          </p>
        ) : null}

        <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
          <TabsList className="w-full">
            <TabsTrigger value="pratos">Pratos</TabsTrigger>
            <TabsTrigger value="buscar">Buscar</TabsTrigger>
            <TabsTrigger value="codigo">Código</TabsTrigger>
            <TabsTrigger value="manual">Manual</TabsTrigger>
          </TabsList>

          <TabsContent value="buscar">
            <SearchFlow pending={pending} onSave={(f, g) => run((p) => logFood({ kind: f.kind, id: f.id, grams: g, meal_type: meal, date, photo_path: p }))} />
          </TabsContent>

          <TabsContent value="pratos">
            <SavedMealsFlow meals={savedMeals} pending={pending} onBuild={onBuildMeal} onSave={(id, factor) => run((p) => logSavedMeal(id, meal, date, factor, p))} />
          </TabsContent>

          <TabsContent value="codigo">
            <BarcodeFlow
              pending={pending}
              onSave={(food, grams) =>
                run(async (p) => {
                  let id = food.savedId;
                  if (!id) {
                    const s = await saveUserFood({ ...food.values, barcode: food.barcode, source: food.source });
                    if (!s.ok) return s;
                    id = s.id;
                  }
                  return logFood({ kind: "user", id, grams, meal_type: meal, date, photo_path: p });
                })
              }
            />
          </TabsContent>

          <TabsContent value="manual">
            <ManualFlow
              pending={pending}
              hasPhoto={!!photo}
              onSave={(v) => run((p) => logManual({ ...v, meal_type: meal, date, photo_path: p }))}
            />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function PhotoPicker({ photo, onChange }: { photo: File | null; onChange: (f: File | null) => void }) {
  if (photo)
    return (
      <Button type="button" variant="secondary" onClick={() => onChange(null)} aria-label="Remover foto">
        <Camera /> Foto <X className="size-3.5" />
      </Button>
    );
  return (
    <Button asChild variant="ghost">
      <label className="cursor-pointer">
        <Camera /> Foto
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => onChange(e.target.files?.[0] ?? null)} />
      </label>
    </Button>
  );
}

// ---------- Escolher gramas ----------
function GramsStep({
  name,
  per100,
  serving,
  pending,
  onBack,
  onSave,
}: {
  name: string;
  per100: { kcal: number; protein_g: number; carbs_g: number; fat_g: number };
  serving: number | null;
  pending: boolean;
  onBack: () => void;
  onSave: (grams: number) => void;
}) {
  const [g, setG] = useState(serving ? String(serving) : "100");
  const grams = parseBRNumber(g);
  const ok = Number.isFinite(grams) && grams > 0 && grams <= 5000;
  const n = portion(per100, ok ? grams : 0);
  const chips = [...new Set([...(serving ? [serving] : []), 50, 100, 150, 200, 300])];
  return (
    <div className="grid gap-3">
      <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-1 self-start text-sm font-semibold text-muted-foreground">
        <ChevronLeft className="size-4" aria-hidden /> Voltar
      </button>
      <p className="font-bold leading-snug">{name}</p>
      <div className="grid gap-1.5">
        <Label htmlFor="af-grams">Quantos gramas?</Label>
        <Input id="af-grams" inputMode="decimal" value={g} onChange={(e) => setG(e.target.value)} className="tabular text-lg font-semibold" autoFocus />
        <div className="flex flex-wrap gap-1.5">
          {chips.map((c) => (
            <Button key={c} type="button" size="sm" variant={String(c) === g ? "secondary" : "ghost"} onClick={() => setG(String(c))}>
              {c} g{c === serving ? " (porção)" : ""}
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">Referência caseira: 1 colher de sopa cheia de arroz ≈ 25 g · 1 concha de feijão ≈ 140 g · 1 filé de frango médio ≈ 100 g.</p>
      </div>
      <p className="tabular rounded-lg bg-muted px-3 py-2 text-sm">
        ≈ <strong>{int(n.kcal)} kcal</strong> · {num(n.protein_g)} g proteína · {num(n.carbs_g)} g carbo · {num(n.fat_g)} g gordura
      </p>
      <Button disabled={!ok || pending} onClick={() => onSave(grams)}>
        {pending ? <Loader2 className="animate-spin" /> : null}Registrar
      </Button>
    </div>
  );
}

function SearchFlow({ pending, onSave }: { pending: boolean; onSave: (f: FoodHit, grams: number) => void }) {
  const [picked, setPicked] = useState<FoodHit | null>(null);
  if (picked) return <GramsStep name={picked.name} per100={picked} serving={picked.serving_g} pending={pending} onBack={() => setPicked(null)} onSave={(g) => onSave(picked, g)} />;
  return <FoodSearch onPick={setPicked} autoFocus />;
}

function SavedMealsFlow({ meals, pending, onSave, onBuild }: { meals: SavedMealLite[]; pending: boolean; onSave: (id: string, factor: number) => void; onBuild: () => void }) {
  const [picked, setPicked] = useState<SavedMealLite | null>(null);
  const [factor, setFactor] = useState(1);
  if (picked)
    return (
      <div className="grid gap-3">
        <button type="button" onClick={() => setPicked(null)} className="inline-flex min-h-11 items-center gap-1 self-start text-sm font-semibold text-muted-foreground">
          <ChevronLeft className="size-4" aria-hidden /> Voltar
        </button>
        <p className="font-bold">{picked.name}</p>
        <ul className="text-sm text-muted-foreground">
          {picked.items.map((i, k) => <li key={k} className="tabular">{i.name} · {int(i.grams * factor)} g</li>)}
        </ul>
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">Porção de hoje</legend>
          <div className="flex flex-wrap gap-1.5">
            {[0.5, 0.75, 1, 1.25, 1.5, 2].map((f) => (
              <Button key={f} type="button" size="sm" variant={f === factor ? "secondary" : "ghost"} onClick={() => setFactor(f)} aria-pressed={f === factor}>
                {f === 1 ? "Igual" : `${String(f).replace(".", ",")}×`}
              </Button>
            ))}
          </div>
        </fieldset>
        <p className="tabular rounded-lg bg-muted px-3 py-2 text-sm">
          ≈ <strong>{int(picked.kcal * factor)} kcal</strong> · {int(picked.protein_g * factor)} g proteína
        </p>
        <Button disabled={pending} onClick={() => onSave(picked.id, factor)}>
          {pending ? <Loader2 className="animate-spin" /> : null}Registrar
        </Button>
      </div>
    );
  return (
    <div className="grid gap-2">
      {meals.length === 0 ? (
        <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
          Pratos salvos são o jeito mais rápido de registrar: monte uma vez o prato de sempre (arroz, feijão, frango, salada, com os gramas) e depois é um toque.
        </p>
      ) : (
        <ul className="max-h-[42vh] divide-y overflow-y-auto rounded-lg border">
          {meals.map((m) => (
            <li key={m.id}>
              <button type="button" onClick={() => { setFactor(1); setPicked(m); }} className="flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left hover:bg-accent">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{m.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{m.items.map((i) => i.name.split(",")[0]).join(" · ")}</span>
                </span>
                <span className="tabular shrink-0 text-right text-xs text-muted-foreground">{int(m.kcal)} kcal<br />{int(m.protein_g)} g prot</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Button variant="secondary" onClick={onBuild}>Montar um prato novo</Button>
    </div>
  );
}

type FoundFood = {
  barcode: string;
  savedId: string | null;
  source: "manual" | "openfoodfacts";
  values: { name: string; brand: string | null; kcal: number; protein_g: number; carbs_g: number; fat_g: number; fiber_g: number | null; serving_g: number | null };
};

function BarcodeFlow({ pending, onSave }: { pending: boolean; onSave: (f: FoundFood, grams: number) => void }) {
  const [code, setCode] = useState("");
  const [scanning, setScanning] = useState(false);
  const [found, setFound] = useState<FoundFood | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [looking, startLook] = useTransition();

  const lookup = useCallback((c: string) => {
    setScanning(false);
    setCode(c);
    setMsg(null);
    startLook(async () => {
      const r = await lookupBarcode(c);
      if (r.ok) {
        setFound({ barcode: r.food.barcode, savedId: r.saved?.id ?? null, source: r.saved ? "manual" : "openfoodfacts", values: { ...r.food } });
        setConfirmed(!!r.saved);
      } else {
        setMsg(r.error);
        const clean = c.replace(/\D/g, "");
        if (/^\d{8,14}$/.test(clean))
          setFound({ barcode: clean, savedId: null, source: "manual", values: { name: "", brand: null, kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: null, serving_g: null } });
      }
    });
  }, []);

  if (found && confirmed)
    return (
      <GramsStep
        name={found.values.name}
        per100={found.values}
        serving={found.values.serving_g}
        pending={pending}
        onBack={() => setConfirmed(false)}
        onSave={(g) => onSave(found, g)}
      />
    );

  if (found)
    return (
      <PerHundredForm
        initial={found.values}
        note={msg ?? (found.source === "openfoodfacts" ? "Encontrado no Open Food Facts. Confira com a tabela da embalagem antes de salvar." : undefined)}
        onBack={() => setFound(null)}
        onConfirm={(v) => {
          setFound({ ...found, values: v, source: found.source });
          setConfirmed(true);
        }}
      />
    );

  return (
    <div className="grid gap-3">
      {scanning ? <BarcodeScanner onCode={lookup} /> : null}
      {!scanning && canScan() ? (
        <Button variant="secondary" onClick={() => setScanning(true)}>
          <ScanBarcode /> Ler com a câmera
        </Button>
      ) : null}
      <form
        className="grid grid-cols-[1fr_auto] items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          lookup(code);
        }}
      >
        <div className="grid gap-1.5">
          <Label htmlFor="af-code">Código de barras</Label>
          <Input id="af-code" inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} placeholder="789…" className="tabular" />
        </div>
        <Button type="submit" disabled={looking || code.replace(/\D/g, "").length < 8}>
          {looking ? <Loader2 className="animate-spin" /> : null}Buscar
        </Button>
      </form>
      {msg ? <p className="text-sm text-muted-foreground">{msg}</p> : null}
      <p className="text-[0.7rem] text-muted-foreground">Dados de produtos: Open Food Facts (ODbL), colaborativo — confira com a embalagem.</p>
    </div>
  );
}

function PerHundredForm({
  initial,
  note,
  onBack,
  onConfirm,
}: {
  initial: FoundFood["values"];
  note?: string;
  onBack: () => void;
  onConfirm: (v: FoundFood["values"]) => void;
}) {
  const [v, setV] = useState({
    name: initial.name,
    brand: initial.brand ?? "",
    kcal: String(initial.kcal || ""),
    protein_g: String(initial.protein_g || ""),
    carbs_g: String(initial.carbs_g || ""),
    fat_g: String(initial.fat_g || ""),
    serving_g: initial.serving_g ? String(initial.serving_g) : "",
  });
  const f = (k: keyof typeof v) => ({ value: v[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value }) });
  const n = (s: string) => {
    const x = parseBRNumber(s);
    return Number.isFinite(x) ? x : 0;
  };
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!v.name.trim()) return void toast.error("Dê um nome ao produto.");
        onConfirm({ name: v.name.trim(), brand: v.brand.trim() || null, kcal: n(v.kcal), protein_g: n(v.protein_g), carbs_g: n(v.carbs_g), fat_g: n(v.fat_g), fiber_g: null, serving_g: n(v.serving_g) || null });
      }}
    >
      <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-1 self-start text-sm font-semibold text-muted-foreground">
        <ChevronLeft className="size-4" aria-hidden /> Voltar
      </button>
      {note ? <p className="text-sm text-muted-foreground">{note}</p> : null}
      <div className="grid grid-cols-[1fr_8rem] gap-2">
        <div className="grid gap-1.5">
          <Label htmlFor="ph-name">Nome</Label>
          <Input id="ph-name" {...f("name")} required />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="ph-brand">Marca</Label>
          <Input id="ph-brand" {...f("brand")} />
        </div>
      </div>
      <p className="text-sm font-semibold">Tabela nutricional por 100 g</p>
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
            <Label htmlFor={`ph-${k}`} className="text-xs">{l}</Label>
            <Input id={`ph-${k}`} inputMode="decimal" {...f(k)} className="tabular px-2" />
          </div>
        ))}
      </div>
      <div className="grid max-w-40 gap-1.5">
        <Label htmlFor="ph-serv">Porção (g)</Label>
        <Input id="ph-serv" inputMode="decimal" {...f("serving_g")} className="tabular" />
      </div>
      <Button type="submit">Confirmar e escolher gramas</Button>
    </form>
  );
}

function ManualFlow({ pending, hasPhoto, onSave }: { pending: boolean; hasPhoto: boolean; onSave: (v: { name: string; kcal: number; protein_g: number; carbs_g: number; fat_g: number }) => void }) {
  const [v, setV] = useState({ name: "", kcal: "", protein_g: "", carbs_g: "", fat_g: "" });
  const n = (s: string) => {
    const x = parseBRNumber(s);
    return Number.isFinite(x) && x >= 0 ? x : 0;
  };
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ name: v.name.trim(), kcal: n(v.kcal), protein_g: n(v.protein_g), carbs_g: n(v.carbs_g), fat_g: n(v.fat_g) });
      }}
    >
      <p className="text-sm text-muted-foreground">Para quando não achar o alimento: informe o total do que comeu (valores aproximados servem).</p>
      <div className="grid gap-1.5">
        <Label htmlFor="mf-name">O que foi</Label>
        <Input id="mf-name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} required maxLength={120} placeholder="Ex.: Pastel de feira" />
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
            <Label htmlFor={`mf-${k}`} className="text-xs">{l}</Label>
            <Input id={`mf-${k}`} inputMode="decimal" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} className="tabular px-2" />
          </div>
        ))}
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : null}Registrar
      </Button>
      {hasPhoto ? (
        <Button type="button" variant="ghost" disabled={pending} onClick={() => onSave({ name: "Refeição com foto (sem valores)", kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0 })}>
          Salvar só a foto, completo depois
        </Button>
      ) : null}
    </form>
  );
}
