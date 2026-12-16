"use client";

import { useTransition } from "react";
import { ArrowDownToLine } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { pullToToday } from "@/lib/actions/tasks";

export function PullAllButton({ ids }: { ids: string[] }) {
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant="ghost"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await pullToToday(ids);
          if (r.ok) toast.success(r.message ?? "Feito.");
          else toast.error(r.error);
        })
      }
    >
      <ArrowDownToLine /> Todas para hoje
    </Button>
  );
}
