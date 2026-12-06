/**
 * Generates every logo asset from one geometric definition.
 * Run: node scripts/generate-brand.mjs
 *
 * The B monogram: a forward-leaning B whose stem ends in a speech-bubble tail
 * (voice; "bol" means "speak"), with chamfered bowls for momentum. Built on a
 * 64-unit grid with a constant 14° lean so it stays crisp down to 16px. The
 * counters are cut with the even-odd fill rule.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import sharp from "sharp";

const NAVY = "#080D2B";
const LIME = "#C7FF26";
const WHITE = "#FFFFFF";

export const MARK_PATHS = [
  "M27.75 7L53.75 7L58.25 13L55.25 25L50.25 29L55.25 33L50.75 51L43.25 57L5.25 57L18.25 45ZM34.75 15L48.75 15L46.25 25L32.25 25ZM30.25 33L46.25 33L42.25 49L26.25 49Z",
];

const mark = (fill, transform = "") =>
  `<g${transform ? ` transform="${transform}"` : ""} fill="${fill}" fill-rule="evenodd">${MARK_PATHS.map((d) => `<path d="${d}"/>`).join("")}</g>`;

// Custom angular wordmark "BOLRA" (unsheared 40-unit cap height, then leaned).
const LETTERS = [
  // B (two counters cut with evenodd)
  "M0 0H24L30 6V16L27 20L30 24V34L24 40H0ZM9 8V16H21V8ZM9 24V32H21V24Z",
  // O
  "M36 0H66V40H36ZM45 9V31H57V9Z",
  // L
  "M72 0H81V31H98V40H72Z",
  // R
  "M104 0H128L134 6V18L128 24L134 40H124L118 24H113V40H104ZM113 8V16H125V8Z",
  // A (angular, triangular counter cut with evenodd)
  "M140 40L150 0H162L172 40H163L161 31H151L149 40ZM153 23H159L156 10Z",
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
