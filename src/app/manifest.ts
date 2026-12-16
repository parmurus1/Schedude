import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Jarvis — organizador pessoal",
    short_name: "Jarvis",
    description: "Hoje, tarefas, grana, treino e constância num só lugar.",
    lang: "pt-BR",
    start_url: "/hoje",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#151a22",
    theme_color: "#151a22",
    categories: ["productivity", "lifestyle", "health"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Hoje", url: "/hoje", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Registrar gasto", url: "/financeiro?novo=gasto", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Registrar refeição", url: "/fisico/comida?novo=1", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
