/**
 * Generates all PWA/SEO image assets from the official NAPPD logo.
 * Run: node scripts/generate-icons.mjs
 *
 * Outputs:
 *   src/app/favicon.ico          — multi-size 16/32/48 ICO
 *   src/app/icon.png              — 256×256 PNG (browser favicon)
 *   src/app/apple-icon.png        — 180×180 PNG (iOS home screen)
 *   src/app/opengraph-image.png   — 1200×630 social sharing card
 *   public/icon-192.png           — PWA manifest icon
 *   public/icon-512.png           — PWA manifest icon
 *   public/nappd-logo.png         — schema.org logo reference
 */
import sharp from "sharp";
import pngToIco from "png-to-ico";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const logoPath = join(root, "public/images/nappd-logo.webp");
const tmp = join(root, ".icon-tmp");
mkdirSync(tmp, { recursive: true });

const NAVY = "#102b46";
const BLUE = "#0057b8";
const CYAN = "#00b9e8";

// Sampled from the logo's own background so letterboxed edges blend seamlessly.
const LOGO_BG = { r: 105, g: 126, b: 148, alpha: 1 };

async function png(size, out, { bg } = {}) {
  let img = sharp(logoPath).resize(size, size, { fit: "contain", background: bg ?? { r: 0, g: 0, b: 0, alpha: 0 } });
  if (bg) img = img.flatten({ background: bg });
  await img.png().toFile(out);
  console.log("wrote", out);
}

// --- favicon sizes -> ICO ---
const icoSizes = [16, 32, 48];
const icoPaths = [];
for (const s of icoSizes) {
  const p = join(tmp, `favicon-${s}.png`);
  await png(s, p);
  icoPaths.push(p);
}
const ico = await pngToIco(icoPaths);
writeFileSync(join(root, "src/app/favicon.ico"), ico);
console.log("wrote src/app/favicon.ico");

// --- standard icons ---
await png(256, join(root, "src/app/icon.png"));
await png(180, join(root, "src/app/apple-icon.png"), { bg: LOGO_BG });
await png(192, join(root, "public/icon-192.png"));
await png(512, join(root, "public/icon-512.png"));
await png(512, join(root, "public/nappd-logo.png"));

// --- Open Graph image 1200x630 ---
const logoH = 340;
const logoW = Math.round((logoH * 1536) / 1024);
const logoResized = await sharp(logoPath)
  .resize(logoW, logoH, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toBuffer();

const textSvg = Buffer.from(`
<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="${NAVY}"/>
  <rect x="0" y="0" width="1200" height="10" fill="${CYAN}"/>
  <rect x="0" y="620" width="1200" height="10" fill="${BLUE}"/>
  <text x="80" y="300" font-family="Segoe UI, Arial, sans-serif" font-size="64" font-weight="700" fill="#ffffff">Advancing the rights, dignity</text>
  <text x="80" y="380" font-family="Segoe UI, Arial, sans-serif" font-size="64" font-weight="700" fill="#ffffff">and inclusion of persons with</text>
  <text x="80" y="460" font-family="Segoe UI, Arial, sans-serif" font-size="64" font-weight="700" fill="#9fd0f2">psychosocial disabilities</text>
  <text x="80" y="540" font-family="Segoe UI, Arial, sans-serif" font-size="34" font-weight="600" fill="${CYAN}">NAPPD Zimbabwe — Nothing Without Us</text>
</svg>`);

await sharp(textSvg)
  .composite([{ input: logoResized, left: 1200 - logoW - 80, top: (630 - logoH) / 2 }])
  .png()
  .toFile(join(root, "src/app/opengraph-image.png"));
console.log("wrote src/app/opengraph-image.png");

console.log("done");
