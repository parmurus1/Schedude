import { SubNav } from "@/components/shell/sub-nav";

const LINKS = [
  { href: "/financeiro", label: "Potes" },
  { href: "/financeiro/lancamentos", label: "Lançamentos" },
  { href: "/financeiro/contas", label: "Contas" },
  { href: "/financeiro/investimentos", label: "Investimentos" },
  { href: "/financeiro/categorias", label: "Categorias" },
];

export function FinanceSubNav() {
  return <SubNav links={LINKS} label="Seções do financeiro" />;
}
