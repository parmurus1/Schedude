"use client";

import { useEffect, useState, useTransition } from "react";
import { Loader2, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { searchFoods } from "@/lib/actions/nutrition";
import { int, num } from "@/lib/format";

export type FoodHit = Awaited<ReturnType<typeof searchFoods>>[number];

/** Busca na TACO + alimentos próprios (sem acento, tolera erro de digitação). */
export function FoodSearch({ onPick, autoFocus }: { onPick: (f: FoodHit) => void; autoFocus?: boolean }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<FoodHit[]>([]);
  const [searched, setSearched] = useState("");
  const [pending, start] = useTransition();

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const t = setTimeout(() => {
      start(async () => {
        const r = await searchFoods(term);
        setHits(r);
        setSearched(term);
      });
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const show = q.trim().length >= 2;
  return (
    <div className="grid gap-2">
      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ex.: arroz, feijão, frango grelhado"
          aria-label="Buscar alimento"
          autoFocus={autoFocus}
          className="pl-9"
        />
        {pending ? <Loader2 aria-hidden className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" /> : null}
      </div>
      {show && searched && hits.length === 0 && !pending ? (
        <p className="px-1 text-sm text-muted-foreground">Nada encontrado para “{searched}”. Tente outra palavra ou cadastre na aba Manual.</p>
      ) : null}
      {show && hits.length ? (
        <ul className="max-h-[42vh] divide-y overflow-y-auto rounded-lg border" aria-label="Resultados">
          {hits.map((h) => (
            <li key={`${h.kind}-${h.id}`}>
              <button type="button" onClick={() => onPick(h)} className="flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left hover:bg-accent">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold leading-snug">{h.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{h.kind === "user" ? `★ ${h.detail}` : h.detail}</span>
                </span>
                <span className="tabular shrink-0 text-right text-xs text-muted-foreground">
                  {int(h.kcal)} kcal
                  <br />
                  {num(h.protein_g)} g prot
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {show ? <p className="px-1 text-[0.7rem] text-muted-foreground">Valores por 100 g · TACO/NEPA-Unicamp</p> : null}
    </div>
  );
}
