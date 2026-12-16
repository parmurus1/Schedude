import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Relatório semanal" };

export default function Page() {
  return (
    <>
      <PageHeader area="relatorio" title="Relatório semanal" />
      <p className="text-muted-foreground">Esta linha entra em operação numa próxima fase.</p>
    </>
  );
}
