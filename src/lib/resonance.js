import { normalizePosterTrack, POSTER_SIZE, wrapPosterText } from './poster.js';
import { createP5Engine } from './p5-engine.js';

const TAU = Math.PI * 2;
const INK = '#101318';
const PAPER = '#eeeae1';
const MONO = '"Courier New", Courier, monospace';
const SANS = 'Arial, Helvetica, sans-serif';

const FEATURE_MAP = Object.freeze({
    energy: 'Filament density and turbulence',
    danceability: 'Repeating lobes and rhythmic symmetry',
    acousticness: 'Organic folds and ribbon width',
    valence: 'Palette warmth and color balance',
    loudness: 'Sculpture scale and filament contrast',
    tempo: 'Fine band frequency and the pace of the motion',
});

function hash(value) {
    let result = 2166136261;
    for (const character of value) {
        result ^= character.codePointAt(0);
        result = Math.imul(result, 16777619);
    }
    return result >>> 0;
}

function seededRandom(seed) {
    return () => {
        seed += 0x6d2b79f5;
        let value = seed;
        value = Math.imul(value ^ value >>> 15, value | 1);
        value ^= value + Math.imul(value ^ value >>> 7, value | 61);
        return ((value ^ value >>> 14) >>> 0) / 4294967296;
    };
}

function mix(a, b, amount) {
    return a + (b - a) * amount;
}

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

// The identity chooses an edition's view and fine detail. Its six audio features
// remain the score: changing the edition never invents different audio values.
export function createResonanceScore(track, variation = 0) {
    const features = normalizePosterTrack(track);
    const identity = typeof track?.track_id === 'string' && track.track_id.trim()
        ? track.track_id.trim() : `${features.track_name}|${features.artists}`;
    const numericVariation = Number(variation);
    const edition = Number.isFinite(numericVariation)
        ? clamp(Math.floor(numericVariation), 0, 1_000_000) : 0;
    const seed = hash(`${identity}|resonance-1|${edition}`);
    const random = seededRandom(seed);
    const loudness = (features.loudness + 60) / 60;
    const topology = features.acousticness >= 0.48
        ? 'bloom' : features.danceability >= 0.56 ? 'orbit' : 'current';
    const palettes = [
        ['#707cf1', '#c2dafa', '#30b9b5', '#d890c6'],
        ['#719bed', '#cfe5d4', '#26bfb0', '#d482e8'],
        ['#f27459', '#f4d2a1', '#4f85de', '#bba0e8'],
        ['#f5a644', '#fae5c8', '#a263d9', '#ef6548'],
    ];
    const palettePosition = features.valence * (palettes.length - 1);
    const paletteIndex = Math.floor(palettePosition);
    const colors = palettes[paletteIndex].map((color, index) => {
        const next = palettes[Math.min(palettes.length - 1, paletteIndex + 1)][index];
        return `#${rgb(color).map((channel, position) => Math.round(mix(
            channel, rgb(next)[position], palettePosition - paletteIndex,
        )).toString(16).padStart(2, '0')).join('')}`;
    });
    // Keep the emotional palette stable while changing which secondary ink leads.
    if (random() > 0.5) [colors[2], colors[3]] = [colors[3], colors[2]];
    return {
        features,
        seed,
        edition,
        serial: `${seed.toString(16).padStart(8, '0').toUpperCase().slice(0, 6)}.${String(edition + 1).padStart(2, '0')}`,
        topology,
        topologyLabel: { bloom: 'Organic bloom', orbit: 'Resonant orbit', current: 'Folded current' }[topology],
        featureMap: { ...FEATURE_MAP },
        colors,
        paletteWarmth: features.valence,
        // Continuous controls stay active even within one topology family.
        filamentCount: Math.round(132 + features.energy * 116),
        turbulence: 0.018 + features.energy * 0.13,
        symmetry: 2 + Math.round(features.danceability * 4),
        rhythmicBalance: features.danceability,
        organicWarp: 0.015 + features.acousticness * 0.2,
        ribbonWidth: 0.23 + features.acousticness * 0.19,
        mass: 0.82 + loudness * 0.18,
        contrast: 0.5 + loudness * 0.46,
        bandFrequency: 2 + features.tempo / 250 * 10,
        // Deliberately slow visual motion; this is not audio playback or beat sync.
        motionRate: 0.1 + features.tempo / 250 * 0.2,
        phase: random() * TAU,
        rotation: (random() - 0.5) * 1.45,
        tilt: -0.64 + random() * 0.9,
        yaw: -0.55 + random() * 1.1,
        twist: 1 + Math.floor(random() * 3),
        aspect: 0.84 + random() * 0.26,
        noiseOffset: random() * 1000,
    };
}

