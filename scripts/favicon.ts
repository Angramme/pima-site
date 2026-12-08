// Renders the favicon: "Æ" in Helvetica, black on white. Run: node scripts/favicon.ts
// (writes public/favicon.png and public/apple-touch-icon.png; needs Helvetica installed, as on macOS)
import sharp from "sharp";

// centred on the capitals, not the em box: Helvetica's cap height is 0.717 em
const FONT_SIZE = 72;
const BASELINE = 50 + 0.717*FONT_SIZE/2;
// and on the ink, not the advance width: the Æ's side bearings are uneven
const X = 51.4;

const svg = (size: number) => Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
    <rect width="100" height="100" fill="#fff" />
    <text x="${X}" y="${BASELINE}" text-anchor="middle" font-family="Helvetica" font-size="${FONT_SIZE}" fill="#000">Æ</text>
</svg>`);

await sharp(svg(256)).png().toFile("public/favicon.png");
await sharp(svg(180)).png().toFile("public/apple-touch-icon.png");
