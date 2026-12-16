import type { ReactNode } from "react";
import type { AreaKey } from "@/lib/areas";
import { Roundel } from "./roundel";

export function PageHeader({ area, title, subtitle, actions }: { area: AreaKey; title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex items-center gap-3 pb-5 pt-2">
      <Roundel area={area} size="lg" />
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-2xl font-extrabold leading-tight tracking-[-0.01em]">{title}</h1>
        {subtitle ? <p className="truncate text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
    </header>
  );
}

/** Título de seção dentro de uma página. Mais espaço acima do que abaixo. */
export function SectionTitle({ children, action, color }: { children: ReactNode; action?: ReactNode; color?: string }) {
  return (
    <div className="mb-2 mt-7 flex items-center justify-between gap-2 first:mt-0">
      <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.06em] text-muted-foreground">
        {color ? <span aria-hidden className="h-3.5 w-1 rounded-full" style={{ background: color }} /> : null}
        {children}
      </h2>
      {action}
    </div>
  );
}
