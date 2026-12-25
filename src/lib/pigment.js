import { normalizePosterTrack, POSTER_SIZE } from './poster.js';
import { createP5Engine } from './p5-engine.js';
import { drawPaintLettering } from './paint-lettering.js';

const SIZE = POSTER_SIZE;
const PAPER = '#f1e7ce';
const TAU = Math.PI * 2;
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const mix = (a, b, t) => a + (b - a) * t;

function hash(text) {
    let value = 2166136261;
    for (const character of text) value = Math.imul(value ^ character.codePointAt(0), 16777619);
    return value >>> 0;
}

function randomFrom(seed) {
    return () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ seed >>> 15, seed | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}

function rgb(hex) { return [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16)); }
function pigmentColor(color, alpha = 1, shift = 0) {
    return `rgba(${rgb(color).map(channel => clamp(Math.round(channel + shift), 0, 255)).join(',')},${alpha})`;
}

export function createPigmentScore(track, variation = 0) {
    const features = normalizePosterTrack(track);
    const identity = typeof track?.track_id === 'string' && track.track_id.trim()
        ? track.track_id : `${features.track_name}|${features.artists}`;
    const edition = Number.isFinite(Number(variation)) ? clamp(Math.floor(Number(variation)), 0, 1_000_000) : 0;
    const seed = hash(`${identity}|pigment-1|${edition}`);
    const random = randomFrom(seed);
    const loudness = (features.loudness + 60) / 60;
    // Always vivid; valence changes the dominant pigments rather than washing
    // out quieter songs. Small temperature shifts stay continuous within a set.
    const palettes = [
        ['#2449c8', '#0b9eae', '#f0b720', '#ef5b43', '#d72b80'],
        ['#5334ba', '#ed357b', '#f3b919', '#149e9c', '#f0653c'],
        ['#f04732', '#f4bb18', '#274acc', '#ef82ad', '#168e87'],
        ['#f48c21', '#ee422e', '#244bc8', '#e94694', '#80a62d']
    ];
    const colors = [...palettes[Math.min(3, Math.floor(features.valence * 4))]];
    if (random() > 0.5) [colors[2], colors[3]] = [colors[3], colors[2]];
    return {
        features, seed, edition, colors,
        paletteWarmth: features.valence,
        pigmentShift: (features.valence % 0.25) * 18,
        broadStrokes: 6 + Math.round(features.energy * 6),
        overpaintStrokes: 13 + Math.round(features.energy * 17),
        agitation: 0.2 + features.energy * 0.75,
        gestureLean: (features.danceability - 0.5) * 1.6,
        gestureReach: 0.6 + features.danceability * 0.4,
        edgeBleed: 0.1 + features.acousticness * 0.8,
        dryTooth: 0.25 + (1 - features.acousticness) * 0.55,
        coverage: 0.58 + loudness * 0.4,
        opacity: 0.68 + loudness * 0.28,
        smallMarks: 24 + Math.round(features.tempo / 250 * 105),
        markLength: 72 - features.tempo / 250 * 42,
        layoutAngle: (random() - 0.5) * 2.2,
        letteringSeed: hash(`${identity}|lettering|${edition}`)
    };
}

function cubic(start, c1, c2, end, t) {
    const u = 1 - t;
    return {
        x: u ** 3 * start.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t ** 3 * end.x,
        y: u ** 3 * start.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t ** 3 * end.y
    };
}

function brushPath(p, random, start, end, width, agitation) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const bend = (random() - 0.5) * 0.95 * agitation;
    const c1 = { x: start.x + dx * 0.28 - dy * bend, y: start.y + dy * 0.28 + dx * bend };
    const c2 = { x: start.x + dx * 0.76 + dy * bend, y: start.y + dy * 0.76 - dx * bend };
    const offset = random() * 900;
    const startPressure = 0.35 + random() * 0.8;
    const endPressure = 0.16 + random() * 0.85;
    const swell = 0.18 + random() * 0.38;
    const points = Array.from({ length: 65 }, (_, i) => {
        const t = i / 64;
        const point = cubic(start, c1, c2, end, t);
        const before = cubic(start, c1, c2, end, Math.max(0, t - 0.01));
        const after = cubic(start, c1, c2, end, Math.min(1, t + 0.01));
        const angle = Math.atan2(after.y - before.y, after.x - before.x);
        // Pressure variation and uneven shoulders, without a repeated wave.
        const pressure = (0.42 + p.noise(offset + t * 3.7, 18.2) * 0.8)
            * (mix(startPressure, endPressure, t) + 4 * t * (1 - t) * swell);
        return { ...point, nx: -Math.sin(angle), ny: Math.cos(angle), width: width * pressure };
    });
    return points;
}

