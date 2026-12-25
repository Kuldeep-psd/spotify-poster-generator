import assert from 'node:assert/strict';
import test from 'node:test';
import { createPigmentScore } from '../src/lib/pigment.js';

const track = { track_id: '0VjIjW4GlUZAMYd2vXMi3b', track_name: 'Blinding Lights', artists: 'The Weeknd', energy: .73, danceability: .51, acousticness: .0014, valence: .33, loudness: -5.9, tempo: 171 };

test('Pigment reproduces a song and edition without requiring a browser', () => {
    assert.deepEqual(createPigmentScore(track, 2), createPigmentScore({...track}, 2));
    assert.notEqual(createPigmentScore(track).seed, createPigmentScore({...track,track_id:'another-song'}).seed);
});

test('each audio feature controls a material or gestural property', () => {
    const mappings = { energy:['broadStrokes','overpaintStrokes','agitation'], danceability:['gestureLean','gestureReach'], acousticness:['edgeBleed','dryTooth'], valence:['colors','paletteWarmth'], loudness:['coverage','opacity'], tempo:['smallMarks','markLength'] };
    for (const [feature, parameters] of Object.entries(mappings)) {
        const low=createPigmentScore({...track,[feature]:feature==='loudness'?-60:0});
        const high=createPigmentScore({...track,[feature]:feature==='tempo'?250:feature==='loudness'?0:1});
        assert.equal(low.seed,high.seed);
        for (const parameter of parameters) assert.notDeepEqual(low[parameter],high[parameter],`${feature} changes ${parameter}`);
    }
    assert.notEqual(createPigmentScore({...track,valence:.31}).pigmentShift,createPigmentScore({...track,valence:.32}).pigmentShift);
});

test('new variations change placement while keeping the audio profile intact', () => {
    const one=createPigmentScore(track,0), two=createPigmentScore(track,1);
    assert.notEqual(one.layoutAngle,two.layoutAngle);
    assert.notEqual(one.letteringSeed,two.letteringSeed);
    assert.deepEqual(one.features,two.features);
    for (const key of ['broadStrokes','overpaintStrokes','agitation','gestureLean','gestureReach','edgeBleed','dryTooth','coverage','opacity','smallMarks','markLength']) assert.equal(one[key],two[key]);
});

test('invalid and extreme values stay bounded and preserve zero tempo', () => {
    for (const track of [null,undefined,{}, {energy:-50,danceability:NaN,acousticness:Infinity,valence:'bad',loudness:-999,tempo:0}, {energy:1,danceability:1,acousticness:1,valence:1,loudness:0,tempo:250}]) {
        for (const edition of [0,-1,NaN,Infinity,1e100]) {
            const score=createPigmentScore(track,edition);
            for (const value of Object.values(score)) if(typeof value==='number') assert.ok(Number.isFinite(value));
            assert.ok(score.broadStrokes>=6 && score.broadStrokes<=12);
            assert.ok(score.smallMarks>=24 && score.smallMarks<=129);
        }
    }
    assert.equal(createPigmentScore({tempo:0}).features.tempo,0);
});
