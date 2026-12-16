import { type AreaKey, areaByKey } from "@/lib/areas";
import { cn } from "@/lib/utils";

/**
 * Roundel: o "número da linha" da sinalização de metrô. Disco na cor da área com o ícone.
 * Assinatura visual do app — use em cabeçalhos e itens que pertencem a uma área.
 */
export function Roundel({ area, size = "md", className }: { area: AreaKey; size?: "sm" | "md" | "lg"; className?: string }) {
  const a = areaByKey[area];
  const Icon = a.icon;
  return (
    <span
      aria-hidden
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-full text-background",
        size === "sm" && "size-6 [&_svg]:size-3.5",
        size === "md" && "size-8 [&_svg]:size-4",
        size === "lg" && "size-10 [&_svg]:size-5",
        className,
      )}
      style={{ background: a.color }}
    >
      <Icon strokeWidth={2.5} />
    </span>
  );
}
