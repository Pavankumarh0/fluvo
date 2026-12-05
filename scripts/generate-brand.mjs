/**
 * Generates every logo asset from one geometric definition.
 * Run: node scripts/generate-brand.mjs
 *
 * The F monogram: a forward-leaning stem whose base is cut diagonally into a
 * speech-bubble tail (voice), a top bar ending in a forward slash (momentum),
 * and a detached middle bar (the "next step"). Built on a 64-unit grid with a
 * constant 14° lean so it stays crisp down to 16px.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import sharp from "sharp";

const NAVY = "#080D2B";
const LIME = "#C7FF26";
const WHITE = "#FFFFFF";

export const MARK_PATHS = [
  "M21.25 7H55.25L50.75 17H28.75L22.25 43L8.75 57Z",
  "M30 24H46.25L42.2 33H27.75Z",
];

const mark = (fill, transform = "") =>
  `<g${transform ? ` transform="${transform}"` : ""} fill="${fill}">${MARK_PATHS.map((d) => `<path d="${d}"/>`).join("")}</g>`;

// Custom angular wordmark "FLUVOCA" (unsheared 40-unit cap height, then leaned).
const LETTERS = [
  // F
  "M0 0H28L26 9H9V16H22V24H9V40H0Z",
  // L
  "M34 0H43V31H60V40H34Z",
  // U
  "M66 0H75V31H89V0H98V40H66Z",
  // V
  "M104 0H113L121 27L129 0H138L126 40H116Z",
  // O (counter cut with evenodd)
  "M144 0H174V40H144ZM153 9V31H165V9Z",
  // C
  "M180 0H210V9H189V31H210V40H180Z",
  // A (angular, triangular counter cut with evenodd)
  "M216 40L226 0H238L248 40H239L237 31H227L225 40ZM229 23H235L232 10Z",
];
const wordmark = (fill, x, y, scale) =>
  `<g transform="translate(${x} ${y}) scale(${scale}) translate(9 0) skewX(-12)" fill="${fill}" fill-rule="evenodd">${LETTERS.map((d) => `<path d="${d}"/>`).join("")}</g>`;

const svg = (w, h, body, title) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${title}"><title>${title}</title>${body}</svg>\n`;

// Construction grid used on the app icon (subtle, brand texture).
const grid = (size, color, opacity) => {
  const lines = [];
  for (let i = 1; i < 8; i++) {
    const p = (size / 8) * i;
    lines.push(`<path d="M${p} 0V${size}M0 ${p}H${size}"/>`);
  }
  return `<g stroke="${color}" stroke-opacity="${opacity}" stroke-width="${size / 512}">${lines.join("")}</g>`;
};

const appIcon = (size, padRatio, rounded = true) => {
  const inner = size * (1 - padRatio * 2);
  const s = inner / 64;
  const off = size * padRatio;
  const r = rounded ? size * 0.22 : 0;
  return svg(
    size,
    size,
    `<rect width="${size}" height="${size}" rx="${r}" fill="${NAVY}"/>${grid(size, LIME, 0.07)}${mark(LIME, `translate(${off} ${off}) scale(${s})`)}`,
    "App icon",
  );
};

const out = {};
out["brand/symbol-lime.svg"] = svg(64, 64, mark(LIME), "Symbol (for dark backgrounds)");
out["brand/symbol-navy.svg"] = svg(64, 64, mark(NAVY), "Symbol (for light backgrounds)");
// Primary horizontal logo: dark-background version (lime mark, white wordmark)
out["brand/logo-dark-bg.svg"] = svg(
  360,
  72,
  `${mark(LIME, "translate(4 4) scale(1)")}${wordmark(WHITE, 84, 16, 1)}`,
  "Logo for dark backgrounds",
);
// Light-background version (navy mark + navy wordmark; lime would fail contrast on white)
out["brand/logo-light-bg.svg"] = svg(
  360,
  72,
  `${mark(NAVY, "translate(4 4) scale(1)")}${wordmark(NAVY, 84, 16, 1)}`,
  "Logo for light backgrounds",
);
// Primary logo lockup on its own navy tile (social / docs)
out["brand/logo-primary.svg"] = svg(
  420,
  120,
  `<rect width="420" height="120" rx="24" fill="${NAVY}"/>${grid(360, LIME, 0.0)}${mark(LIME, "translate(28 28) scale(1)")}${wordmark(WHITE, 108, 40, 1)}`,
  "Primary logo",
);
out["brand/app-icon.svg"] = appIcon(512, 0.18);
out["brand/app-icon-maskable.svg"] = appIcon(512, 0.26, false);

mkdirSync("public/brand", { recursive: true });
for (const [file, content] of Object.entries(out)) writeFileSync(`public/${file}`, content);

// Favicon (Next metadata convention) – tight padding for legibility at 16px.
writeFileSync("src/app/icon.svg", appIcon(64, 0.1));

// Raster icons for PWA install / iOS home screen.
const raster = [
  ["public/icons/icon-192.png", appIcon(192, 0.18), 192],
  ["public/icons/icon-512.png", appIcon(512, 0.18), 512],
  ["public/icons/icon-maskable-512.png", appIcon(512, 0.26, false), 512],
  ["src/app/apple-icon.png", appIcon(180, 0.16, false), 180],
];
mkdirSync("public/icons", { recursive: true });
for (const [file, content, size] of raster) {
  await sharp(Buffer.from(content)).resize(size, size).png().toFile(file);
}
// Preview sheet for visual QA.
await sharp(Buffer.from(svg(900, 260,
  `<rect width="450" height="260" fill="${NAVY}"/><rect x="450" width="450" height="260" fill="${WHITE}"/>` +
  `${mark(LIME, "translate(40 40) scale(1.2)")}${wordmark(WHITE, 140, 62, 1.2)}` +
  `${mark(NAVY, "translate(490 40) scale(1.2)")}${wordmark(NAVY, 590, 62, 1.2)}` +
  `${mark(LIME, "translate(40 170) scale(0.5)")}${mark(NAVY, "translate(490 170) scale(0.25)")}` +
  `<g transform="translate(120 160)">${appIcon(64, 0.1).replace(/<\/?svg[^>]*>|<title>.*?<\/title>/g, "")}</g>`,
  "preview"))).png().toFile(process.argv[2] ?? "brand-preview.png");
console.log("brand assets written");
