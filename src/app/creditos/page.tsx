import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Créditos" };

export default function CreditosPage() {
  return (
    <main className="safe-top mx-auto max-w-2xl px-5 py-10">
      <Link href="/configuracoes" className="text-sm text-muted-foreground underline">← Voltar</Link>
      <h1 className="mt-4 text-2xl font-extrabold">Créditos e fontes de dados</h1>
      <section className="mt-6 space-y-2 text-sm leading-relaxed">
        <h2 className="text-base font-bold">Tabela de alimentos</h2>
        <p>
          Composição nutricional: <strong>TACO — Tabela Brasileira de Composição de Alimentos</strong>, 4ª edição revisada e ampliada.
          Núcleo de Estudos e Pesquisas em Alimentação (NEPA), Universidade Estadual de Campinas (UNICAMP). Campinas: NEPA-UNICAMP, 2011. 161 p.
          A reprodução é permitida desde que citada a fonte.
        </p>
        <p>
          Produtos industrializados por código de barras: <strong>Open Food Facts</strong> (openfoodfacts.org), base colaborativa
          licenciada sob Open Database License (ODbL).
        </p>
        <h2 className="pt-4 text-base font-bold">Avisos</h2>
        <p className="text-muted-foreground">
          Metas de calorias, proteína e treino são estimativas, não prescrição. Valide com um médico ou nutricionista.
        </p>
      </section>
    </main>
  );
}
