"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Estação: o marcador da "linha do dia". Aberta = anel na cor da linha; feita = disco cheio.
 * Área de toque de 44px; o desenho tem 22px.
 */
export function Station({
  done,
  onToggle,
  color = "var(--line-hoje)",
  label,
  disabled,
  variant = "done",
  className,
}: {
  done: boolean;
  onToggle?: () => void;
  color?: string;
  label: string;
  disabled?: boolean;
  /** "joker" desenha o dia protegido por coringa (tracejado). */
  variant?: "done" | "joker";
  className?: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      className={cn("group relative grid size-11 shrink-0 place-items-center rounded-full outline-none disabled:opacity-50", className)}
      style={{ "--c": color } as React.CSSProperties}
    >
      <span
        aria-hidden
        className={cn(
          "grid size-[22px] place-items-center rounded-full border-[2.5px] border-[var(--c)] bg-background transition-[background-color,transform] duration-200 ease-[var(--ease-out-expo)] group-hover:scale-110 group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-background",
          done && variant === "done" && "animate-station-in bg-[var(--c)]",
          done && variant === "joker" && "border-dashed",
        )}
      >
        {done && variant === "done" ? <Check className="size-3 text-background" strokeWidth={4} /> : null}
      </span>
    </button>
  );
}
