import { FinanceSubNav } from "@/components/finance/sub-nav";
import { PageHeader } from "@/components/shell/page-header";

export default function FinanceLayout({ children }: LayoutProps<"/financeiro">) {
  return (
    <>
      <PageHeader area="financeiro" title="Financeiro" subtitle="Envelopes: cada real tem um pote." />
      <FinanceSubNav />
      {children}
    </>
  );
}
