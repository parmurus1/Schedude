"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { Station } from "@/components/shell/station";
import { HabitIcon } from "@/components/habits/habit-icon";
import { setHabitLog } from "@/lib/actions/habits";

type Item = { id: string; name: string; icon: string; status: string | null };

export function HabitChecklist({ habits, date }: { habits: Item[]; date: string }) {
  const [optimistic, set] = useOptimistic(habits, (state, c: { id: string; status: string | null }) =>
    state.map((h) => (h.id === c.id ? { ...h, status: c.status } : h)),
  );
  const [, start] = useTransition();
  if (!optimistic.length) return <p className="py-2 text-sm text-muted-foreground">Nenhum hábito cobrado hoje. Folga merecida.</p>;
  return (
    <ul className="grid gap-x-4 sm:grid-cols-2">
      {optimistic.map((h) => {
        const done = h.status === "done";
        return (
          <li key={h.id} className="flex items-center gap-1">
            <Station
              done={Boolean(h.status)}
              variant={h.status === "joker" ? "joker" : "done"}
              color="var(--line-constancia)"
              label={done ? `Desmarcar ${h.name}` : `Marcar ${h.name}`}
              onToggle={() =>
                start(async () => {
                  const next = h.status ? null : "done";
                  set({ id: h.id, status: next });
                  const r = await setHabitLog(h.id, date, next);
                  if (!r.ok) toast.error(r.error);
                })
              }
            />
            <HabitIcon name={h.icon} className="size-4 shrink-0 text-muted-foreground" />
            <span className={done ? "font-semibold text-muted-foreground" : "font-semibold"}>{h.name}</span>
            {h.status === "joker" ? <span className="text-xs text-muted-foreground">(coringa)</span> : null}
          </li>
        );
      })}
    </ul>
  );
}
