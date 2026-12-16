"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeftRight, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TxDialog, type TxKind } from "./tx-dialog";

type Props = {
  pots: { id: string; name: string; balance: number }[];
  categories: { id: string; name: string }[];
  freePotId: string | null;
  today: string;
};

/** Botões de registro rápido. `?novo=gasto|entrada|transferir` abre direto (atalho do PWA). */
export function QuickActions(props: Props) {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const fromUrl = params.get("novo") as TxKind | null;
  const [open, setOpen] = useState<TxKind | null>(fromUrl && ["gasto", "entrada", "transferir"].includes(fromUrl) ? fromUrl : null);

  function close() {
    setOpen(null);
    if (fromUrl) router.replace(path, { scroll: false });
  }

  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        <Button onClick={() => setOpen("gasto")} className="h-12">
          <Minus /> Gasto
        </Button>
        <Button variant="secondary" onClick={() => setOpen("entrada")} className="h-12">
          <Plus /> Entrada
        </Button>
        <Button variant="secondary" onClick={() => setOpen("transferir")} className="h-12">
          <ArrowLeftRight /> Mover
        </Button>
      </div>
      {open ? <TxDialog key={open} open onOpenChange={(o) => !o && close()} initial={open} {...props} /> : null}
    </>
  );
}
