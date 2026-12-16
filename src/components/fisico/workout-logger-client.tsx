"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

/** Só no navegador: o rascunho do treino fica no localStorage (não se perde se o app fechar). */
export const WorkoutLogger = dynamic(() => import("./workout-logger"), {
  ssr: false,
  loading: () => (
    <div className="grid gap-3">
      <Skeleton className="h-10 w-40" />
      <Skeleton className="h-40" />
      <Skeleton className="h-40" />
    </div>
  ),
});
