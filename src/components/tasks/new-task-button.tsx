"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TaskFormDialog } from "./task-form";

export function NewTaskButton({ defaultDate, label = "Nova tarefa", compact = false }: { defaultDate?: string; label?: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {compact ? (
        <Button size="icon" onClick={() => setOpen(true)} aria-label={label}>
          <Plus className="size-5" />
        </Button>
      ) : (
        <Button onClick={() => setOpen(true)}>
          <Plus /> {label}
        </Button>
      )}
      {open ? <TaskFormDialog open onOpenChange={setOpen} defaultDate={defaultDate} /> : null}
    </>
  );
}
