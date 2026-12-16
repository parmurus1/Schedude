import { PageHeader } from "@/components/shell/page-header";
import { SubNav } from "@/components/shell/sub-nav";

const LINKS = [
  { href: "/fisico", label: "Treino" },
  { href: "/fisico/comida", label: "Comida", match: "prefix" as const },
  { href: "/fisico/progresso", label: "Progresso" },
  { href: "/fisico/medidas", label: "Medidas" },
];

export default function FisicoLayout({ children }: LayoutProps<"/fisico">) {
  return (
    <>
      <PageHeader area="fisico" title="Físico" subtitle="O placar: força, constância, sono e energia." />
      <SubNav links={LINKS} label="Seções do físico" />
      {children}
    </>
  );
}
