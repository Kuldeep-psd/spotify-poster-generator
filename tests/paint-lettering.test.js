import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutPaintLettering } from '../src/lib/paint-lettering.js';

test('hand lettering keeps a complete long title within two lines and the artist on one', () => {
    const title = 'A song with a very long title that still deserves every single word on its painted poster';
    const artist = 'First Artist, Second Artist, and the Entire Ensemble';
    const layout = layoutPaintLettering(title, artist);
    const titleLines = layout.lines.filter((line) => line.role === 'title');
    assert.ok(titleLines.length <= 2);
    assert.equal(titleLines.map((line) => line.text).join(' '), title.toUpperCase());
    assert.equal(layout.lines.at(-1).text, artist.toUpperCase());
    for (const line of layout.lines) {
        assert.ok(line.x + line.width <= layout.width);
        assert.ok(line.y + line.size * 1.1 <= layout.height);
    }
});

test('non-Latin text retains its graphemes and uses a measured font fallback', () => {
    const title = '東京の夜 🌙 प्रेम की धुन';
    const artist = 'Björk · محمد';
    let measurements = 0;
    const layout = layoutPaintLettering(title, artist, {
        width: 440,
        height: 180,
        measureFallback: (text, size) => {
            measurements += 1;
            return Array.from(text).length * size * 0.8;
        },
    });
    assert.ok(measurements > 0);
    assert.equal(layout.lines.filter((line) => line.role === 'title').map((line) => line.text).join(' '), title.toUpperCase());
    assert.equal(layout.lines.at(-1).text, artist.toUpperCase());
    assert.ok(layout.lines.every((line) => !line.vector));
    assert.ok(layout.lines.every((line) => line.x + line.width <= layout.width));
});

test('an unbroken title wraps without truncation and empty input gets readable defaults', () => {
    const title = 'SUPERCALIFRAGILISTICEXPIALIDOCIOUS'.repeat(4);
    const layout = layoutPaintLettering(title, 'An artist', { width: 620, height: 200 });
    const titleLines = layout.lines.filter((line) => line.role === 'title');
    assert.equal(titleLines.map((line) => line.text).join(''), title);
    assert.ok(titleLines.length <= 2);
    assert.ok(layout.lines.every((line) => line.x + line.width <= layout.width));
    assert.deepEqual(layoutPaintLettering('', '').lines.map((line) => line.text), ['UNTITLED TRACK', 'UNKNOWN ARTIST']);
});
