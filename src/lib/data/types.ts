import type { Database } from "@/lib/supabase/database.types";

type T = Database["public"]["Tables"];
export type Row<K extends keyof T> = T[K]["Row"];

export type Task = Row<"tasks">;
export type TaskRecurrence = Row<"task_recurrences">;
export type EventRow = Row<"events">;
export type Habit = Row<"habits">;
export type HabitLog = Row<"habit_logs">;
export type DailyWin = Row<"daily_wins">;

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };
