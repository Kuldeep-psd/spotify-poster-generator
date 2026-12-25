// A deliberately uneven, single-stroke alphabet: these are drawn marks, not
// outlines of a typeset font. Coordinates are in a small 6 × 9 sketchbook grid.
const LETTERS = {
    A: ['0,9 2.7,0 5.8,9', '1,5.9 4.7,5.7'],
    B: ['0.5,9 0.2,0 3,0 5,1 5.2,2.8 3.5,4.3 0.5,4.4', '2.5,4.3 5.3,5.2 5.6,7.4 3.6,9 0.5,9'],
    C: ['5.5,0.8 3.7,0 1.4,1 0.3,3.6 0.5,6.8 2.3,8.9 4.9,8.5 5.6,7.8'],
    D: ['0.5,9 0.3,0 2.4,0 4.6,1.5 5.7,4.1 5.2,7 3.3,8.7 0.5,9'],
    E: ['5.4,0.2 0.4,0 0.6,9 5.8,8.7', '0.6,4.4 4.5,4.1'],
    F: ['0.6,9 0.3,0.3 5.7,0', '0.5,4.4 4.5,4.2'],
    G: ['5.4,1.1 3.5,0 1.2,1.5 0.2,4.6 1,7.5 3.1,9 5.6,7.8 5.5,5 3.4,5.1'],
    H: ['0.5,0 0.4,9', '5.3,0.1 5.6,9', '0.4,4.9 5.4,4.5'],
    I: ['0.4,0.2 4.8,0', '2.8,0.1 2.4,8.8', '0,9 5,8.7'],
    J: ['1.2,0.2 5.7,0', '4.8,0.1 4.9,6.7 3.5,8.9 1.3,8.5 0.1,6.6'],
    K: ['0.4,0 0.6,9', '5.4,0 0.5,4.7 5.8,9'],
    L: ['0.3,0 0.6,8.8 5.7,9'],
    M: ['0.3,9 0.4,0 3.2,5.8 5.9,0.2 6.1,9'],
    N: ['0.4,9 0.3,0 5.4,9 5.6,0.2'],
    O: ['3.1,0 1,0.9 0.3,3.6 0.7,7 2.5,9 4.7,8.1 5.7,5.5 5.3,2.1 3.1,0'],
    P: ['0.5,9 0.3,0 3.2,0.1 5.3,1.1 5.4,3.3 3.2,4.8 0.4,4.5'],
    Q: ['3,0 1,1 0.3,3.8 0.8,7.2 2.8,9 5,7.7 5.7,4.4 4.9,1.2 3,0', '3.6,6.6 6.1,9.5'],
    R: ['0.4,9 0.4,0 3.3,0.1 5.3,1.3 5.1,3.5 3.1,4.7 0.5,4.4', '2.7,4.6 5.8,9'],
    S: ['5.4,0.9 3.4,0 1.4,0.6 0.4,2.3 1.5,3.9 4.5,5.2 5.5,7 4.2,8.6 1.6,9 0.1,7.9'],
    T: ['0,0.2 6,0', '2.8,0.2 3.1,9'],
    U: ['0.4,0 0.3,6.5 1.5,8.7 3.5,9 5.2,7.5 5.5,0'],
    V: ['0.1,0 2.8,9 5.7,0.2'],
    W: ['0,0.2 1.3,9 3.2,3.8 5.2,9 6.5,0'],
    X: ['0.2,0 5.7,9', '5.6,0.1 0.1,9'],
    Y: ['0,0.1 2.8,4.6 5.8,0', '2.8,4.6 3.1,9'],
    Z: ['0.2,0.2 5.5,0 0.1,9 5.8,8.8'],
    0: ['3,0 1,0.8 0.3,4.8 1.4,8.5 3.7,9 5.5,6.3 5.3,2 3,0'],
    1: ['0.9,2 3,0 3.2,9', '0.8,9 5.3,8.8'],
    2: ['0.2,1.8 1.9,0 4.3,0.3 5.5,2.1 4.5,4.4 0.2,8.8 5.7,9'],
    3: ['0.3,0.5 3.9,0 5.3,1.8 4.2,3.6 2.3,4.2 4.7,5 5.5,7.1 3.6,9 0.1,8.3'],
    4: ['4.3,9 4.4,0 0.1,6 5.9,5.8'],
    5: ['5.3,0 0.8,0.2 0.4,4.5 3.4,4.1 5.4,5.9 5,8 2.9,9 0.1,8.1'],
    6: ['5,0.3 3.2,0 1.1,2 0.4,5.7 1.2,8.1 3.4,9 5.3,7.4 5.1,5.1 3,4.1 0.5,5.3'],
    7: ['0,0.2 5.6,0 2.1,9', '1.3,4.5 5,4.3'],
    8: ['3,0 0.8,0.8 0.6,2.8 4.9,6 5.3,7.5 3.4,9 1.1,8.6 0.2,6.8 1.2,5 4.8,2.8 4.9,1 3,0'],
    9: ['5.1,4 2.9,5.3 0.6,3.8 0.3,1.7 2.2,0 4.6,0.8 5.4,3.8 4.5,7 2.4,9'],
    '&': ['5.6,8.9 1,3.8 0.7,1.5 2.2,0 3.8,0.9 3.7,2.7 0.5,5.9 0.4,7.8 2.2,9 4.3,7.9 5.6,5.2'],
    '-': ['0.5,4.8 4.6,4.5'],
    '—': ['0,4.8 6.5,4.5'],
    '.': ['1.2,8.7 1.3,8.9'],
    ',': ['1.6,8.2 1,10'],
    "'": ['1.3,0 1,2.1'],
    '’': ['1.3,0 1,2.1'],
    '"': ['0.6,0 0.4,2', '2.7,0.1 2.4,2.2'],
    '!': ['1.3,0 1,6.2', '1,8.6 1,8.8'],
    '?': ['0.1,1.5 1.8,0 4.1,0.6 4.8,2.4 2.4,4.5 2.4,6.3', '2.4,8.6 2.4,8.8'],
    ':': ['1,2.6 1.1,2.8', '1.1,7.8 1.2,8'],
    ';': ['1.3,2.6 1.4,2.8', '1.6,7.8 1,9.7'],
    '(': ['3.5,0 1.8,2 1,4.8 1.7,7.5 3.2,9'],
    ')': ['0.7,0 2.3,2.1 3,4.5 2.5,7.3 0.8,9'],
    '/': ['0.3,9 4.8,0'],
    '+': ['0.2,4.6 5.3,4.5', '2.7,1.5 2.6,7.8'],
};

