// Gera os ícones PNG do PWA a partir de SVG. Rode: node scripts/generate-icons.mjs
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const BG = "#151a22";
const SIGNAL = "#f4c63d";

// "J" desenhado como traço (sem depender de fonte instalada)
const glyph = (cx, cy, s) => {
  const w = 0.13 * s; // espessura
  const top = cy - 0.2 * s;
  const x = cx + 0.07 * s;
  const r = 0.11 * s;
  const bottom = cy + 0.1 * s;
  return `<path d="M ${x - 0.13 * s} ${top} H ${x + 0.04 * s} M ${x} ${top} V ${bottom} A ${r} ${r} 0 0 1 ${x - 2 * r} ${bottom}" fill="none" stroke="${BG}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
};

const iconSvg = (size, { maskable = false } = {}) => {
  const c = size / 2;
  const disc = maskable ? size * 0.3 : size * 0.4; // maskable respeita a zona segura (80%)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${maskable ? 0 : size * 0.22}" fill="${BG}"/>
  <circle cx="${c}" cy="${c}" r="${disc}" fill="${SIGNAL}"/>
  ${glyph(c, c, disc * 2)}
</svg>`;
};

// Badge da notificação (monocromático, fundo transparente)
const badgeSvg = (size) => {
  const c = size / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <circle cx="${c}" cy="${c}" r="${size * 0.46}" fill="#fff"/>
  ${glyph(c, c, size * 0.92).replace(`stroke="${BG}"`, 'stroke="#000"')}
</svg>`;
};

mkdirSync("public/icons", { recursive: true });
const jobs = [
  ["icon-192.png", iconSvg(192)],
  ["icon-512.png", iconSvg(512)],
  ["maskable-192.png", iconSvg(192, { maskable: true })],
  ["maskable-512.png", iconSvg(512, { maskable: true })],
  ["apple-touch-icon.png", iconSvg(180, { maskable: true })],
  ["badge-96.png", badgeSvg(96)],
];
for (const [name, svg] of jobs) {
  await sharp(Buffer.from(svg)).png().toFile(`public/icons/${name}`);
  console.log("ok", name);
}
await sharp(Buffer.from(iconSvg(48))).png().toFile("src/app/icon.png");
console.log("ok src/app/icon.png");