function rgb(hex) {
    return [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
}

function colorMix(first, second, amount, alpha = 1) {
    const a = rgb(first);
    const b = rgb(second);
    return `rgba(${a.map((value, index) => Math.round(mix(value, b[index], amount))).join(',')},${alpha})`;
}

function project(x, y, z, score) {
    const cx = Math.cos(score.tilt);
    const sx = Math.sin(score.tilt);
    const cy = Math.cos(score.yaw);
    const sy = Math.sin(score.yaw);
    const cz = Math.cos(score.rotation);
    const sz = Math.sin(score.rotation);
    const ty = y * cx - z * sx;
    const tz = y * sx + z * cx;
    const tx = x * cy + tz * sy;
    const depth = -x * sy + tz * cy;
    const perspective = 1 / (1.8 - depth * 0.22);
    return {
        x: (tx * cz - ty * sz) * perspective,
        y: (tx * sz + ty * cz) * perspective * score.aspect,
        z: depth,
    };
}

function pointOnSculpture(p, score, t, strand) {
    const s = strand * 2 - 1;
    const a = t * TAU;
    const rhythmic = Math.sin(a * score.symmetry + score.phase);
    const organic = (p.noise(
        Math.cos(a) * 1.1 + score.noiseOffset,
        Math.sin(a) * 1.1 + score.noiseOffset,
        strand * 2.1,
    ) - 0.5) * 2;
    // Blend neighbouring whole harmonics so every closed contour meets itself,
    // including when the recorded tempo produces a fractional frequency.
    const harmonic = Math.floor(score.bandFrequency);
    const ripple = mix(
        Math.sin(a * harmonic + strand * 9 + score.phase),
        Math.sin(a * (harmonic + 1) + strand * 9 + score.phase),
        score.bandFrequency - harmonic,
    ) * score.turbulence * 0.22;
    const warp = organic * (score.organicWarp + score.turbulence * 0.55);
    let x;
    let y;
    let z;
    if (score.topology === 'orbit') {
        const bend = a * score.twist + score.phase + warp * 3;
        const radius = 0.72 + rhythmic * 0.075 * score.rhythmicBalance;
        const band = s * score.ribbonWidth;
        const ring = radius + band * Math.cos(bend) + warp + ripple;
        x = ring * Math.cos(a);
        y = ring * Math.sin(a);
        z = band * Math.sin(bend) + Math.sin(a * 2 + score.phase) * 0.23;
    } else if (score.topology === 'bloom') {
        const petals = score.symmetry;
        const radius = 0.27 + strand * 0.66;
        const edge = (0.085 + 0.13 * strand) * Math.sin(a * petals + score.phase);
        const ring = radius + edge + warp + ripple;
        x = ring * Math.cos(a);
        y = ring * Math.sin(a);
        z = Math.cos(a * petals + score.phase) * (0.24 + score.organicWarp)
            * (0.35 + strand * 0.65) + Math.sin(strand * Math.PI) * 0.23;
    } else {
        const taper = 0.12 + Math.pow(Math.sin(t * Math.PI), 0.65) * 0.88;
        const bend = t * Math.PI * (1.45 + score.rhythmicBalance) + score.phase;
        const band = s * (score.ribbonWidth + 0.3) * (1 + score.features.energy * 0.18) * taper;
        x = Math.sin(t * Math.PI * 1.6 + score.phase * 0.12) * (0.82 + score.features.energy * 0.2)
            + band * Math.cos(bend) + warp * taper;
        y = (t - 0.5) * 1.54 + band * Math.sin(bend) * 0.36 + ripple * taper;
        z = Math.cos(t * Math.PI * 2 + score.phase) * 0.36 + band * Math.sin(bend);
    }
    return project(x, y, z, score);
}

function createGeometry(p, score) {
    const sampleCount = score.topology === 'current' ? 220 : 256;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    const strands = Array.from({ length: score.filamentCount }, (_, index) => {
        const amount = index / (score.filamentCount - 1);
        const points = Array.from({ length: sampleCount + 1 }, (_, sample) => {
            const point = pointOnSculpture(p, score, sample / sampleCount, amount);
            minX = Math.min(minX, point.x);
            maxX = Math.max(maxX, point.x);
            minY = Math.min(minY, point.y);
            maxY = Math.max(maxY, point.y);
            return point;
        });
        return { amount, points };
    });
    const scale = Math.min(1130 / (maxX - minX), 900 / (maxY - minY)) * score.mass;
    const centerX = (maxX + minX) / 2;
    const centerY = (maxY + minY) / 2;
    for (const strand of strands) {
        for (const point of strand.points) {
            point.x = 750 + (point.x - centerX) * scale;
            point.y = 669 + (point.y - centerY) * scale;
        }
    }
    return strands;
}

function makeGraphics(p, allGraphics) {
    // These layers use only Canvas2D drawing. Native detached canvases avoid
    // p5.Graphics' renderer disposal bug in p5 1.11.13 and keep ownership clear.
    const canvas = p.canvas.ownerDocument.createElement('canvas');
    canvas.width = POSTER_SIZE;
    canvas.height = POSTER_SIZE;
    const drawingContext = canvas.getContext('2d');
    if (!drawingContext) throw new Error('Your browser could not create the artwork layers.');
    const graphics = { canvas, drawingContext };
    allGraphics.push(graphics);
    return graphics;
}

function drawBackdrop(context, score) {
    context.fillStyle = INK;
    context.fillRect(0, 0, POSTER_SIZE, POSTER_SIZE);
    const random = seededRandom(score.seed ^ 0x3f8719);
    // Static paper grain is cached, never re-randomized by animation frames.
    for (let index = 0; index < 26000; index += 1) {
        const light = random() > 0.45;
        context.fillStyle = light ? 'rgba(237,229,211,0.038)' : 'rgba(0,0,0,0.085)';
        const size = 0.45 + random() * 1.2;
        context.fillRect(random() * POSTER_SIZE, random() * POSTER_SIZE, size, size);
    }
    context.strokeStyle = 'rgba(238,234,225,0.16)';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(84, 137);
    context.lineTo(1416, 137);
    context.stroke();
    // Fine registration marks give the open art field a quiet print structure.
    for (const x of [84, 1416]) {
        context.beginPath();
        context.moveTo(x - 6, 669);
        context.lineTo(x + 6, 669);
        context.moveTo(x, 663);
        context.lineTo(x, 675);
        context.stroke();
    }
}

function drawStrata(contexts, strands, score) {
    const sections = [];
    const segmentCount = 12;
    for (const strand of strands) {
        for (let segment = 0; segment < segmentCount; segment += 1) {
            const start = Math.floor(segment / segmentCount * (strand.points.length - 1));
            const end = Math.floor((segment + 1) / segmentCount * (strand.points.length - 1));
            const points = strand.points.slice(start, end + 1);
            const depth = points.reduce((sum, point) => sum + point.z, 0) / points.length;
            sections.push({ points, depth, strand: strand.amount, segment });
        }
    }
    // Depth sorting keeps crossing ribbons legible. A restrained ink under-stroke
    // gives nearby filaments a tangible edge instead of a luminous blur.
    sections.sort((a, b) => a.depth - b.depth);
    for (const section of sections) {
        const layer = clamp(Math.floor((section.depth + 1.2) / 2.4 * 3), 0, 2);
        const context = contexts[layer];
        const band = (Math.sin(section.strand * score.bandFrequency * Math.PI * 2) + 1) / 2;
        const colorIndex = Math.min(2, Math.floor(section.strand * 3));
        const brightness = clamp((section.depth + 1) / 2, 0, 1);
        const contour = Math.round(section.strand * (score.filamentCount - 1)) % 8 === 0;
        const alpha = (0.62 + brightness * 0.35) * score.contrast;
        const colored = colorMix(score.colors[colorIndex], score.colors[colorIndex + 1], band * 0.72, alpha);
        context.beginPath();
        context.moveTo(section.points[0].x, section.points[0].y);
        for (let index = 1; index < section.points.length; index += 1) {
            context.lineTo(section.points[index].x, section.points[index].y);
        }
        if (contour) {
            context.strokeStyle = 'rgba(16,19,24,0.32)';
            context.lineWidth = 5.4;
            context.stroke();
        }
        context.strokeStyle = colored;
        context.lineWidth = contour ? 2.7 + brightness * 0.7 : 1.05 + band * 0.5 + brightness * 0.35;
        context.stroke();
    }
}

function trackedText(context, text, x, y, spacing) {
    for (const character of text) {
        context.fillText(character, x, y);
        x += context.measureText(character).width + spacing;
    }
}

function drawTypography(context, score) {
    context.textBaseline = 'alphabetic';
    context.fillStyle = PAPER;
    context.font = `18px ${MONO}`;
    trackedText(context, 'RESONANCE', 84, 101, 4.8);
    context.fillStyle = '#929798';
    context.font = `16px ${MONO}`;
    const serial = `${score.topology.toUpperCase()} / ${score.serial}`;
    context.fillText(serial, 1416 - context.measureText(serial).width, 101);

    context.fillStyle = PAPER;
    let titleSize = 72;
    context.font = `500 ${titleSize}px ${SANS}`;
    const measure = (text) => context.measureText(text).width;
    while (measure(score.features.track_name) > 2400 && titleSize > 49) {
        titleSize -= 2;
        context.font = `500 ${titleSize}px ${SANS}`;
    }
    const title = wrapPosterText(score.features.track_name, measure, 1332, 2);
    const twoLines = title.length > 1;
    const firstBaseline = twoLines ? 1207 : 1243;
    title.forEach((line, index) => context.fillText(line, 84, firstBaseline + index * (titleSize + 8)));
    context.font = `25px ${SANS}`;
    context.fillStyle = '#a5a8a8';
    const artist = wrapPosterText(score.features.artists, (text) => context.measureText(text).width, 1332, 1);
    artist.forEach((line) => context.fillText(line, 86, 1327));

    context.strokeStyle = 'rgba(238,234,225,0.2)';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(84, 1361);
    context.lineTo(1416, 1361);
    context.stroke();
    const features = score.features;
    const values = [
        ['ENERGY', features.energy.toFixed(2), features.energy],
        ['DANCE', features.danceability.toFixed(2), features.danceability],
        ['ACOUSTIC', features.acousticness.toFixed(2), features.acousticness],
        ['VALENCE', features.valence.toFixed(2), features.valence],
        ['LOUDNESS', `${features.loudness.toFixed(1)} dB`, (features.loudness + 60) / 60],
        ['TEMPO', `${Math.round(features.tempo)} BPM`, features.tempo / 250],
    ];
    for (let index = 0; index < values.length; index += 1) {
        const [label, value, amount] = values[index];
        const x = 84 + index * 227;
        context.fillStyle = '#808687';
        context.font = `13px ${MONO}`;
        trackedText(context, label, x, 1395, 1.1);
        context.fillStyle = PAPER;
        context.font = `20px ${MONO}`;
        context.fillText(value, x, 1426);
        context.fillStyle = '#33393c';
        context.fillRect(x, 1448, 174, 2);
        context.fillStyle = score.colors[index % score.colors.length];
        context.fillRect(x, 1448, 174 * amount, 2);
    }
}

/**
 * Prepare deterministic p5 noise geometry once, then composite cached strata.
 * Only render() touches the supplied canvas, so a cancelled asynchronous setup
 * cannot overwrite another song or algorithm. The caller owns the frame loop.
 */
export async function createResonanceRenderer(canvas, track, { variation = 0 } = {}) {
    if (!canvas?.ownerDocument) throw new Error('A poster canvas is required.');
    const score = createResonanceScore(track, variation);
    const { p, host } = await createP5Engine(canvas.ownerDocument);
    const graphics = [];
    let disposed = false;
    const dispose = () => {
        if (disposed) return;
        disposed = true;
        for (const graphic of graphics) {
            // Release backing stores immediately, even if a stale renderer is
            // briefly retained by the caller after an asynchronous cancellation.
            graphic.canvas.width = 0;
            graphic.canvas.height = 0;
            graphic.canvas.remove();
        }
        graphics.length = 0;
        p.remove();
        host.remove();
    };
    try {
        p.noiseSeed(score.seed);
        p.noiseDetail(3, 0.46);
        const backdrop = makeGraphics(p, graphics);
        const strata = Array.from({ length: 3 }, () => makeGraphics(p, graphics));
        const typography = makeGraphics(p, graphics);
        drawBackdrop(backdrop.drawingContext, score);
        const strands = createGeometry(p, score);
        drawStrata(strata.map((graphic) => graphic.drawingContext), strands, score);
        drawTypography(typography.drawingContext, score);
        let output;
        let initialized = false;
        return {
            score,
            dispose,
            render(seconds = 0) {
                if (disposed) return;
                if (!initialized) {
                    canvas.width = POSTER_SIZE;
                    canvas.height = POSTER_SIZE;
                    output = canvas.getContext('2d');
                    if (!output) throw new Error('Your browser could not start the poster canvas.');
                    initialized = true;
                }
                const time = Number.isFinite(seconds) ? seconds : 0;
                const phase = time * score.motionRate;
                output.setTransform(1, 0, 0, 1, 0, 0);
                output.globalAlpha = 1;
                output.drawImage(backdrop.canvas, 0, 0);
                // A shared gesture keeps the continuous surfaces joined; the
                // tiny relative drift adds depth without opening visible seams.
                const drift = Math.sin(phase * 0.63) * 0.026;
                const breath = 1 + Math.sin(phase) * (0.012 + score.features.energy * 0.006);
                output.save();
                output.translate(750 + Math.sin(phase * 0.7) * 7, 669 + (Math.cos(phase * 0.6) - 1) * 5);
                output.rotate(drift);
                output.scale(breath, breath);
                output.translate(-750, -669);
                for (let index = 0; index < strata.length; index += 1) {
                    const direction = index - 1;
                    const angle = Math.sin(phase * 0.63 + index * 1.2) * 0.0015 * direction;
                    output.save();
                    output.translate(750 + Math.sin(phase * 0.7 + index) * direction, 669);
                    output.rotate(angle);
                    output.drawImage(strata[index].canvas, -750, -669);
                    output.restore();
                }
                output.restore();
                output.drawImage(typography.canvas, 0, 0);
            },
        };
    } catch (error) {
        dispose();
        throw error;
    }
}