const PATHS = Object.fromEntries(Object.entries(LETTERS).map(([letter, strokes]) => [
    letter, strokes.map((stroke) => stroke.split(' ').map((point) => point.split(',').map(Number))),
]));
const HAND_FONT = '"Chalkboard SE", "Comic Sans MS", "Bradley Hand", "Segoe Print", sans-serif';
const graphemeSegmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
const graphemes = (text) => graphemeSegmenter
    ? Array.from(graphemeSegmenter.segment(text), ({ segment }) => segment)
    : Array.from(text);
const tidy = (text, fallback) => (typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '') || fallback;
const isVector = (text) => graphemes(text).every((letter) => letter === ' ' || PATHS[letter]);

function advance(letter) {
    if (letter === ' ') return 0.36;
    if ('. , : ; ! \' ’ "'.split(' ').includes(letter)) return 0.34;
    if (letter === 'W' || letter === 'M') return 0.86;
    return 0.75;
}

function measureLine(text, size, measureFallback) {
    if (!isVector(text)) return measureFallback(text, size);
    return graphemes(text).reduce((width, letter) => width + advance(letter) * size, 0);
}

function wrapAll(text, size, width, measureFallback) {
    const characters = graphemes(text);
    const lines = [];
    let start = 0;
    while (start < characters.length) {
        let end = start;
        let lastSpace = -1;
        while (end < characters.length && measureLine(characters.slice(start, end + 1).join(''), size, measureFallback) <= width) {
            if (characters[end] === ' ') lastSpace = end;
            end += 1;
        }
        if (end === start) end += 1;
        if (end < characters.length && lastSpace > start) end = lastSpace;
        lines.push(characters.slice(start, end).join('').trim());
        start = end;
        while (characters[start] === ' ') start += 1;
    }
    return lines;
}

/** Fit complete title and artist text without dropping words or Unicode marks. */
export function layoutPaintLettering(title, artist, {
    width = 1320,
    height = 250,
    measureFallback = (text, size) => graphemes(text).length * size * 0.72,
} = {}) {
    const availableWidth = Math.max(1, width);
    const availableHeight = Math.max(1, height);
    const inset = Math.min(14, availableWidth * 0.035, availableHeight * 0.06);
    const innerWidth = Math.max(0.1, availableWidth - inset * 2);
    const titleText = tidy(title, 'Untitled track').toUpperCase();
    const artistText = tidy(artist, 'Unknown artist').toUpperCase();
    let size = Math.min(108, availableHeight * 0.45);
    let titleLines = wrapAll(titleText, size, innerWidth, measureFallback);
    // Reduce continuously for exceptionally long titles rather than truncating.
    for (let iteration = 0; titleLines.length > 2 && iteration < 250; iteration += 1) {
        size *= 0.92;
        titleLines = wrapAll(titleText, size, innerWidth, measureFallback);
    }
    let artistSize = Math.min(38, size * 0.47, availableHeight * 0.18);
    const artistWidth = measureLine(artistText, artistSize, measureFallback);
    if (artistWidth > innerWidth) artistSize *= innerWidth / artistWidth;
    let gap = Math.min(19, size * 0.2);
    const contentHeight = titleLines.length * size * 1.16 + artistSize * 1.18 + gap;
    const fitScale = Math.min(1, (availableHeight - inset * 2) / contentHeight);
    size *= fitScale;
    artistSize *= fitScale;
    gap *= fitScale;
    let y = inset;
    const lines = titleLines.map((text) => {
        const line = { text, x: inset, y, size, width: measureLine(text, size, measureFallback), role: 'title', vector: isVector(text) };
        y += size * 1.16;
        return line;
    });
    lines.push({ text: artistText, x: inset, y: y + gap, size: artistSize, width: measureLine(artistText, artistSize, measureFallback), role: 'artist', vector: isVector(artistText) });
    return { width: availableWidth, height: availableHeight, lines };
}

