import { WEEKDAYS_SHORT } from "@/lib/dates";

/** Chips de dias da semana (checkbox nativo, 44px). */
export function WeekdayPicker({ name = "weekdays", defaultValue }: { name?: string; defaultValue: number[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {[1, 2, 3, 4, 5, 6, 0].map((d) => (
        <label key={d} className="relative">
          <input type="checkbox" name={name} value={d} defaultChecked={defaultValue.includes(d)} className="peer sr-only" />
          <span className="grid h-11 min-w-12 place-items-center rounded-md border px-2 text-sm font-semibold text-muted-foreground peer-checked:border-line-fisico peer-checked:bg-line-fisico/15 peer-checked:text-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
            {WEEKDAYS_SHORT[d]}
          </span>
        </label>
      ))}
    </div>
  );
}

export const EQUIPMENT_OPTIONS = [
  { value: "mochila", label: "Mochila com peso (livros, garrafas)" },
  { value: "barra_porta", label: "Barra de porta" },
  { value: "paralelas", label: "Paralelas / duas cadeiras firmes" },
  { value: "elasticos", label: "Elásticos" },
  { value: "halteres", label: "Halteres" },
];

export function EquipmentPicker({ defaultValue }: { defaultValue: string[] }) {
  return (
    <div className="grid gap-1">
      {EQUIPMENT_OPTIONS.map((o) => (
        <label key={o.value} className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" name="equipment" value={o.value} defaultChecked={defaultValue.includes(o.value)} className="size-5 accent-[var(--line-fisico)]" />
          {o.label}
        </label>
      ))}
      <p className="text-xs text-muted-foreground">Sem nada marcado, o treino usa só o corpo, cadeira, mesa, batente e toalha.</p>
    </div>
  );
}
