import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Calendário" };

export default function Page() {
  return (
    <>
      <PageHeader area="calendario" title="Calendário" />
      <p className="text-muted-foreground">Esta linha entra em operação numa próxima fase.</p>
    </>
  );
}
