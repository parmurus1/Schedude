"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { brl, int } from "@/lib/format";
import { AXIS, ChartCard, ChartTooltip, LegendItem } from "./chart-card";

/** Barras horizontais ranqueadas, uma série. */
function HBars({ data, format, max, title, subtitle, empty, columns }: { data: { name: string; value: number }[]; format: (v: number) => string; max?: number; title: string; subtitle?: string; empty: string; columns: [string, string] }) {
  const h = Math.max(100, data.length * 34 + 16);
  return (
    <ChartCard title={title} subtitle={subtitle} empty={empty} table={{ columns, rows: data.map((d) => [d.name, format(d.value)]) }}>
      <div style={{ height: h }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 56, bottom: 0, left: 0 }} barCategoryGap={8}>
            <CartesianGrid horizontal={false} stroke="var(--chart-grid)" />
            <XAxis type="number" hide domain={[0, max ?? "dataMax"]} />
            <YAxis type="category" dataKey="name" width={124} {...AXIS} axisLine={false} interval={0} />
            <Tooltip cursor={{ fill: "var(--accent)", opacity: 0.4 }} content={<ChartTooltip format={format} />} />
            <Bar dataKey="value" name={columns[1]} fill="var(--series-1)" barSize={16} radius={[0, 4, 4, 0]} label={{ position: "right", fill: "var(--chart-ink)", fontSize: 11, formatter: (v: unknown) => format(Number(v)) }} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

export function HabitsWeek({ data }: { data: { name: string; done: number; required: number }[] }) {
  const rows = data.filter((h) => h.required > 0).map((h) => ({ name: h.name, value: Math.round((Math.min(h.done, h.required) / h.required) * 100), detail: `${h.done}/${h.required}` }));
  return <HBars title="Hábitos" subtitle="% dos dias combinados cumpridos" empty="Nenhum hábito cobrado nesta semana." data={rows} max={100} format={(v) => `${int(v)}%`} columns={["Hábito", "Cumprido"]} />;
}

export function SpendWeek({ data }: { data: { name: string; value: number }[] }) {
  return <HBars title="Gasto por categoria" subtitle="Nesta semana" empty="Nenhum gasto na semana." data={data} format={brl} columns={["Categoria", "Gasto"]} />;
}

export function TasksWeek({ data }: { data: { label: string; criadas: number; concluidas: number }[] }) {
  return (
    <ChartCard
      title="Tarefas"
      subtitle="Por dia da semana"
      legend={
        <>
          <LegendItem color="var(--series-1)" label="Concluídas" />
          <LegendItem color="var(--series-2)" label="Criadas" />
        </>
      }
      table={{ columns: ["Dia", "Concluídas", "Criadas"], rows: data.some((d) => d.criadas || d.concluidas) ? data.map((d) => [d.label, d.concluidas, d.criadas]) : [] }}
      empty="Nenhuma tarefa criada ou concluída na semana."
    >
      <div className="h-44">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={2} barCategoryGap="26%">
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="label" {...AXIS} />
            <YAxis {...AXIS} axisLine={false} width={24} allowDecimals={false} />
            <Tooltip cursor={{ fill: "var(--accent)", opacity: 0.4 }} content={<ChartTooltip format={(v) => int(v)} />} />
            <Bar dataKey="concluidas" name="Concluídas" fill="var(--series-1)" maxBarSize={14} radius={[4, 4, 0, 0]} />
            <Bar dataKey="criadas" name="Criadas" fill="var(--series-2)" maxBarSize={14} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
