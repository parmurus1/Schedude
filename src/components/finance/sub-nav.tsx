"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/financeiro", label: "Potes" },
  { href: "/financeiro/lancamentos", label: "Lançamentos" },
  { href: "/financeiro/contas", label: "Contas" },
  { href: "/financeiro/investimentos", label: "Investimentos" },
  { href: "/financeiro/categorias", label: "Categorias" },
];

export function FinanceSubNav() {
  const path = usePathname();
  return (
    <nav aria-label="Seções do financeiro" className="-mx-4 mb-5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-1 rounded-lg bg-muted p-1">
        {LINKS.map((l) => {
          const active = path === l.href;
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn("inline-flex h-10 items-center rounded-md px-3.5 text-sm font-semibold text-muted-foreground", active && "bg-background text-foreground shadow-sm")}
              >
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
