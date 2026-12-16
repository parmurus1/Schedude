import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Tarefas" };

export default function Page() {
  return (
    <>
      <PageHeader area="tarefas" title="Tarefas" />
      <p className="text-muted-foreground">Esta linha entra em operação numa próxima fase.</p>
    </>
  );
}
