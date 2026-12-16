"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { int, num } from "@/lib/format";
import { AXIS, ChartCard, ChartTooltip } from "./chart-card";

/** Progressão de força: melhor série de cada treino. Mudança de variação = ponto marcado. */
export function StrengthChart({ data, unit, name }: { data: { label: string; best: number; total: number }[]; unit: "reps" | "seconds"; name: string }) {
  const u = unit === "seconds" ? "s" : "reps";
  return (
    <ChartCard
      title={name}
      subtitle={`Melhor série de cada treino (${u})`}
      empty="Registre dois treinos com este exercício para ver a linha."
      table={{ columns: ["Treino", `Melhor série (${u})`, `Total (${u})`], rows: data.length < 2 ? [] : data.map((d) => [d.label, d.best, d.total]) }}
    >
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 12, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="label" {...AXIS} minTickGap={20} />
            <YAxis {...AXIS} axisLine={false} width={32} allowDecimals={false} />
            <Tooltip cursor={{ stroke: "var(--chart-axis)" }} content={<ChartTooltip format={(v) => `${int(v)} ${u}`} />} />
            <Line type="monotone" dataKey="best" name="Melhor série" stroke="var(--series-1)" strokeWidth={2} dot={{ r: 4, strokeWidth: 2, stroke: "var(--card)", fill: "var(--series-1)" }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

/** Constância: treinos por semana, com a referência de 3. */
export function WeeklySessions({ data }: { data: { label: string; treinos: number }[] }) {
  return (
    <ChartCard
      title="Treinos por semana"
      subtitle="Últimas 12 semanas · linha tracejada = 3 treinos"
      table={{ columns: ["Semana de", "Treinos"], rows: data.some((d) => d.treinos) ? data.map((d) => [d.label, d.treinos]) : [] }}
    >
      <div className="h-44">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barCategoryGap="30%">
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="label" {...AXIS} interval={1} />
            <YAxis {...AXIS} axisLine={false} width={24} allowDecimals={false} domain={[0, (max: number) => Math.max(4, max)]} />
            <Tooltip cursor={{ fill: "var(--accent)", opacity: 0.4 }} content={<ChartTooltip format={(v) => `${int(v)}`} />} />
            <ReferenceLine y={3} stroke="var(--chart-axis)" strokeDasharray="4 3" />
            <Bar dataKey="treinos" name="Treinos" fill="var(--series-1)" maxBarSize={20} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

/** Sono (horas) — do diário de Constância. */
export function SleepChart({ data }: { data: { label: string; horas: number | null }[] }) {
  const has = data.filter((d) => d.horas != null).length >= 2;
  return (
    <ChartCard
      title="Sono"
      subtitle="Horas dormidas (do diário) · referência 8–10 h na adolescência"
      empty="Anote as horas de sono no diário (Constância) para ver a linha."
      table={{ columns: ["Dia", "Horas"], rows: has ? data.filter((d) => d.horas != null).map((d) => [d.label, num(d.horas)]) : [] }}
    >
      <div className="h-44">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="label" {...AXIS} minTickGap={24} />
            <YAxis {...AXIS} axisLine={false} width={28} domain={[4, 12]} ticks={[4, 6, 8, 10, 12]} />
            <Tooltip cursor={{ stroke: "var(--chart-axis)" }} content={<ChartTooltip format={(v) => `${num(v)} h`} />} />
            <ReferenceLine y={8} stroke="var(--chart-axis)" strokeDasharray="4 3" />
            <Line type="monotone" dataKey="horas" name="Sono" stroke="var(--series-1)" strokeWidth={2} connectNulls dot={{ r: 3, strokeWidth: 0, fill: "var(--series-1)" }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

/** Energia média (1–5) por semana: diário + treinos. */
export function EnergyChart({ data }: { data: { label: string; energia: number | null }[] }) {
  const has = data.some((d) => d.energia != null);
  return (
    <ChartCard
      title="Energia"
      subtitle="Média da semana (1–5), do diário e dos treinos"
      empty="Marque a energia no diário ou ao concluir um treino."
      table={{ columns: ["Semana de", "Energia média"], rows: has ? data.map((d) => [d.label, d.energia == null ? "—" : num(d.energia)]) : [] }}
    >
      <div className="h-40">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barCategoryGap="30%">
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="label" {...AXIS} interval={1} />
            <YAxis {...AXIS} axisLine={false} width={24} domain={[0, 5]} ticks={[1, 2, 3, 4, 5]} />
            <Tooltip cursor={{ fill: "var(--accent)", opacity: 0.4 }} content={<ChartTooltip format={(v) => num(v)} />} />
            <Bar dataKey="energia" name="Energia" fill="var(--series-1)" maxBarSize={20} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
