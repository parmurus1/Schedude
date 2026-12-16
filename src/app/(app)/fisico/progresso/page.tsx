import type { Metadata } from "next";
import Link from "next/link";
import { EnergyChart, SleepChart, StrengthChart, WeeklySessions } from "@/components/charts/physical-charts";
import { SectionTitle } from "@/components/shell/page-header";
import { requireUser } from "@/lib/auth/session";
import { addDaysISO, fmt, todayISO, weekdayOf } from "@/lib/dates";
import { getActivePlan, getStrengthHistory } from "@/lib/data/physical";
import { EXERCISE_BY_SLUG, GROUP_LABEL } from "@/lib/training/library";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Progresso" };

export default async function ProgressoPage(props: PageProps<"/fisico/progresso">) {
  const sp = await props.searchParams;
  const today = todayISO();
  const { supabase } = await requireUser();
  const [{ sessions, byEx }, active, { data: journal }] = await Promise.all([
    getStrengthHistory(),
    getActivePlan(),
    supabase.from("journal_entries").select("date,energy,sleep_hours").gte("date", addDaysISO(today, -84)).order("date"),
  ]);

  // Exercícios disponíveis: os do plano atual primeiro, depois os que já têm histórico.
  const planSlugs = active ? [...new Set([...active.days.values()].flat().map((i) => i.exercise_slug))] : [];
  const histSlugs = [...byEx.keys()].filter((s) => !planSlugs.includes(s));
  const all = [...planSlugs, ...histSlugs].filter((s) => EXERCISE_BY_SLUG[s]);
  const selected = typeof sp.ex === "string" && all.includes(sp.ex) ? sp.ex : (all.find((s) => byEx.has(s)) ?? all[0]);
  const ex = selected ? EXERCISE_BY_SLUG[selected] : null;
  const series = selected
    ? [...(byEx.get(selected)?.entries() ?? [])].sort(([a], [b]) => a.localeCompare(b)).map(([d, v]) => ({ label: fmt(d, "d MMM"), best: v.best, total: v.total }))
    : [];

  // Semanas (segunda a domingo)
  const monday = addDaysISO(today, -((weekdayOf(today) + 6) % 7));
  const weeks = Array.from({ length: 12 }, (_, i) => addDaysISO(monday, -7 * (11 - i)));
  const weekOf = (d: string) => (d < weeks[0] ? undefined : weeks.findLast((w) => d >= w));
  const weekly = weeks.map((w) => ({ label: fmt(w, "d/M"), treinos: sessions.filter((s) => weekOf(s.date) === w).length }));
  const energyAcc = new Map<string, number[]>();
  const pushEnergy = (date: string, v: number | null) => {
    const w = v ? weekOf(date) : undefined;
    if (w && v) energyAcc.set(w, [...(energyAcc.get(w) ?? []), v]);
  };
  for (const j of journal ?? []) pushEnergy(j.date, j.energy);
  for (const s of sessions) pushEnergy(s.date, s.energy);
  const energy = weeks.map((w) => {
    const v = energyAcc.get(w);
    return { label: fmt(w, "d/M"), energia: v?.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null };
  });
  const sleepStart = addDaysISO(today, -29);
  const sleepMap = new Map((journal ?? []).filter((j) => j.sleep_hours != null).map((j) => [j.date, Number(j.sleep_hours)]));
  const sleep = Array.from({ length: 30 }, (_, i) => {
    const d = addDaysISO(sleepStart, i);
    return { label: fmt(d, "d MMM"), horas: sleepMap.get(d) ?? null };
  });

  return (
    <>
      <p className="mb-2 text-sm text-muted-foreground">O placar daqui é força, constância, sono e energia. Peso não entra na conta.</p>
      <SectionTitle color="var(--line-fisico)">Força</SectionTitle>
      {all.length ? (
        <>
          <nav aria-label="Escolher exercício" className="-mx-4 mb-3 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <ul className="flex w-max gap-1.5">
              {all.map((s) => (
                <li key={s}>
                  <Link
                    href={`/fisico/progresso?ex=${s}`}
                    scroll={false}
                    aria-current={s === selected ? "true" : undefined}
                    className={cn(
                      "inline-flex h-10 items-center rounded-full border px-3.5 text-sm font-semibold text-muted-foreground",
                      s === selected && "border-line-fisico bg-line-fisico/15 text-foreground",
                    )}
                  >
                    {EXERCISE_BY_SLUG[s].name.split(" (")[0]}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {ex ? <StrengthChart data={series} unit={ex.unit} name={`${ex.name} · ${GROUP_LABEL[ex.group] ?? ""}`} /> : null}
          <p className="mt-2 text-xs text-muted-foreground">
            Quando o plano sobe de variação, o exercício novo começa outra linha — números menores num exercício mais difícil também são progresso.
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Monte o treino na aba Treino para acompanhar a força.</p>
      )}

      <SectionTitle color="var(--line-fisico)">Constância</SectionTitle>
      <WeeklySessions data={weekly} />

      <SectionTitle color="var(--line-fisico)">Sono e energia</SectionTitle>
      <div className="grid gap-4 md:grid-cols-2">
        <SleepChart data={sleep} />
        <EnergyChart data={energy} />
      </div>
    </>
  );
}
