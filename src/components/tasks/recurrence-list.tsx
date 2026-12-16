"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { stopRecurrence } from "@/lib/actions/tasks";
import { WEEKDAYS_SHORT } from "@/lib/dates";

type Item = { id: string; title: string; label: string; kind: string; weekdays: number[]; month_day: number | null };

export function RecurrenceList({ items }: { items: Item[] }) {
  const [pending, start] = useTransition();
  return (
    <ul className="divide-y rounded-lg border bg-card">
      {items.map((r) => (
        <li key={r.id} className="flex min-h-14 items-center gap-3 px-4 py-2">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{r.title}</p>
            <p className="text-xs text-muted-foreground">
              {r.label}
              {r.kind === "weekly" ? ` · ${r.weekdays.map((d) => WEEKDAYS_SHORT[d]).join(", ")}` : ""}
              {r.kind === "monthly" ? ` · dia ${r.month_day}` : ""}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await stopRecurrence(r.id);
                if (res.ok) toast.success(res.message ?? "Feito.");
                else toast.error(res.error);
              })
            }
          >
            Parar
          </Button>
        </li>
      ))}
    </ul>
  );
}
