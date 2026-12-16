"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type HeatCell = {
  date: string;
  /** classe de cor já resolvida */
  tone: "empty" | "rest" | "l1" | "l2" | "l3" | "l4" | "pending" | "none";
  label: string; // texto do tooltip
};

const TONE: Record<HeatCell["tone"], string> = {
  none: "bg-transparent",
  empty: "bg-hm-empty",
  rest: "bg-hm-empty/40",
  pending: "bg-transparent ring-1 ring-inset ring-hm-3",
  l1: "bg-hm-1",
  l2: "bg-hm-2",
  l3: "bg-hm-3",
  l4: "bg-hm-4",
};

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/**
 * Heatmap estilo GitHub: colunas = semanas (dom→sáb), 1 matiz sequencial.
 * Tooltip por célula (hover/toque). Se `onCellClick` vier, células passadas viram botões.
 */
export function Heatmap({
  weeks,
  ariaLabel,
  size = "md",
  onCellClick,
}: {
  weeks: HeatCell[][];
  ariaLabel: string;
  size?: "sm" | "md";
  onCellClick?: (date: string) => void;
}) {
  const [tip, setTip] = useState<{ x: number; y: number; text: string } | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const cell = size === "sm" ? 10 : 12;
  const gap = 3;

  // rótulos de mês: na primeira semana em que o mês aparece
  const monthLabels: { col: number; label: string }[] = [];
  let lastMonth = -1;
  weeks.forEach((w, i) => {
    const first = w.find((c) => c.tone !== "none");
    if (!first) return;
    const m = Number(first.date.slice(5, 7)) - 1;
    if (m !== lastMonth) {
      if (monthLabels.length === 0 || i - monthLabels[monthLabels.length - 1].col >= 3) monthLabels.push({ col: i, label: MONTHS[m] });
      lastMonth = m;
    }
  });

  function show(e: React.PointerEvent | React.FocusEvent, c: HeatCell) {
    const target = e.currentTarget as HTMLElement;
    const box = wrap.current?.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    if (!box) return;
    setTip({ x: r.left - box.left + r.width / 2, y: r.top - box.top, text: c.label });
  }

  return (
    <div ref={wrap} className="relative" onPointerLeave={() => setTip(null)}>
      <div className="overflow-x-auto pb-1 [direction:rtl]" role="img" aria-label={ariaLabel}>
        <div className="inline-block [direction:ltr]">
          <div className="relative mb-1 h-4 text-[0.6875rem] text-muted-foreground" style={{ width: weeks.length * (cell + gap) }}>
            {monthLabels.map((m) => (
              <span key={`${m.col}-${m.label}`} className="absolute" style={{ left: m.col * (cell + gap) }}>
                {m.label}
              </span>
            ))}
          </div>
          <div className="flex" style={{ gap }}>
            {weeks.map((w, i) => (
              <div key={i} className="flex flex-col" style={{ gap }}>
                {w.map((c) => {
                  const common = {
                    className: cn("block rounded-[3px] transition-transform", TONE[c.tone], onCellClick && c.tone !== "none" && "cursor-pointer hover:scale-125"),
                    style: { width: cell, height: cell },
                  };
                  if (c.tone === "none") return <span key={c.date} {...common} />;
                  return onCellClick ? (
                    <button
                      key={c.date}
                      type="button"
                      tabIndex={-1}
                      aria-label={c.label}
                      {...common}
                      onPointerEnter={(e) => show(e, c)}
                      onClick={() => onCellClick(c.date)}
                    />
                  ) : (
                    <span key={c.date} {...common} onPointerEnter={(e) => show(e, c)} />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      {tip ? (
        <div
          role="status"
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border bg-popover px-2 py-1 text-xs font-semibold text-popover-foreground shadow-[0_6px_20px_-8px_rgb(0_0_0/0.5)]"
          style={{ left: tip.x, top: tip.y - 6 }}
        >
          {tip.text}
        </div>
      ) : null}
    </div>
  );
}

export function HeatLegend({ labels }: { labels?: [string, string] }) {
  return (
    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <span>{labels?.[0] ?? "menos"}</span>
      {(["empty", "l1", "l2", "l3", "l4"] as const).map((t) => (
        <span key={t} className={cn("size-[11px] rounded-[3px]", TONE[t])} />
      ))}
      <span>{labels?.[1] ?? "mais"}</span>
    </div>
  );
}
