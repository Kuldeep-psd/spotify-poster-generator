import assert from 'node:assert/strict';
import test from 'node:test';
import { createResonanceScore } from '../src/lib/resonance.js';

const track = {
    track_id: '0VjIjW4GlUZAMYd2vXMi3b',
    track_name: 'Blinding Lights', artists: 'The Weeknd',
    energy: 0.73, danceability: 0.51, acousticness: 0.0014,
    valence: 0.33, loudness: -5.9, tempo: 171,
};

test('a song and edition reproduce the same score without importing browser-only p5', () => {
    assert.deepEqual(createResonanceScore(track, 3), createResonanceScore({ ...track }, 3));
    assert.deepEqual(createResonanceScore(track), createResonanceScore(track, 0));
    const anotherIdentity = createResonanceScore({ ...track, track_id: 'another-song' });
    assert.notEqual(createResonanceScore(track).seed, anotherIdentity.seed);
    assert.notEqual(createResonanceScore(track).phase, anotherIdentity.phase);
});

test('each Spotify feature controls a meaningful visual or motion parameter', () => {
    const mapping = {
        energy: ['filamentCount', 'turbulence'],
        danceability: ['symmetry', 'rhythmicBalance'],
        acousticness: ['organicWarp', 'ribbonWidth'],
        valence: ['paletteWarmth', 'colors'],
        loudness: ['mass', 'contrast'],
        tempo: ['bandFrequency', 'motionRate'],
    };
    for (const [feature, parameters] of Object.entries(mapping)) {
        const low = createResonanceScore({ ...track, [feature]: feature === 'loudness' ? -60 : 0 });
        const high = createResonanceScore({ ...track, [feature]: feature === 'tempo' ? 250 : feature === 'loudness' ? 0 : 1 });
        for (const parameter of parameters) assert.notDeepEqual(low[parameter], high[parameter], `${feature} must alter ${parameter}`);
        assert.equal(low.seed, high.seed, 'features change the score, not the identity seed');
    }
    assert.notDeepEqual(
        createResonanceScore({ ...track, valence: 0.31 }).colors,
        createResonanceScore({ ...track, valence: 0.32 }).colors,
        'nearby valence values should still influence the ink palette',
    );
});

test('new editions vary the composition while retaining all recorded feature mappings', () => {
    const first = createResonanceScore(track, 0);
    const next = createResonanceScore(track, 1);
    assert.notEqual(first.seed, next.seed);
    assert.notEqual(first.rotation, next.rotation);
    assert.notEqual(first.serial, next.serial);
    assert.deepEqual(first.features, next.features);
    for (const key of ['topology', 'filamentCount', 'turbulence', 'symmetry', 'organicWarp', 'ribbonWidth', 'mass', 'contrast', 'bandFrequency', 'motionRate']) {
        assert.equal(first[key], next[key], `${key} must remain driven by the audio score`);
    }
});

test('feature combinations select distinct topology families', () => {
    assert.equal(createResonanceScore({ ...track, acousticness: 0.9 }).topology, 'bloom');
    assert.equal(createResonanceScore({ ...track, danceability: 0.9, acousticness: 0.1 }).topology, 'orbit');
    assert.equal(createResonanceScore({ ...track, danceability: 0.2, acousticness: 0.1 }).topology, 'current');
});

test('malformed and extreme inputs stay finite, bounded, and preserve valid zero features', () => {
    const inputs = [undefined, null, false, {}, {
        energy: -500, danceability: Infinity, acousticness: 'bad', valence: 800,
        loudness: NaN, tempo: 0,
    }, {
        energy: 0, danceability: 0, acousticness: 0, valence: 0, loudness: -60, tempo: 0,
    }, {
        energy: 1, danceability: 1, acousticness: 1, valence: 1, loudness: 0, tempo: 250,
    }];
    for (const input of inputs) {
        for (const variation of [0, -10, NaN, Infinity, 1e100]) {
            const score = createResonanceScore(input, variation);
            for (const value of Object.values(score)) {
                if (typeof value === 'number') assert.ok(Number.isFinite(value));
            }
            assert.ok(score.filamentCount >= 132 && score.filamentCount <= 248);
            assert.ok(score.motionRate > 0 && score.motionRate <= 0.31);
            assert.ok(score.edition >= 0 && score.edition <= 1_000_000);
        }
    }
    assert.equal(createResonanceScore({ tempo: 0 }).features.tempo, 0);
    assert.deepEqual(createResonanceScore({ track_name: '東京 🎵', artists: ['Björk'] }), createResonanceScore({ track_name: '東京 🎵', artists: ['Björk'] }));
});
