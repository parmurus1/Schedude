"use client";

import { useState, type ReactNode } from "react";
import { Table2, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";

export type TableSpec = { columns: string[]; rows: (string | number)[][] };

/**
 * Moldura de gráfico: título, legenda opcional e alternância gráfico ↔ tabela
 * (toda visualização tem um equivalente em tabela — acessibilidade e tema claro).
 */
export function ChartCard({ title, subtitle, legend, table, children, empty }: { title: string; subtitle?: string; legend?: ReactNode; table: TableSpec; children: ReactNode; empty?: string }) {
  const [asTable, setAsTable] = useState(false);
  const isEmpty = table.rows.length === 0;
  return (
    <section className="min-w-0 rounded-xl border bg-card p-4">
      <header className="mb-3 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="font-bold leading-tight">{title}</h3>
          {subtitle ? <p className="text-xs text-muted-foreground">{subtitle}</p> : null}
        </div>
        {!isEmpty ? (
          <Button variant="ghost" size="icon-sm" aria-pressed={asTable} aria-label={asTable ? "Ver gráfico" : "Ver tabela"} onClick={() => setAsTable((v) => !v)} className="-mr-2 -mt-1 text-muted-foreground">
            {asTable ? <BarChart3 /> : <Table2 />}
          </Button>
        ) : null}
      </header>
      {isEmpty ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{empty ?? "Ainda sem dados para mostrar."}</p>
      ) : asTable ? (
        <div className="max-h-72 overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                {table.columns.map((c, i) => <th key={c} className={i ? "py-1.5 text-right font-semibold" : "py-1.5 font-semibold"}>{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((r, i) => (
                <tr key={i} className="border-b border-border/60 last:border-0">
                  {r.map((v, j) => <td key={j} className={j ? "py-1.5 text-right" : "py-1.5"}>{v}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          {legend ? <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">{legend}</div> : null}
          {children}
        </>
      )}
    </section>
  );
}

export function LegendItem({ color, label, shape = "square" }: { color: string; label: string; shape?: "square" | "line" }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {shape === "line" ? <span className="h-0.5 w-3.5 rounded-full" style={{ background: color }} /> : <span className="size-2.5 rounded-[3px]" style={{ background: color }} />}
      {label}
    </span>
  );
}

/** Tooltip padrão (texto sempre em tinta de texto, nunca na cor da série). */
export function ChartTooltip({
  active,
  payload,
  label,
  format,
}: {
  active?: boolean;
  payload?: { name?: string; value?: number | string; color?: string; dataKey?: string | number; payload?: Record<string, unknown> }[];
  label?: string | number;
  format: (v: number) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-[0_6px_20px_-8px_rgb(0_0_0/0.5)]">
      {label != null && label !== "" ? <p className="mb-0.5 font-semibold">{label}</p> : null}
      {payload.map((p) => (
        <p key={String(p.dataKey)} className="flex items-center gap-1.5">
          <span className="size-2 rounded-[2px]" style={{ background: p.color }} />
          <span className="text-muted-foreground">{p.name}</span>
          <span className="tabular ml-auto pl-3 font-semibold">{format(Number(p.value))}</span>
        </p>
      ))}
    </div>
  );
}

export const AXIS = { stroke: "var(--chart-axis)", tick: { fill: "var(--chart-ink)", fontSize: 11 }, tickLine: false } as const;
