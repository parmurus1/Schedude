import { cn } from "@/lib/utils";

/** Barra linear simples (sem anel). `tone` aceita qualquer cor CSS, normalmente uma var de linha. */
function Progress({ value, max = 100, tone = "var(--primary)", className, label }: { value: number; max?: number; tone?: string; className?: string; label?: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-label={label}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-muted", className)}
    >
      <div className="h-full rounded-full transition-[width] duration-300 ease-out" style={{ width: `${pct}%`, background: tone }} />
    </div>
  );
}

export { Progress };
