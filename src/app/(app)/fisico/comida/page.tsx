import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { FoodDay } from "@/components/fisico/food-day";
import { NutritionDisclaimer } from "@/components/fisico/nutrition-disclaimer";
import { NutritionSettingsButton } from "@/components/fisico/nutrition-settings";
import { Button } from "@/components/ui/button";
import { addDaysISO, cap, fmtLongDay, nowSP, todayISO } from "@/lib/dates";
import { getFoodDay, getTargets, getUserMeals, signedUrls } from "@/lib/data/physical";
import { int } from "@/lib/format";
import { mealByHour } from "@/lib/nutrition/meals";

export const metadata: Metadata = { title: "Comida" };

/** Faixa neutra: mostra onde o dia está em relação à faixa, sem vermelho nem "estourou". */
function RangeBar({ label, value, min, max, unit }: { label: string; value: number; min: number; max: number; unit: string }) {
  const top = max * 1.35;
  const pos = (v: number) => `${Math.min(100, (v / top) * 100)}%`;
  const status = value < min ? `faltam ~${int(min - value)} ${unit} para a faixa` : value <= max ? "dentro da faixa" : "um pouco acima da faixa hoje — normal, a semana equilibra";
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold">{label}</span>
        <span className="tabular text-sm">
          <strong className="text-base">{int(value)}</strong> <span className="text-muted-foreground">/ {int(min)}–{int(max)} {unit}</span>
        </span>
      </div>
      <div className="relative mt-1.5 h-2.5 rounded-full bg-muted" role="img" aria-label={`${label}: ${int(value)} ${unit}, faixa ${int(min)} a ${int(max)}`}>
        <span className="absolute inset-y-0 rounded-full bg-line-fisico/25" style={{ left: pos(min), width: `calc(${pos(max)} - ${pos(min)})` }} />
        <span className="absolute inset-y-0 left-0 rounded-full bg-line-fisico" style={{ width: pos(value) }} />
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{status}</p>
    </div>
  );
}

export default async function ComidaPage(props: PageProps<"/fisico/comida">) {
  const sp = await props.searchParams;
  const today = todayISO();
  const date = typeof sp.d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.d) && sp.d <= today ? sp.d : today;
  const [{ targets, missing, weight, profile }, day, meals] = await Promise.all([getTargets(), getFoodDay(date), getUserMeals()]);
  const urls = await signedUrls("meal-photos", day.logs.map((l) => l.photo_path ?? "").filter(Boolean));
  const proteinGoal = weight && profile ? Math.round(weight.kg * Number(profile.protein_g_per_kg)) : null;

  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-2">
        <Button asChild size="icon" variant="ghost" aria-label="Dia anterior">
          <Link href={`/fisico/comida?d=${addDaysISO(date, -1)}`}><ChevronLeft /></Link>
        </Button>
        <p className="text-center font-bold">{date === today ? "Hoje" : cap(fmtLongDay(date))}</p>
        {date < today ? (
          <Button asChild size="icon" variant="ghost" aria-label="Próximo dia">
            <Link href={`/fisico/comida?d=${addDaysISO(date, 1)}`}><ChevronRight /></Link>
          </Button>
        ) : (
          <span className="size-11" />
        )}
      </div>

      <section aria-label="Metas do dia" className="mb-4 rounded-xl border bg-card p-4">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <h2 className="font-bold">Faixas do dia</h2>
            {targets ? (
              <p className="tabular text-xs text-muted-foreground">
                Gasto estimado ~{int(targets.tdee)} kcal · ajuste {profile!.calorie_offset >= 0 ? "+" : ""}
                {profile!.calorie_offset} kcal
              </p>
            ) : null}
          </div>
          <NutritionSettingsButton offset={profile?.calorie_offset ?? 150} proteinPerKg={Number(profile?.protein_g_per_kg ?? 1.8)} activity={profile?.activity_level ?? "moderado"} tdee={targets?.tdee ?? null} />
        </div>
        {targets ? (
          <div className="grid gap-4">
            <RangeBar label="Calorias" value={day.totals.kcal} min={targets.kcal.min} max={targets.kcal.max} unit="kcal" />
            <RangeBar label="Proteína" value={day.totals.protein_g} min={targets.protein.min} max={targets.protein.max} unit="g" />
            {proteinGoal ? <p className="-mt-2 text-xs text-muted-foreground">Sua referência: ~{proteinGoal} g ({String(profile!.protein_g_per_kg).replace(".", ",")} g/kg). Ovos, feijão, frango, carne, leite e iogurte ajudam.</p> : null}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Para calcular as faixas falta: {missing.join(", ")}. Preencha em <Link href="/fisico" className="font-semibold text-foreground underline">Treino</Link> ou{" "}
            <Link href="/fisico/medidas" className="font-semibold text-foreground underline">Medidas</Link>. Dá para registrar comida mesmo assim.
          </p>
        )}
      </section>

      <NutritionDisclaimer />

      <div className="mt-5">
        <FoodDay
          date={date}
          defaultMeal={date === today ? mealByHour(nowSP().getHours()) : "almoco"}
          aiEnabled={(profile?.ai_provider ?? "none") !== "none"}
          openAdd={sp.novo === "1"}
          logs={day.logs.map((l) => ({
            id: l.id,
            meal_type: l.meal_type,
            name: l.name,
            grams: l.grams == null ? null : Number(l.grams),
            kcal: Number(l.kcal),
            protein_g: Number(l.protein_g),
            carbs_g: Number(l.carbs_g),
            fat_g: Number(l.fat_g),
            photoUrl: l.photo_path ? (urls.get(l.photo_path) ?? null) : null,
            items: Array.isArray(l.items) ? (l.items as { name: string; grams: number }[]) : null,
          }))}
          savedMeals={meals.map((m) => ({
            id: m.id,
            name: m.name,
            kcal: m.kcal,
            protein_g: m.protein_g,
            default_meal_type: m.default_meal_type,
            items: m.items.map((i) => ({ name: i.name, grams: i.grams })),
            editable: { id: m.id, name: m.name, default_meal_type: m.default_meal_type, items: m.items.map((i) => ({ kind: i.kind, id: i.id, name: i.name, grams: i.grams, per100: i.per100 })) },
          }))}
        />
      </div>
      <p className="mt-6 text-[0.7rem] text-muted-foreground">
        Composição dos alimentos: TACO 4ª ed. (NEPA/Unicamp). Produtos: Open Food Facts (ODbL). <Link href="/creditos" className="underline">Créditos</Link>
      </p>
    </>
  );
}
