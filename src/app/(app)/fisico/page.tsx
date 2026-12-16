import type { Metadata } from "next";
import Link from "next/link";
import { Check, ChevronRight, Dumbbell, Info } from "lucide-react";
import { OnboardingForm } from "@/components/fisico/onboarding";
import { TrainingSettingsButton, UnlockFourDays } from "@/components/fisico/training-settings";
import { SectionTitle } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getConsistentWeeks, startSession } from "@/lib/actions/training";
import { WEEKDAYS_SHORT, addDaysISO, cap, fmtShortDay, todayISO, weekdayOf } from "@/lib/dates";
import { getActivePlan, getLatestWeight, getProfile, getSessions } from "@/lib/data/physical";
import { COOLDOWN, WARMUP, estimateMinutes } from "@/lib/training/generator";
import { EXERCISE_BY_SLUG } from "@/lib/training/library";

export const metadata: Metadata = { title: "Físico" };

const unitLabel = (slug: string, min: number, max: number) => {
  const ex = EXERCISE_BY_SLUG[slug];
  const u = ex?.unit === "seconds" ? " s" : "";
  return `${min}–${max}${u}${ex?.unilateral ? " por lado" : ""}`;
};

export default async function FisicoPage() {
  const today = todayISO();
  const profile = await getProfile();
  if (!profile?.onboarded_at) {
    const w = await getLatestWeight();
    return (
      <OnboardingForm
        d={{
          height_cm: profile?.height_cm ? Number(profile.height_cm) : null,
          weight_kg: w?.kg ?? 67,
          age_years: profile?.age_years ?? null,
          sex: profile?.sex ?? null,
          pushup_max: profile?.pushup_max ?? null,
          training_weekdays: profile?.training_weekdays ?? [1, 3, 5],
          equipment: profile?.equipment ?? [],
        }}
      />
    );
  }
  const [active, sessions, weeks] = await Promise.all([getActivePlan(), getSessions(12), getConsistentWeeks(today)]);
  if (!active) return <p className="text-muted-foreground">Nenhum plano ativo. Abra as preferências para recriar.</p>;
  const { plan, days } = active;
  const wd = weekdayOf(today);
  const isDay = plan.weekdays.includes(wd);
  // Atividades extras (registradas pelo Jarvis, sem day_label) contam na constância, mas não substituem o treino do plano.
  const doneToday = sessions.some((s) => s.date === today && s.finished_at && s.day_label);
  const openToday = sessions.find((s) => s.date === today && !s.finished_at);
  const label = plan.next_day_label;
  const mins = estimateMinutes(days.get(label) ?? []);
  let nextDay = today;
  for (let i = 1; i <= 7; i++) if (plan.weekdays.includes(weekdayOf(addDaysISO(today, i)))) { nextDay = addDaysISO(today, i); break; }

  return (
    <>
      <section aria-label="Treino de hoje" className="rounded-xl border bg-card p-4">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-line-fisico/15 text-line-fisico">
            {doneToday ? <Check className="size-5" aria-hidden /> : <Dumbbell className="size-5" aria-hidden />}
          </span>
          <div className="min-w-0 flex-1">
            {doneToday ? (
              <>
                <p className="text-lg font-bold">Treino feito hoje.</p>
                <p className="text-sm text-muted-foreground">Agora é recuperar: comer bem e dormir cedo contam tanto quanto o treino.</p>
              </>
            ) : isDay ? (
              <>
                <p className="text-lg font-bold">Hoje é dia de treino {label}</p>
                <p className="text-sm text-muted-foreground">Cerca de {mins} min com aquecimento e alongamento.</p>
              </>
            ) : (
              <>
                <p className="text-lg font-bold">Hoje é descanso</p>
                <p className="text-sm text-muted-foreground">
                  Próximo: treino {label} {cap(WEEKDAYS_SHORT[weekdayOf(nextDay)])}, {fmtShortDay(nextDay)}. Descanso também faz parte do treino.
                </p>
              </>
            )}
          </div>
          <TrainingSettingsButton weekdays={plan.weekdays} equipment={profile.equipment} pushupMax={profile.pushup_max} />
        </div>
        {!doneToday ? (
          openToday ? (
            <Button asChild className="mt-4 w-full" size="lg">
              <Link href={`/fisico/treino/${openToday.id}`}>Continuar treino {openToday.day_label}</Link>
            </Button>
          ) : (
            <form action={startSession.bind(null, label)} className="mt-4">
              <Button type="submit" size="lg" variant={isDay ? "default" : "secondary"} className="w-full">
                {isDay ? `Começar treino ${label}` : `Treinar mesmo assim (treino ${label})`}
              </Button>
            </form>
          )
        ) : null}
      </section>

      <section>
        <SectionTitle color="var(--line-fisico)">{plan.name}</SectionTitle>
        <div className="grid gap-4 md:grid-cols-2">
          {[...days.entries()].map(([day, items]) => (
            <article key={day} className="min-w-0 rounded-xl border bg-card">
              <header className="flex items-center justify-between border-b px-4 py-3">
                <h3 className="font-bold">
                  Treino {day} {day === label ? <Badge variant="positive" className="ml-1">próximo</Badge> : null}
                </h3>
                <span className="text-xs text-muted-foreground">~{estimateMinutes(items)} min</span>
              </header>
              <ol className="divide-y">
                {items.map((it) => {
                  const ex = EXERCISE_BY_SLUG[it.exercise_slug];
                  return (
                    <li key={it.id} className="px-4 py-2.5">
                      <details className="group">
                        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2">
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-semibold">{ex?.name ?? it.exercise_slug}</span>
                            <span className="tabular block text-xs text-muted-foreground">
                              {it.sets} × {unitLabel(it.exercise_slug, it.target_min, it.target_max)} · descanso {it.rest_seconds}s
                            </span>
                          </span>
                          <Info className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-12" aria-label="Como fazer" />
                        </summary>
                        <p className="pb-1 text-sm text-muted-foreground">{ex?.cues}</p>
                        {it.last_change ? <p className="pb-1 text-xs text-positive">{it.last_change}</p> : null}
                      </details>
                    </li>
                  );
                })}
              </ol>
            </article>
          ))}
        </div>
        <details className="mt-3 rounded-xl border bg-card px-4 py-1">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold">Aquecimento e alongamento (todo treino)</summary>
          <div className="grid gap-4 pb-3 text-sm sm:grid-cols-2">
            <div>
              <p className="mb-1 font-semibold">Antes · ~6 min</p>
              <ul className="grid gap-1 text-muted-foreground">
                {WARMUP.map((w) => <li key={w.slug}>{EXERCISE_BY_SLUG[w.slug]?.name} — {w.amount}</li>)}
              </ul>
            </div>
            <div>
              <p className="mb-1 font-semibold">Depois · ~5 min</p>
              <ul className="grid gap-1 text-muted-foreground">
                {COOLDOWN.map((w) => <li key={w.slug}>{EXERCISE_BY_SLUG[w.slug]?.name} — {w.amount}</li>)}
              </ul>
            </div>
          </div>
        </details>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Como o plano sobe: bateu o topo da faixa em todas as séries → ganha mais uma série. Manteve o topo por 2 semanas → passa para a variação mais difícil. Dor aguda (diferente de cansaço) é sinal para parar.
        </p>
      </section>

      <section>
        <SectionTitle color="var(--line-fisico)">Próximo passo</SectionTitle>
        <UnlockFourDays weeks={weeks} active={plan.phase === 2} />
      </section>

      <section>
        <SectionTitle color="var(--line-fisico)" action={<Link href="/fisico/progresso" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-muted-foreground">Progresso <ChevronRight className="size-4" aria-hidden /></Link>}>
          Últimos treinos
        </SectionTitle>
        {sessions.filter((s) => s.finished_at).length === 0 ? (
          <p className="rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground">O primeiro treino registrado aparece aqui.</p>
        ) : (
          <ul className="divide-y rounded-xl border bg-card">
            {sessions.filter((s) => s.finished_at).slice(0, 6).map((s) => (
              <li key={s.id}>
                <Link href={`/fisico/treino/${s.id}`} className="flex min-h-14 items-center gap-3 px-4 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{s.day_label ? `Treino ${s.day_label}` : (s.notes ?? "Atividade extra")} · {cap(fmtShortDay(s.date))}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {[s.duration_min ? `${s.duration_min} min` : null, s.rpe ? `esforço ${s.rpe}/10` : null, s.energy ? `energia ${s.energy}/5` : null].filter(Boolean).join(" · ") || "registrado"}
                    </span>
                  </span>
                  <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
