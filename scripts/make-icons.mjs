// Builds the favicons and social image from src/assets/corgi-logo.svg.
// Run with: npm run icons
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const BRAND = '#FF5C00';
const logo = fs.readFileSync(new URL('../src/assets/corgi-logo.svg', import.meta.url), 'utf8');

// The first <path> in the logo is the corgi mark (x 0 to 22.55, y 0 to 23.87).
// The second is the wordmark, which is too small to read at favicon size.
const markPath = logo.match(/<path[\s\S]*?\/>/)?.[0];
if (!markPath) throw new Error('Could not find the corgi mark in corgi-logo.svg');

// Square 24 x 24 viewBox with the mark centred horizontally.
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-0.73 0 24 24" fill="none">
${markPath.replace(/fill="[^"]*"/, `fill="${BRAND}"`)}
</svg>
`;

const out = (name) => fileURLToPath(new URL(`../public/${name}`, import.meta.url));
fs.writeFileSync(out('favicon.svg'), favicon);

const png = (size, padding, background) =>
  sharp(Buffer.from(favicon), { density: 72 * Math.ceil(size / 24) * 2 })
    .resize(size - padding * 2, size - padding * 2, { fit: 'contain', background })
    .extend({ top: padding, bottom: padding, left: padding, right: padding, background })
    .flatten(background.alpha === 1 ? { background } : false)
    .png();

const clear = { r: 0, g: 0, b: 0, alpha: 0 };
const white = { r: 255, g: 255, b: 255, alpha: 1 };

await png(32, 0, clear).toFile(out('favicon-32.png'));
await png(180, 20, white).toFile(out('apple-touch-icon.png'));

// Open Graph image: the full logo centred on white, 1200 x 630.
const fullLogo = await sharp(Buffer.from(logo), { density: 1200 }).resize({ width: 640 }).png().toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 4, background: white } })
  .composite([{ input: fullLogo, gravity: 'centre' }])
  .png()
  .toFile(out('og-image.png'));

console.log('Wrote favicon.svg, favicon-32.png, apple-touch-icon.png and og-image.png to public/');