function silhouette(context, points, scale, random) {
    context.beginPath();
    for (let side = 0; side < 2; side += 1) {
        const list = side === 0 ? points : [...points].reverse();
        const sign = side === 0 ? -0.5 : 0.5;
        for (let i = 0; i < list.length; i += 1) {
            const pt = list[i];
            const rag = (random() - 0.5) * 9;
            const x = pt.x + pt.nx * (pt.width * sign * scale + rag);
            const y = pt.y + pt.ny * (pt.width * sign * scale + rag);
            if (side === 0 && i === 0) context.moveTo(x, y);
            else context.lineTo(x, y);
        }
        // Individual bristles stop at different lengths instead of leaving a
        // perfectly straight, cut-paper edge across either end of the brush.
        const tip = list[list.length - 1];
        const direction = side === 0 ? 1 : -1;
        const teeth = Math.max(8, Math.round(tip.width / 5));
        for (let tooth = 1; tooth < teeth; tooth += 1) {
            const across = (side === 0 ? -0.5 + tooth / teeth : 0.5 - tooth / teeth) * tip.width * scale;
            const length = (random() - 0.34) * Math.min(38, tip.width * 0.16);
            context.lineTo(tip.x + tip.nx * across + tip.ny * length * direction,
                tip.y + tip.ny * across - tip.nx * length * direction);
        }
    }
    context.closePath();
}

function paintStroke(context, p, random, start, end, width, color, score, wash = false) {
    const points = brushPath(p, random, start, end, width, score.agitation);
    context.lineCap = 'butt';
    context.lineJoin = 'round';
    // A translucent, irregular edge around the denser middle resembles pigment
    // soaking into paper, without blur filters or a smooth vector outline.
    for (let bleed = 2; bleed > 0; bleed -= 1) {
        silhouette(context, points, 1 + bleed * 0.016 * score.edgeBleed, random);
        context.fillStyle = pigmentColor(color, 0.065 * score.edgeBleed);
        context.fill();
    }
    silhouette(context, points, 1, random);
    context.fillStyle = pigmentColor(color, (wash ? 0.30 : 0.81) * score.opacity, score.pigmentShift);
    context.fill();

    const bristles = Math.round(width * (wash ? 0.48 : 0.8));
    for (let i = 0; i < bristles; i += 1) {
        const cross = random() - 0.5;
        const startIndex = Math.floor(random() * 8);
        const endIndex = points.length - Math.floor(random() * 11);
        const chalk = random() < score.dryTooth * 0.12;
        context.strokeStyle = chalk
            ? pigmentColor(PAPER, 0.14 + random() * 0.34)
            : pigmentColor(color, 0.13 + random() * 0.44, (random() - 0.5) * 68);
        context.lineWidth = 0.6 + random() * (chalk ? 2.2 : 2.9);
        context.beginPath();
        let drawing = false;
        const drift = (random() - 0.5) * 3;
        for (let j = startIndex; j < endIndex; j += 1) {
            const pt = points[j];
            const tooth = (random() - 0.5) * 2.4;
            const x = pt.x + pt.nx * (pt.width * cross + tooth) + drift;
            const y = pt.y + pt.ny * (pt.width * cross + tooth) + drift;
            if (!drawing || random() < score.dryTooth * 0.045) context.moveTo(x, y);
            else context.lineTo(x, y);
            drawing = true;
        }
        context.stroke();
    }
    // Scattered deposits travel with the brush, not across an imposed grid.
    for (let i = 0; i < width * 2; i += 1) {
        const pt = points[Math.floor(random() * points.length)];
        const across = (random() - 0.5) * pt.width;
        context.fillStyle = pigmentColor(random() > 0.72 ? PAPER : color, 0.15 + random() * 0.35, -20);
        const size = 0.7 + random() * 3;
        context.fillRect(pt.x + pt.nx * across, pt.y + pt.ny * across, size, size * (0.4 + random()));
    }
}

function crayonGesture(context, random, x, y, scale, color, agitation) {
    const points = [{ x, y }];
    const count = 5 + Math.floor(random() * 6);
    for (let i = 0; i < count; i += 1) {
        const previous = points[points.length - 1];
        points.push({
            x: clamp(previous.x + (random() - 0.45) * scale, 40, 1460),
            y: clamp(previous.y + (random() - 0.5) * scale * 0.75, 55, 1140)
        });
    }
    context.lineCap = 'round';
    for (let pass = 0; pass < 7; pass += 1) {
        context.beginPath();
        for (let i = 0; i < points.length; i += 1) {
            const px = points[i].x + (random() - 0.5) * 7;
            const py = points[i].y + (random() - 0.5) * 7;
            if (i === 0) context.moveTo(px, py);
            else context.lineTo(px, py);
        }
        context.strokeStyle = pigmentColor(color, 0.2 + random() * 0.24);
        context.lineWidth = 0.9 + random() * (1.6 + agitation * 2.3);
        context.stroke();
    }
}

function paperTooth(context, random, strength) {
    // One static full-resolution grain pass. No tiled paper, repeated motifs,
    // per-frame work, or downloaded texture is involved.
    const image = context.getImageData(0, 0, SIZE, SIZE);
    const pixels = image.data;
    for (let i = 0; i < pixels.length; i += 4) {
        const grain = (random() - 0.5) * strength;
        const fleck = random() > 0.996 ? 22 : 0;
        pixels[i] += grain + fleck;
        pixels[i + 1] += grain + fleck;
        pixels[i + 2] += grain + fleck;
    }
    context.putImageData(image, 0, 0);
}

