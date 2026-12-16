"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const subscribe = () => () => {};

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const current = mounted ? theme : "dark";
  const opts = [
    { v: "dark", label: "Escuro", Icon: Moon },
    { v: "light", label: "Claro", Icon: Sun },
  ];
  return (
    <div role="radiogroup" aria-label="Tema" className="inline-flex rounded-md bg-muted p-1">
      {opts.map(({ v, label, Icon }) => (
        <button
          key={v}
          role="radio"
          aria-checked={current === v}
          onClick={() => setTheme(v)}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-[6px] px-3 text-sm font-semibold text-muted-foreground transition-colors [@media(pointer:coarse)]:h-11",
            current === v && "bg-background text-foreground shadow-sm",
          )}
        >
          <Icon className="size-4" /> {label}
        </button>
      ))}
    </div>
  );
}
