"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { brl } from "@/lib/format";
import { AXIS, ChartCard, ChartTooltip, LegendItem } from "./chart-card";

const compact = (v: number) => (Math.abs(v) >= 1000 ? `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : v.toLocaleString("pt-BR", { maximumFractionDigits: 0 }));

/** Gasto por categoria no mês: barras horizontais ranqueadas, uma série = uma cor. */
export function SpendByCategory({ data, monthLabel }: { data: { name: string; value: number; budget: number | null }[]; monthLabel: string }) {
  const h = Math.max(120, data.length * 36 + 24);
  return (
    <ChartCard
      title="Gasto por categoria"
      subtitle={monthLabel}
      empty="Nenhum gasto registrado neste mês."
      table={{ columns: ["Categoria", "Gasto", "Planejado"], rows: data.map((d) => [d.name, brl(d.value), d.budget ? brl(d.budget) : "—"]) }}
    >
      <div style={{ height: h }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 64, bottom: 0, left: 0 }} barCategoryGap={8}>
            <CartesianGrid horizontal={false} stroke="var(--chart-grid)" />
            <XAxis type="number" hide domain={[0, "dataMax"]} />
            <YAxis type="category" dataKey="name" width={118} {...AXIS} axisLine={false} interval={0} />
            <Tooltip cursor={{ fill: "var(--accent)", opacity: 0.4 }} content={<ChartTooltip format={brl} />} />
            <Bar
              dataKey="value"
              name="Gasto"
              fill="var(--series-1)"
              barSize={18}
              radius={[0, 4, 4, 0]}
              label={{ position: "right", fill: "var(--chart-ink)", fontSize: 11, formatter: (v: unknown) => brl(Number(v)) }}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

/** Evolução do saldo total (todos os potes), 90 dias. */
export function BalanceEvolution({ data }: { data: { date: string; label: string; value: number }[] }) {
  const last = data[data.length - 1];
  return (
    <ChartCard
      title="Evolução do saldo"
      subtitle={last ? `Soma de todos os potes · hoje ${brl(last.value)}` : undefined}
      table={{ columns: ["Dia", "Saldo"], rows: data.filter((_, i) => i % 7 === 0 || i === data.length - 1).map((d) => [d.label, brl(d.value)]) }}
    >
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="label" {...AXIS} interval={Math.ceil(data.length / 5)} minTickGap={24} />
            <YAxis {...AXIS} axisLine={false} width={44} tickFormatter={compact} />
            <Tooltip cursor={{ stroke: "var(--chart-axis)" }} content={<ChartTooltip format={brl} />} />
            <Line type="monotone" dataKey="value" name="Saldo" stroke="var(--series-1)" strokeWidth={2} dot={false} activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

/** Entrou x saiu por mês (6 meses). Duas séries, um eixo. */
export function InOut({ data }: { data: { label: string; entrou: number; saiu: number }[] }) {
  const has = data.some((d) => d.entrou || d.saiu);
  return (
    <ChartCard
      title="Entrou x saiu"
      subtitle="Últimos 6 meses (transferências entre potes não contam)"
      legend={
        <>
          <LegendItem color="var(--series-1)" label="Entrou" />
          <LegendItem color="var(--series-2)" label="Saiu" />
        </>
      }
      table={{ columns: ["Mês", "Entrou", "Saiu", "Sobrou"], rows: has ? data.map((d) => [d.label, brl(d.entrou), brl(d.saiu), brl(d.entrou - d.saiu)]) : [] }}
    >
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={2} barCategoryGap="28%">
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="label" {...AXIS} />
            <YAxis {...AXIS} axisLine={false} width={44} tickFormatter={compact} />
            <Tooltip cursor={{ fill: "var(--accent)", opacity: 0.4 }} content={<ChartTooltip format={brl} />} />
            <Bar dataKey="entrou" name="Entrou" fill="var(--series-1)" maxBarSize={18} radius={[4, 4, 0, 0]} />
            <Bar dataKey="saiu" name="Saiu" fill="var(--series-2)" maxBarSize={18} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

/** Investimentos: valor atual x quanto foi aplicado, a partir das atualizações manuais. */
export function InvestmentEvolution({ data }: { data: { label: string; investido: number; atual: number }[] }) {
  return (
    <ChartCard
      title="Evolução dos investimentos"
      subtitle="Valores que você atualizou à mão (sem cotação automática)"
      empty="Atualize o valor de vez em quando (em dias diferentes) para ver a linha se formar."
      legend={
        <>
          <LegendItem color="var(--series-1)" label="Valor atual" shape="line" />
          <LegendItem color="var(--series-2)" label="Aplicado" shape="line" />
        </>
      }
      table={{ columns: ["Data", "Aplicado", "Valor atual"], rows: data.length < 2 ? [] : data.map((d) => [d.label, brl(d.investido), brl(d.atual)]) }}
    >
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="label" {...AXIS} minTickGap={24} />
            <YAxis {...AXIS} axisLine={false} width={44} tickFormatter={compact} />
            <Tooltip cursor={{ stroke: "var(--chart-axis)" }} content={<ChartTooltip format={brl} />} />
            <Line type="stepAfter" dataKey="atual" name="Valor atual" stroke="var(--series-1)" strokeWidth={2} dot={{ r: 4, strokeWidth: 0, fill: "var(--series-1)" }} />
            <Line type="stepAfter" dataKey="investido" name="Aplicado" stroke="var(--series-2)" strokeWidth={2} strokeDasharray="4 3" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
