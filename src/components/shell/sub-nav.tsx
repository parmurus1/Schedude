"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type SubNavLink = { href: string; label: string; match?: "exact" | "prefix" };

export function SubNav({ links, label }: { links: SubNavLink[]; label: string }) {
  const path = usePathname();
  return (
    <nav aria-label={label} className="-mx-4 mb-5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-1 rounded-lg bg-muted p-1">
        {links.map((l) => {
          const active = l.match === "prefix" ? path.startsWith(l.href) : path === l.href;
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
