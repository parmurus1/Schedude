"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteTransaction } from "@/lib/actions/finance";

export function DeleteTxButton({ id, label, grouped }: { id: string; label: string; grouped?: boolean }) {
  const [pending, start] = useTransition();
  return (
    <Button
      size="icon"
      variant="ghost"
      aria-label={`Apagar ${label}`}
      disabled={pending}
      onClick={() => {
        const msg = grouped ? `Apagar "${label}"? A distribuição inteira nos potes é desfeita.` : `Apagar "${label}"?`;
        if (!window.confirm(msg)) return;
        start(async () => {
          const r = await deleteTransaction(id);
          if (r.ok) toast.success(r.message);
          else toast.error(r.error);
        });
      }}
    >
      <Trash2 className="size-4 text-muted-foreground" />
    </Button>
  );
}
