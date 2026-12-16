"use client";

import { useActionState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveJournal } from "@/lib/actions/journal";
import type { ActionResult, Row } from "@/lib/data/types";

function Scale({ name, label, value, low, high }: { name: string; label: string; value: number | null; low: string; high: string }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="flex gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="flex-1">
            <input type="radio" name={name} value={n} defaultChecked={value === n} className="peer sr-only" />
            <span className="tabular grid h-11 cursor-pointer place-items-center rounded-md border border-input font-bold text-muted-foreground peer-checked:border-transparent peer-checked:bg-line-constancia peer-checked:text-background peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
              {n}
            </span>
          </label>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[0.6875rem] text-muted-foreground"><span>{low}</span><span>{high}</span></div>
    </fieldset>
  );
}

export function JournalForm({ date, entry }: { date: string; entry: Row<"journal_entries"> | null }) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(saveJournal, null);
  useEffect(() => {
    if (!state) return;
    if (state.ok) toast.success(state.message ?? "Salvo.");
    else toast.error(state.error);
  }, [state]);
  return (
    <form action={action} className="grid gap-4 rounded-xl border bg-card p-4">
      <input type="hidden" name="date" value={date} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Scale name="mood" label="Humor" value={entry?.mood ?? null} low="pesado" high="ótimo" />
        <Scale name="energy" label="Energia" value={entry?.energy ?? null} low="no chão" high="a mil" />
      </div>
      <div className="grid max-w-40 gap-2">
        <Label htmlFor="j-sleep">Horas de sono</Label>
        <Input id="j-sleep" name="sleep_hours" inputMode="decimal" placeholder="ex.: 8" defaultValue={entry?.sleep_hours != null ? String(entry.sleep_hours).replace(".", ",") : ""} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="j-text">Como foi o dia?</Label>
        <Textarea id="j-text" name="text" rows={4} defaultValue={entry?.text ?? ""} placeholder="Escreva livre. Ninguém mais lê." />
      </div>
      <Button type="submit" disabled={pending} className="justify-self-start">
        {pending ? <Loader2 className="animate-spin" /> : null}
        Salvar diário
      </Button>
    </form>
  );
}
