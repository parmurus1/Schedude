"use client";

import { useOptimistic, useRef, useTransition } from "react";
import { toast } from "sonner";
import { Station } from "@/components/shell/station";
import { saveWin } from "@/lib/actions/today";
import type { DailyWin } from "@/lib/data/types";
import { cn } from "@/lib/utils";

const PLACEHOLDERS = ["Ex.: treinar 40 min", "Ex.: ler 10 páginas", "Ex.: arrumar o quarto"];

/** As 3 vitórias do dia: três estações amarelas, texto editável direto na linha. */
export function WinsEditor({ date, wins }: { date: string; wins: DailyWin[] }) {
  const base = [1, 2, 3].map((p) => wins.find((w) => w.position === p) ?? { position: p, text: "", done: false });
  const [optimistic, setOptimistic] = useOptimistic(base, (state, change: { position: number; done: boolean }) =>
    state.map((w) => (w.position === change.position ? { ...w, done: change.done } : w)),
  );
  const [, start] = useTransition();
  const doneCount = optimistic.filter((w) => w.done && w.text).length;

  return (
    <section aria-labelledby="wins-title" className="rounded-xl border bg-card px-2 pb-2 pt-3">
      <div className="flex items-baseline justify-between px-2 pb-1">
        <h2 id="wins-title" className="text-base font-extrabold">3 vitórias do dia</h2>
        <span className="tabular text-sm font-semibold text-muted-foreground" aria-live="polite">{doneCount}/3</span>
      </div>
      <ol className="relative">
        <span aria-hidden className="absolute bottom-6 left-[21px] top-6 w-[3px] rounded-full bg-line-hoje opacity-35" />
        {optimistic.map((w) => (
          <WinRow
            key={w.position}
            date={date}
            position={w.position}
            text={w.text}
            done={w.done}
            onToggle={() => {
              if (!w.text.trim()) {
                toast("Escreva a vitória antes de marcar.");
                return;
              }
              start(async () => {
                setOptimistic({ position: w.position, done: !w.done });
                const r = await saveWin(date, w.position, w.text, !w.done);
                if (!r.ok) toast.error(r.error);
              });
            }}
          />
        ))}
      </ol>
    </section>
  );
}

function WinRow({ date, position, text, done, onToggle }: { date: string; position: number; text: string; done: boolean; onToggle: () => void }) {
  const last = useRef(text);
  const [, start] = useTransition();
  function persist(value: string) {
    const v = value.trim();
    if (v === last.current) return;
    last.current = v;
    start(async () => {
      const r = await saveWin(date, position, v);
      if (!r.ok) toast.error(r.error);
    });
  }
  return (
    <li className="relative flex items-center gap-1">
      <Station done={done} onToggle={onToggle} color="var(--line-hoje)" label={`Vitória ${position}${done ? " conquistada" : ""}`} />
      <input
        aria-label={`Vitória ${position}`}
        defaultValue={text}
        placeholder={PLACEHOLDERS[position - 1]}
        maxLength={200}
        onBlur={(e) => persist(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
        className={cn(
          "h-11 min-w-0 flex-1 rounded-md bg-transparent px-2 font-semibold outline-none placeholder:font-normal placeholder:text-muted-foreground/70 focus-visible:bg-accent/60",
          done && "text-muted-foreground line-through decoration-2",
        )}
      />
    </li>
  );
}
