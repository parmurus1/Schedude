"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Minus, Plus, Timer, Trash2, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { deleteSession, finishSession } from "@/lib/actions/training";
import { cn } from "@/lib/utils";

type Ex = { slug: string; name: string; unit: "reps" | "seconds"; unilateral: boolean; cues: string; sets: number; min: number | null; max: number | null; rest: number; previous: number[] | null };
type Props = {
  session: { id: string; label: string; dateLabel: string; finished: boolean; startedAt: string; rpe: number | null; energy: number | null; duration: number | null; notes: string | null };
  exercises: Ex[];
  initialSets: { exercise_slug: string; set_number: number; value: number | null; rpe: number | null }[];
  warmup: { name: string; amount: string }[];
  cooldown: { name: string; amount: string }[];
};

type Values = Record<string, (number | null)[]>;

const draftKey = (id: string) => `jarvis:treino:${id}`;

function initialValues(exercises: Ex[], sets: Props["initialSets"]): Values {
  const v: Values = {};
  for (const e of exercises) {
    const logged = sets.filter((s) => s.exercise_slug === e.slug).sort((a, b) => a.set_number - b.set_number);
    v[e.slug] = Array.from({ length: Math.max(e.sets, logged.length) }, (_, i) => logged[i]?.value ?? null);
  }
  return v;
}

export default function WorkoutLogger({ session, exercises, initialSets, warmup, cooldown }: Props) {
  const router = useRouter();
  const [values, setValues] = useState<Values>(() => {
    if (!session.finished) {
      try {
        const raw = localStorage.getItem(draftKey(session.id));
        if (raw) return { ...initialValues(exercises, initialSets), ...JSON.parse(raw) };
      } catch {}
    }
    return initialValues(exercises, initialSets);
  });
  const [rpe, setRpe] = useState<number | null>(session.rpe);
  const [energy, setEnergy] = useState<number | null>(session.energy);
  const [notes, setNotes] = useState(session.notes ?? "");
  const [pending, start] = useTransition();
  const [result, setResult] = useState<string[] | null>(null);
  const [rest, setRest] = useState<{ left: number; total: number } | null>(null);

  useEffect(() => {
    if (!session.finished) localStorage.setItem(draftKey(session.id), JSON.stringify(values));
  }, [values, session.finished, session.id]);

  useEffect(() => {
    if (!rest) return;
    if (rest.left <= 0) {
      navigator.vibrate?.([120, 80, 120]);
      const t = setTimeout(() => setRest(null), 1500);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setRest((r) => (r ? { ...r, left: r.left - 1 } : r)), 1000);
    return () => clearTimeout(t);
  }, [rest]);

  const filled = useMemo(() => Object.values(values).flat().filter((x) => x != null).length, [values]);
  const total = useMemo(() => Object.values(values).flat().length, [values]);

  function setValue(slug: string, i: number, v: number | null) {
    setValues((prev) => ({ ...prev, [slug]: prev[slug].map((x, k) => (k === i ? v : x)) }));
  }
  function addSet(slug: string) {
    setValues((prev) => ({ ...prev, [slug]: [...prev[slug], null] }));
  }
  function removeSet(slug: string) {
    setValues((prev) => ({ ...prev, [slug]: prev[slug].length > 1 ? prev[slug].slice(0, -1) : prev[slug] }));
  }

  function finish() {
    const startedMs = new Date(session.startedAt).getTime();
    const elapsed = Math.round((Date.now() - startedMs) / 60000);
    const duration = session.duration ?? (elapsed > 0 && elapsed < 240 ? elapsed : null);
    const sets = exercises.flatMap((e) =>
      values[e.slug].map((v, i) => ({ exercise_slug: e.slug, set_number: i + 1, reps: e.unit === "reps" ? v : null, seconds: e.unit === "seconds" ? v : null, rpe: null })),
    );
    start(async () => {
      const r = await finishSession({ sessionId: session.id, sets, rpe, energy, duration_min: duration, notes });
      if (!r.ok) return void toast.error(r.error);
      localStorage.removeItem(draftKey(session.id));
      if (session.finished) {
        toast.success("Treino atualizado.");
        router.refresh();
      } else setResult(r.changes ?? []);
    });
  }

  if (result) {
    return (
      <section className="rounded-xl border border-line-fisico/40 bg-card p-5 text-center">
        <p className="text-2xl font-extrabold">Treino {session.label} registrado.</p>
        <p className="mt-1 text-muted-foreground">Mais um tijolo na constância. O hábito Treino de hoje já foi marcado.</p>
        {result.length ? (
          <ul className="mx-auto mt-4 grid max-w-sm gap-2 text-left">
            {result.map((c) => (
              <li key={c} className="flex items-center gap-2 rounded-lg bg-positive-soft px-3 py-2 text-sm font-semibold text-positive">
                <TrendingUp className="size-4 shrink-0" aria-hidden /> {c}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">O plano segue igual na próxima: repetir bem feito também é progresso.</p>
        )}
        <Button asChild className="mt-5">
          <Link href="/fisico">Voltar</Link>
        </Button>
      </section>
    );
  }

  return (
    <div className="pb-28">
      <header className="mb-4">
        <h2 className="text-xl font-extrabold">Treino {session.label}</h2>
        <p className="text-sm text-muted-foreground">
          {session.dateLabel}
          {session.finished ? " · concluído (dá para corrigir os números)" : ""}
        </p>
      </header>

      {!session.finished ? (
        <details className="mb-4 rounded-xl border bg-card px-4 py-1">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold">Aquecimento · ~6 min</summary>
          <ul className="grid gap-1 pb-3 text-sm text-muted-foreground">
            {warmup.map((w) => <li key={w.name}>{w.name} — {w.amount}</li>)}
          </ul>
        </details>
      ) : null}

      <ol className="grid gap-3">
        {exercises.map((e, idx) => (
          <li key={e.slug} className="min-w-0 rounded-xl border bg-card p-4">
            <div className="flex items-start gap-3">
              <span className="tabular grid size-7 shrink-0 place-items-center rounded-full bg-line-fisico/15 text-sm font-bold text-line-fisico">{idx + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="font-bold leading-tight">{e.name}</p>
                <p className="tabular text-xs text-muted-foreground">
                  {e.min != null ? `Meta: ${e.sets} × ${e.min}–${e.max}${e.unit === "seconds" ? " s" : ""}${e.unilateral ? " por lado" : ""}` : null}
                  {e.previous ? `${e.min != null ? " · " : ""}última vez: ${e.previous.join(", ")}` : null}
                </p>
              </div>
            </div>
            <details className="mt-1">
              <summary className="cursor-pointer py-2 text-xs font-semibold text-muted-foreground">Como fazer</summary>
              <p className="text-sm text-muted-foreground">{e.cues}</p>
            </details>
            <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-2">
              {values[e.slug].map((v, i) => {
                const top = e.max != null && v != null && v >= e.max;
                return (
                  <label key={i} className="grid gap-1">
                    <span className="text-center text-[0.7rem] font-semibold text-muted-foreground">Série {i + 1}</span>
                    <input
                      inputMode="numeric"
                      pattern="[0-9]*"
                      aria-label={`${e.name}, série ${i + 1}, ${e.unit === "seconds" ? "segundos" : "repetições"}`}
                      placeholder={e.max != null ? String(e.max) : e.unit === "seconds" ? "s" : "reps"}
                      value={v ?? ""}
                      onChange={(ev) => {
                        const n = ev.target.value.replace(/\D/g, "");
                        setValue(e.slug, i, n === "" ? null : Math.min(Number(n), e.unit === "seconds" ? 3600 : 500));
                      }}
                      onBlur={() => {
                        if (v != null && !session.finished && i < values[e.slug].length - 1) setRest({ left: e.rest, total: e.rest });
                      }}
                      className={cn(
                        "tabular h-12 w-full rounded-md border bg-transparent text-center text-lg font-bold outline-none placeholder:font-normal placeholder:text-muted-foreground/50 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30",
                        top && "border-positive/60 bg-positive-soft",
                      )}
                    />
                  </label>
                );
              })}
            </div>
            <div className="mt-2 flex items-center gap-1">
              <Button size="sm" variant="ghost" onClick={() => addSet(e.slug)} aria-label={`Adicionar série em ${e.name}`}>
                <Plus /> Série
              </Button>
              {values[e.slug].length > 1 ? (
                <Button size="sm" variant="ghost" onClick={() => removeSet(e.slug)} aria-label={`Remover última série de ${e.name}`}>
                  <Minus />
                </Button>
              ) : null}
              <span className="flex-1" />
              {!session.finished ? (
                <Button size="sm" variant="ghost" onClick={() => setRest({ left: e.rest, total: e.rest })}>
                  <Timer /> Descanso {e.rest}s
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ol>

      {!session.finished ? (
        <details className="mt-4 rounded-xl border bg-card px-4 py-1">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold">Alongamento final · ~5 min</summary>
          <ul className="grid gap-1 pb-3 text-sm text-muted-foreground">
            {cooldown.map((w) => <li key={w.name}>{w.name} — {w.amount}</li>)}
          </ul>
        </details>
      ) : null}

      <section className="mt-4 grid gap-4 rounded-xl border bg-card p-4">
        <Scale label="Esforço do treino (1 = leve, 10 = máximo)" value={rpe} onChange={setRpe} max={10} />
        <Scale label="Energia hoje (1–5)" value={energy} onChange={setEnergy} max={5} />
        <div className="grid gap-2">
          <Label htmlFor="w-notes">Notas <span className="font-normal text-muted-foreground">(opcional)</span></Label>
          <Textarea id="w-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={1000} placeholder="Ex.: ombro esquerdo incomodou na flexão" />
        </div>
        {session.finished ? (
          <Button
            variant="ghost"
            className="justify-self-start"
            onClick={() =>
              window.confirm("Apagar este treino do histórico?") &&
              start(async () => {
                const r = await deleteSession(session.id);
                if (r.ok) router.push("/fisico");
                else toast.error(r.error);
              })
            }
          >
            <Trash2 /> Apagar treino
          </Button>
        ) : null}
      </section>

      <div className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 border-t bg-background/95 px-4 py-3 backdrop-blur lg:bottom-0 lg:left-64">
        <div className="mx-auto flex max-w-4xl items-center gap-3">
          {rest ? (
            <button type="button" onClick={() => setRest(null)} className="tabular min-w-0 flex-1 text-left text-sm" aria-live="polite">
              <span className="block font-bold">{rest.left > 0 ? `Descanso: ${rest.left}s` : "Bora, próxima série"}</span>
              <span className="block h-1.5 overflow-hidden rounded-full bg-muted">
                <span className="block h-full bg-line-fisico transition-[width] duration-1000 ease-linear" style={{ width: `${(rest.left / rest.total) * 100}%` }} />
              </span>
            </button>
          ) : (
            <p className="tabular min-w-0 flex-1 text-sm text-muted-foreground">
              {filled}/{total} séries anotadas
            </p>
          )}
          <Button onClick={finish} disabled={pending || filled === 0} size="lg">
            {pending ? <Loader2 className="animate-spin" /> : null}
            {session.finished ? "Salvar correção" : "Concluir treino"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Scale({ label, value, onChange, max }: { label: string; value: number | null; onChange: (v: number | null) => void; max: number }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={value === n}
            onClick={() => onChange(value === n ? null : n)}
            className={cn("tabular grid size-11 place-items-center rounded-md border text-sm font-semibold text-muted-foreground", value === n && "border-line-fisico bg-line-fisico/15 text-foreground")}
          >
            {n}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