function composePainting(context, p, score) {
    const random = randomFrom(score.seed);
    context.fillStyle = PAPER;
    context.fillRect(0, 0, SIZE, SIZE);
    p.noiseSeed(score.seed);
    p.noiseDetail(3, 0.53);

    const anchors = Array.from({ length: 5 }, () => ({
        x: 170 + random() * 1130,
        y: 160 + random() * 760
    }));
    // Three loose fields of underpainting give the subsequent gestures a ground.
    for (let i = 0; i < 3; i += 1) {
        const a = anchors[i];
        const angle = score.layoutAngle + (random() - 0.5) * 2.8;
        const reach = 450 + random() * 520;
        const end = { x: clamp(a.x + Math.cos(angle) * reach, 30, 1470), y: clamp(a.y + Math.sin(angle) * reach, 80, 1040) };
        paintStroke(context, p, random, a, end, (240 + random() * 360) * score.coverage, score.colors[i], score, true);
    }
    for (let i = 0; i < score.broadStrokes; i += 1) {
        const anchor = anchors[Math.floor(random() * anchors.length)];
        const start = { x: clamp(anchor.x + (random() - 0.5) * 360, 30, 1470), y: clamp(anchor.y + (random() - 0.5) * 250, 80, 1050) };
        const angle = score.layoutAngle + score.gestureLean + (random() - 0.5) * (TAU * 0.83);
        const reach = (280 + random() * 690) * score.gestureReach;
        const end = { x: clamp(start.x + Math.cos(angle) * reach, 30, 1470), y: clamp(start.y + Math.sin(angle) * reach, 100, 1070) };
        const color = score.colors[i < 3 ? 0 : Math.floor(random() * score.colors.length)];
        paintStroke(context, p, random, start, end, (135 + random() * 265) * score.coverage, color, score);
    }
    // Scraped paint, awkward little corrections, and contrasting short swipes.
    for (let i = 0; i < score.overpaintStrokes; i += 1) {
        const start = { x: 80 + random() * 1320, y: 95 + random() * 965 };
        const angle = random() * TAU;
        const end = { x: clamp(start.x + Math.cos(angle) * (75 + random() * 250), 35, 1465), y: clamp(start.y + Math.sin(angle) * (70 + random() * 160), 70, 1130) };
        const color = i % 7 === 0 ? PAPER : score.colors[Math.floor(random() * score.colors.length)];
        paintStroke(context, p, random, start, end, 22 + random() * 86, color, score, random() < 0.2);
    }
    for (let i = 0; i < 4 + Math.round(score.features.energy * 5); i += 1) {
        crayonGesture(context, random, 100 + random() * 1200, 150 + random() * 870,
            90 + random() * 145, i % 3 === 0 ? '#272231' : score.colors[i % score.colors.length], score.agitation);
    }
    for (let i = 0; i < score.smallMarks; i += 1) {
        const anchor = anchors[i % anchors.length];
        const x = clamp(anchor.x + (random() - 0.5) * 510, 40, 1460);
        const y = clamp(anchor.y + (random() - 0.5) * 420, 70, 1140);
        const angle = random() * TAU;
        context.strokeStyle = pigmentColor(score.colors[Math.floor(random() * score.colors.length)], 0.6 + random() * 0.4);
        context.lineWidth = 1 + random() * 4;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x + Math.cos(angle) * score.markLength * random(), y + Math.sin(angle) * score.markLength * random());
        context.stroke();
    }
    paperTooth(context, random, 19 + score.dryTooth * 13);
    drawPaintLettering(context, score.features.track_name, score.features.artists, {
        seed: score.letteringSeed, x: 90, y: 1190, width: 1320, height: 235, color: '#25212b'
    });
}

export async function createPigmentRenderer(canvas, track, { variation = 0 } = {}) {
    if (!canvas?.ownerDocument) throw new Error('A poster canvas is required.');
    const score = createPigmentScore(track, variation);
    const { p, host } = await createP5Engine(canvas.ownerDocument);
    const painting = canvas.ownerDocument.createElement('canvas');
    painting.width = SIZE;
    painting.height = SIZE;
    try {
        const context = painting.getContext('2d');
        if (!context) throw new Error('Your browser could not create the painting.');
        composePainting(context, p, score);
    } catch (error) {
        painting.width = painting.height = 0;
        throw error;
    } finally {
        p.remove();
        host.remove();
    }
    let disposed = false;
    return {
        score,
        animated: false,
        render() {
            if (disposed) return;
            canvas.width = SIZE;
            canvas.height = SIZE;
            const context = canvas.getContext('2d');
            if (!context) throw new Error('Your browser could not display the painting.');
            context.drawImage(painting, 0, 0);
        },
        dispose() {
            if (disposed) return;
            disposed = true;
            painting.width = painting.height = 0;
            painting.remove();
        }
    };
}
