import { Info } from "lucide-react";

/** Aviso permanente em toda tela de nutrição (regra de saúde do app). */
export function NutritionDisclaimer() {
  return (
    <p className="flex gap-2 rounded-lg bg-muted px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
      <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>
        Números são <strong className="font-semibold text-foreground">estimativas, não prescrição</strong>. Vale validar com médico ou nutricionista. Quem cozinha em casa são seus pais: a meta é uma faixa flexível ao que é servido, não uma regra para cumprir à risca.
      </span>
    </p>
  );
}