function randomFromSeed(seed) {
    let state = 2166136261;
    for (const character of String(seed)) state = Math.imul(state ^ character.codePointAt(0), 16777619);
    return () => {
        state += 0x6D2B79F5;
        let value = Math.imul(state ^ state >>> 15, 1 | state);
        value ^= value + Math.imul(value ^ value >>> 7, 61 | value);
        return ((value ^ value >>> 14) >>> 0) / 4294967296;
    };
}

function roughStroke(context, path, size, random) {
    const points = [];
    for (let segment = 0; segment < path.length - 1; segment += 1) {
        const [ax, ay] = path[segment];
        const [bx, by] = path[segment + 1];
        const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 1.8));
        for (let step = 0; step < steps; step += 1) {
            const t = step / steps;
            points.push([(ax + (bx - ax) * t) / 9 * size, (ay + (by - ay) * t) / 9 * size]);
        }
    }
    const final = path[path.length - 1];
    points.push([final[0] / 9 * size, final[1] / 9 * size]);
    const baseAlpha = context.globalAlpha;
    for (let pass = 0; pass < 5; pass += 1) {
        const offsetX = (random() - 0.5) * size * 0.035;
        const offsetY = (random() - 0.5) * size * 0.025;
        context.globalAlpha = baseAlpha * (pass === 0 ? 0.67 : 0.25 + random() * 0.17);
        context.lineWidth = size * (pass === 0 ? 0.064 : 0.011 + random() * 0.016);
        context.beginPath();
        points.forEach(([x, y], index) => {
            const px = x + offsetX + (random() - 0.5) * size * 0.017;
            const py = y + offsetY + (random() - 0.5) * size * 0.017;
            if (index === 0) context.moveTo(px, py);
            else context.lineTo(px, py);
        });
        context.stroke();
    }
    context.globalAlpha = baseAlpha;
}

/** Draw only the title and artist, using a private deterministic random stream. */
export function drawPaintLettering(context, title, artist, {
    seed = 1, x = 90, y = 1180, width = 1320, height = 250, color = '#202323',
} = {}) {
    const random = randomFromSeed(seed);
    context.save();
    const layout = layoutPaintLettering(title, artist, {
        width, height,
        measureFallback: (text, size) => {
            context.font = `${size}px ${HAND_FONT}`;
            return context.measureText(text).width;
        },
    });
    context.translate(x, y);
    context.beginPath();
    context.rect(0, 0, layout.width, layout.height);
    context.clip();
    context.strokeStyle = color;
    context.fillStyle = color;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    for (const line of layout.lines) {
        if (!line.vector) {
            // Keep each Unicode line together so browser font fallback can shape
            // connected scripts and combining marks correctly.
            context.save();
            context.font = `${line.size}px ${HAND_FONT}`;
            context.textBaseline = 'top';
            context.textAlign = 'left';
            context.globalAlpha *= 0.88;
            context.fillText(line.text, line.x, line.y, width - line.x * 2);
            context.globalAlpha *= 0.24;
            context.fillText(line.text, line.x + line.size * 0.008, line.y + line.size * 0.012, width - line.x * 2);
            context.restore();
            continue;
        }
        let penX = line.x;
        for (const letter of graphemes(line.text)) {
            if (PATHS[letter]) {
                context.save();
                context.translate(penX + line.size * 0.045, line.y + line.size * (0.035 + random() * 0.024));
                context.rotate((random() - 0.5) * 0.065);
                context.scale(0.96 + random() * 0.055, 0.94 + random() * 0.035);
                for (const path of PATHS[letter]) roughStroke(context, path, line.size, random);
                context.restore();
            }
            penX += advance(letter) * line.size;
        }
    }
    context.restore();
    return layout;
}
