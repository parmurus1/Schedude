"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HabitFormDialog } from "./habit-form";

export function NewHabitButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="icon" aria-label="Novo hábito" onClick={() => setOpen(true)}><Plus className="size-5" /></Button>
      {open ? <HabitFormDialog open onOpenChange={setOpen} /> : null}
    </>
  );
}
