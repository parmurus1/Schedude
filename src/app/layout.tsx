import type { Metadata, Viewport } from "next";
import { Overpass } from "next/font/google";
import { Providers } from "@/components/shell/providers";
import "./globals.css";

const overpass = Overpass({
  variable: "--font-overpass",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Jarvis", template: "%s · Jarvis" },
  description: "Organizador de vida pessoal: hoje, tarefas, grana, treino e constância.",
  applicationName: "Jarvis",
  appleWebApp: { capable: true, title: "Jarvis", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#151a22" },
    { media: "(prefers-color-scheme: light)", color: "#f9fafc" },
  ],
};

const DIRECTION_CONTRACT = `<!--
impeccable direction contract · seed 2aa0b5ec (degraded roll, candidate 6)
THESIS: Jarvis é um mapa de metrô da própria vida. Cada área é uma linha com cor própria; o dia é uma linha com estações.
WORLD: sinalização de metrô de São Paulo à noite. Grafite frio, amarelo de sinalização como acento, cores de linha só como identidade (roundel, linha do dia, heatmap). Overpass (tipografia de sinalização viária), números tabulares.
FIRST VIEWPORT: Hoje abre com as 3 vitórias e a linha do dia — estações abertas/preenchidas em vez de cards.
SIGNATURE: roundel por área + linha do dia com estações; marcar uma estação a preenche (220ms, ease-out-expo).
GUARDRAILS: Operate mode. Nada de vermelho alarme, culpa, eyebrow, hero-metric, grade de cards iguais, anéis de progresso.
-->`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${overpass.variable} dark h-full`} suppressHydrationWarning>
      <body className="min-h-full">
        <div hidden dangerouslySetInnerHTML={{ __html: DIRECTION_CONTRACT }} />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
