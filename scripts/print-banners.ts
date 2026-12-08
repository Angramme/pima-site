// Prerenders the banner photos as prints: one or two spot colours taken from the photo itself
// (its dominant hue, plus a roughly complementary one when the photo has it), laid as flat,
// hard-edged stencils over more than half of the image, slightly off register, under a black
// halftone of round dots on a 45° screen.
// Writes static/img/banners/print/<name>-<width>-<light|dark>.png.
// Run after adding or changing a banner:  node scripts/print-banners.ts
import { mkdirSync, readdirSync } from "node:fs";
import sharp from "sharp";

const SRC = "static/img/banners";
const OUT = `${SRC}/print`;
export const WIDTHS = [640, 960, 1280]; // 1280 covers a retina desktop and a 3x phone

const DOTS_PER_WIDTH = 213;        // dot rows across the image: a ~3px screen when shown ~640px wide
const ANGLE = Math.PI / 4;
const CONTRAST = 1.15;
const COVERAGE = 0.55;             // share of the image under a stencil
const OFFSETS: [number, number][] = [[1, 1], [-1, -1]]; // misregistration of each ink, in steps
const GREEN_SHARE = 0.1;           // green leads if it is at least this share of the photo's colour

type RGB = [number, number, number];
const THEMES: Record<"light" | "dark", { paper: RGB, ink: RGB }> = {
    light: { paper: [255, 255, 255], ink: [10, 10, 10] },      // --background / --foreground
    dark: { paper: [236, 235, 231], ink: [26, 25, 23] },       // the dark theme's light and dark
};

const to_linear = (v: number) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const luminance = ([r, g, b]: RGB) => 0.2126 * to_linear(r / 255) + 0.7152 * to_linear(g / 255) + 0.0722 * to_linear(b / 255);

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

function from_hsv(h: number, s: number, v: number): RGB {
    const f = (n: number) => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))); };
    return [f(5), f(3), f(1)];
}

const hue_distance = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

/**
 * The photo's own inks: its dominant hue (green when the photo has enough of it), and a second
 * one roughly opposite on the colour wheel
 * if the photo has enough of it. Each is the photo's average colour around that hue, made into
 * a flat, muted ink.
 */
function palette(data: Buffer, n: number): { color: RGB, hue: number }[] {
    const BINS = 36;
    const weight = new Float64Array(BINS);
    const sums = Array.from({ length: BINS }, () => [0, 0, 0]);
    for(let i = 0; i < n; i++){
        const [h, s, v] = hsv(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);
        if(s < 0.2 || v < 0.15) continue;
        const b = Math.floor(h / (360 / BINS)) % BINS, wgt = s * v;
        weight[b] += wgt;
        for(let c = 0; c < 3; c++) sums[b][c] += data[i * 3 + c] * wgt;
    }
    // circular smoothing, so a hue split across two bins still counts as one peak
    const smooth = weight.map((_, b) => weight[(b + BINS - 1) % BINS] + 2 * weight[b] + weight[(b + 1) % BINS]);
    const ink_at = (b: number) => {
        const near = [(b + BINS - 1) % BINS, b, (b + 1) % BINS];
        const total = near.reduce((a, k) => a + weight[k], 0) || 1;
        const avg = [0, 1, 2].map(c => near.reduce((a, k) => a + sums[k][c], 0) / total);
        const [h, s, v] = hsv(avg[0], avg[1], avg[2]);
        // muted like real print inks, not screen colours: saturation 45–60%, brightness 55–75%
        return { color: from_hsv(h, Math.min(0.6, Math.max(s, 0.45)), Math.min(0.75, Math.max(v, 0.55))), hue: h };
    };
    let first = smooth.indexOf(Math.max(...smooth));
    // green is preferred: it leads whenever greens (75–165°) make up GREEN_SHARE of the
    // photo's colour, as its strongest green peak
    const is_green = (b: number) => b * 10 + 5 >= 75 && b * 10 + 5 <= 165;
    const total = weight.reduce((a, x) => a + x, 0);
    const greens = weight.reduce((a, x, b) => a + (is_green(b) ? x : 0), 0);
    if(total > 0 && greens / total >= GREEN_SHARE){
        let green = -1;
        smooth.forEach((wgt, b) => { if(is_green(b) && (green < 0 || wgt > smooth[green])) green = b; });
        first = green;
    }
    const inks = [ink_at(first)];
    // a second ink: the strongest peak 120–240° away, if it is at least a fifth of the first
    let second = -1;
    smooth.forEach((wgt, b) => {
        if(hue_distance(b * 10, first * 10) >= 120 && wgt >= 0.2 * smooth[first] && (second < 0 || wgt > smooth[second])) second = b;
    });
    if(second >= 0) inks.push(ink_at(second));
    return inks;
}

