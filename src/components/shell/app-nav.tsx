"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { AREAS, MOBILE_PRIMARY, areaByKey } from "@/lib/areas";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Sidebar no desktop (lg+). */
export function Sidebar() {
  const pathname = usePathname();
  return (
    <nav aria-label="Áreas" className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r bg-surface-2 px-3 py-5 lg:flex">
      <Link href="/hoje" className="mb-6 flex items-center gap-2.5 px-2">
        <span aria-hidden className="grid size-8 place-items-center rounded-full bg-signal text-sm font-black text-signal-foreground">J</span>
        <span className="text-lg font-extrabold tracking-tight">Jarvis</span>
      </Link>
      <ul className="flex flex-1 flex-col gap-0.5">
        {AREAS.map((a) => {
          const active = isActive(pathname, a.href);
          const Icon = a.icon;
          return (
            <li key={a.key} className={a.key === "configuracoes" ? "mt-auto" : undefined}>
              <Link
                href={a.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex h-10 items-center gap-3 rounded-md px-2 text-sm font-semibold text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground",
                  active && "bg-accent text-foreground",
                )}
              >
                <span
                  aria-hidden
                  className={cn("grid size-6 place-items-center rounded-full transition-colors [&_svg]:size-3.5", active ? "text-background" : "")}
                  style={active ? { background: a.color } : { color: a.color }}
                >
                  <Icon strokeWidth={2.5} />
                </span>
                {a.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Barra inferior no celular: 4 abas fixas + "Mais". */
export function BottomNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const primary = MOBILE_PRIMARY.map((k) => areaByKey[k]);
  const rest = AREAS.filter((a) => !MOBILE_PRIMARY.includes(a.key));
  const restActive = rest.some((a) => isActive(pathname, a.href));

  return (
    <>
      <nav aria-label="Áreas" className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t bg-surface-2/95 backdrop-blur-md lg:hidden">
        <ul className="mx-auto grid h-[var(--nav-height)] max-w-lg grid-cols-5">
          {primary.map((a) => {
            const active = isActive(pathname, a.href);
            const Icon = a.icon;
            return (
              <li key={a.key}>
                <Link
                  href={a.href}
                  aria-current={active ? "page" : undefined}
                  className={cn("flex h-full flex-col items-center justify-center gap-1 text-[0.6875rem] font-semibold text-muted-foreground transition-colors", active && "text-foreground")}
                >
                  <span
                    aria-hidden
                    className={cn("grid h-7 w-12 place-items-center rounded-full transition-colors duration-200 [&_svg]:size-[1.15rem]", active && "text-background")}
                    style={active ? { background: a.color } : undefined}
                  >
                    <Icon strokeWidth={active ? 2.5 : 2} />
                  </span>
                  {a.short}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className={cn("flex h-full w-full flex-col items-center justify-center gap-1 text-[0.6875rem] font-semibold text-muted-foreground", restActive && "text-foreground")}
            >
              <span aria-hidden className={cn("grid h-7 w-12 place-items-center rounded-full [&_svg]:size-[1.15rem]", restActive && "bg-accent")}>
                <MoreHorizontal />
              </span>
              Mais
            </button>
          </li>
        </ul>
      </nav>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogTitle>Outras linhas</DialogTitle>
          <ul className="grid grid-cols-1 gap-1">
            {rest.map((a) => {
              const Icon = a.icon;
              const active = isActive(pathname, a.href);
              return (
                <li key={a.key}>
                  <Link
                    href={a.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn("flex min-h-12 items-center gap-3 rounded-md px-2 text-base font-semibold hover:bg-accent", active && "bg-accent")}
                  >
                    <span aria-hidden className="grid size-8 place-items-center rounded-full text-background [&_svg]:size-4" style={{ background: a.color }}>
                      <Icon strokeWidth={2.5} />
                    </span>
                    {a.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
