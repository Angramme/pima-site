// Prerenders the banner photos as prints: green, orange and blue areas of the photo as flat,
// hard-edged spot-colour stencils, slightly off register, under a black halftone (round dots
// on a 45° screen). Writes static/img/banners/print/<name>-<width>-<light|dark>.png.
// Run after adding or changing a banner:  node scripts/print-banners.ts
import { mkdirSync, readdirSync } from "node:fs";
import sharp from "sharp";

const SRC = "static/img/banners";
const OUT = `${SRC}/print`;
export const WIDTHS = [640, 960, 1280]; // 1280 covers a retina desktop and a 3x phone

const DOTS_PER_WIDTH = 213;        // dot rows across the image: a ~3px screen when shown ~640px wide
const ANGLE = Math.PI / 4;
const CONTRAST = 1.15;

type RGB = [number, number, number];
const THEMES: Record<"light" | "dark", { paper: RGB, ink: RGB }> = {
    light: { paper: [255, 255, 255], ink: [10, 10, 10] },      // --background / --foreground
    dark: { paper: [236, 235, 231], ink: [26, 25, 23] },       // the dark theme's light and dark
};

// Spot inks, printed in this order, each over the previous. Hue ranges in degrees.
const SPOTS: { name: string, color: RGB, hue: [number, number], minSat: number, offset: [number, number] }[] = [
    { name: "blue", color: [43, 68, 198], hue: [190, 250], minSat: 0.35, offset: [-1, 1] },
    { name: "green", color: [0, 169, 92], hue: [75, 165], minSat: 0.25, offset: [1, 1] },
    { name: "orange", color: [212, 87, 43], hue: [8, 45], minSat: 0.45, offset: [1, -1] },
];

const to_linear = (v: number) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
// linear luminance of each spot ink
const SPOT_LUM = SPOTS.map(({ color: [r, g, b] }) => 0.2126 * to_linear(r / 255) + 0.7152 * to_linear(g / 255) + 0.0722 * to_linear(b / 255));

/** hue in degrees, saturation and value in 0..1 */
function hsv(r: number, g: number, b: number): [number, number, number] {
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0;
    if(d > 0){
        if(max == r) h = ((g - b) / d) % 6;
        else if(max == g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h = (h * 60 + 360) % 360;
    }
    return [h, max == 0 ? 0 : d / max, max / 255];
}

/** three passes of a box blur ≈ a gaussian; rounds the stencil shapes and drops specks */
function blur(src: Float32Array, w: number, h: number, r: number){
    let a = src, b = new Float32Array(src.length);
    for(let pass = 0; pass < 3; pass++){
        for(let y = 0; y < h; y++){ // horizontal
            let acc = 0;
            for(let x = -r; x <= r; x++) acc += a[y * w + Math.min(w - 1, Math.max(0, x))];
            for(let x = 0; x < w; x++){
                b[y * w + x] = acc / (2 * r + 1);
                acc += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)];
            }
        }
        for(let x = 0; x < w; x++){ // vertical
            let acc = 0;
            for(let y = -r; y <= r; y++) acc += b[Math.min(h - 1, Math.max(0, y)) * w + x];
            for(let y = 0; y < h; y++){
                a[y * w + x] = acc / (2 * r + 1);
                acc += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x];
            }
        }
    }
    return a;
}

async function print(file: string, width: number){
    const { data, info } = await sharp(`${SRC}/${file}`).resize({ width }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const w = info.width, h = info.height, n = w * h;

    // stencil masks: pixels of each hue, blurred and cut at the middle into smooth shapes
    const masks = SPOTS.map(spot => {
        const m = new Float32Array(n);
        for(let i = 0; i < n; i++){
            const [hue, sat, val] = hsv(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);
            m[i] = hue >= spot.hue[0] && hue <= spot.hue[1] && sat >= spot.minSat && val >= 0.15 ? 1 : 0;
        }
        // a wide blur simplifies the outlines before the hard cut below
        return blur(m, w, h, Math.max(2, Math.round(w / 180)));
    });
    const shift = Math.max(1, Math.round(w / 640)); // misregistration in pixels

    const period = w / DOTS_PER_WIDTH;
    const cos = Math.cos(ANGLE) / period, sin = Math.sin(ANGLE) / period;
    const edge = 2.2 / period;
    const TAU = 2 * Math.PI;

    for(const [theme, { paper, ink }] of Object.entries(THEMES)){
        const out = Buffer.alloc(n * 3);
        for(let y = 0; y < h; y++){
            for(let x = 0; x < w; x++){
                const i = y * w + x;
                // black: halftone of the luminance, in linear light so the dots keep the tones
                let v = (0.2126 * data[i * 3] + 0.7152 * data[i * 3 + 1] + 0.0722 * data[i * 3 + 2]) / 255;
                v = Math.min(1, Math.max(0, (v - 0.5) * CONTRAST + 0.5));
                const u = x * cos + y * sin, t = -x * sin + y * cos;
                const spot = 0.5 + 0.25 * (Math.cos(TAU * u) + Math.cos(TAU * t));
                // printed in order: the spot colours as flat stencils with hard edges, each a
                // little off register, then the black dots over them
                let base: number[] = paper, base_lum = 1;
                SPOTS.forEach((s, j) => {
                    const sx = Math.min(w - 1, Math.max(0, x - s.offset[0] * shift));
                    const sy = Math.min(h - 1, Math.max(0, y - s.offset[1] * shift));
                    if(masks[j][sy * w + sx] >= 0.5){ base = s.color; base_lum = SPOT_LUM[j]; }
                });
                // the black only darkens from what is under it: over an ink, the tone is
                // measured against that ink's lightness, so the colour still shows through
                // (with the shadows lifted, so the ink stays visible in dark areas)
                const relative = Math.min(1, to_linear(v) / base_lum);
                const lum = base_lum < 1 ? Math.sqrt(relative) : relative;
                const k = Math.min(1, Math.max(0, (spot - lum) / edge + 0.5));
                const rgb = base.map((c, ch) => c + (ink[ch] - c) * k);
                out[i * 3] = rgb[0]; out[i * 3 + 1] = rgb[1]; out[i * 3 + 2] = rgb[2];
            }
        }
        const name = file.replace(/\.\w+$/, "");
        await sharp(out, { raw: { width: w, height: h, channels: 3 } })
            .png({ palette: true, colors: 64, dither: 0, compressionLevel: 9 })
            .toFile(`${OUT}/${name}-${width}-${theme}.png`);
    }
    console.log(`${file} ${w}x${h}`);
}

mkdirSync(OUT, { recursive: true });
for(const file of readdirSync(SRC).filter(f => /\.(jpe?g|png)$/i.test(f)))
    for(const width of WIDTHS) await print(file, width);