/** three passes of a box blur ≈ a gaussian; turns scattered pixels into large, simple shapes */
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
    const inks = palette(data, n);
    const ink_lum = inks.map(({ color }) => luminance(color));

    // how well each pixel suits each ink: its saturation times how close its hue is, plus a
    // little of its brightness for the lighter ink (darkness for the darker), so grey areas
    // are assigned too; blurred into large simple shapes
    const lighter = ink_lum.indexOf(Math.max(...ink_lum));
    const affinity = inks.map(({ hue }, j) => {
        const m = new Float32Array(n);
        for(let i = 0; i < n; i++){
            const [hh, s, v] = hsv(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);
            m[i] = s * Math.max(0, Math.cos(hue_distance(hh, hue) * Math.PI / 180)) + 0.25 * (j == lighter ? v : 1 - v);
        }
        return blur(m, w, h, Math.max(3, Math.round(w / 90)));
    });
    // each pixel to its best ink; then cut so exactly COVERAGE of the image is coloured
    const best = new Int8Array(n), score = new Float32Array(n);
    for(let i = 0; i < n; i++){
        let k = 0;
        for(let j = 1; j < inks.length; j++) if(affinity[j][i] > affinity[k][i]) k = j;
        best[i] = k; score[i] = affinity[k][i];
    }
    const threshold = Float32Array.from(score).sort()[Math.floor(n * (1 - COVERAGE))];

    const shift = Math.max(1, Math.round(w / 640));
    const period = w / DOTS_PER_WIDTH;
    const cos = Math.cos(ANGLE) / period, sin = Math.sin(ANGLE) / period;
    const edge = 2.2 / period;
    const TAU = 2 * Math.PI;

    for(const [theme, { paper, ink }] of Object.entries(THEMES)){
        const out = Buffer.alloc(n * 3);
        for(let y = 0; y < h; y++){
            for(let x = 0; x < w; x++){
                const i = y * w + x;
                let v = (0.2126 * data[i * 3] + 0.7152 * data[i * 3 + 1] + 0.0722 * data[i * 3 + 2]) / 255;
                v = Math.min(1, Math.max(0, (v - 0.5) * CONTRAST + 0.5));
                const u = x * cos + y * sin, t = -x * sin + y * cos;
                const spot = 0.5 + 0.25 * (Math.cos(TAU * u) + Math.cos(TAU * t));
                // the stencil under this pixel, each ink a little off register
                let base: number[] = paper, base_lum = 1;
                inks.forEach((s, j) => {
                    const sx = Math.min(w - 1, Math.max(0, x - OFFSETS[j][0] * shift));
                    const sy = Math.min(h - 1, Math.max(0, y - OFFSETS[j][1] * shift));
                    const at = sy * w + sx;
                    if(best[at] == j && score[at] >= threshold){ base = s.color; base_lum = ink_lum[j]; }
                });
                // the black only darkens from what is under it: over an ink, the tone is
                // measured against that ink's lightness (shadows lifted), so the colour shows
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
    if(width == WIDTHS.at(-1)) console.log(`${file}: ${inks.map(({ color }) => "#" + color.map(c => c.toString(16).padStart(2, "0")).join("")).join(" + ")}`);
}

mkdirSync(OUT, { recursive: true });
for(const file of readdirSync(SRC).filter(f => /\.(jpe?g|png)$/i.test(f)))
    for(const width of WIDTHS) await print(file, width);
