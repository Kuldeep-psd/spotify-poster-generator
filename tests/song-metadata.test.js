import assert from 'node:assert/strict';
import test from 'node:test';
import {
    createSongMetadataService,
    isValidTrackId,
    matchSongMetadata,
    MetadataUnavailableError
} from '../src/lib/server/song-metadata.js';

const track = {
    track_id: '0VjIjW4GlUZAMYd2vXMi3b',
    track_name: 'Blinding Lights',
    artists: 'The Weeknd',
    album_name: 'After Hours'
};

function appleSong(overrides = {}) {
    return {
        kind: 'song',
        trackName: 'Blinding Lights',
        artistName: 'The Weeknd',
        collectionName: 'After Hours',
        releaseDate: '2019-11-29T08:00:00Z',
        trackTimeMillis: 200040,
        primaryGenreName: 'R&B/Soul',
        trackNumber: 9,
        trackCount: 14,
        discNumber: 1,
        discCount: 1,
        trackExplicitness: 'notExplicit',
        trackViewUrl: 'https://music.apple.com/us/album/blinding-lights/1499378108?i=1499378619',
        collectionViewUrl: 'https://music.apple.com/us/album/after-hours/1499378108',
        artworkUrl100: 'https://is1-ssl.mzstatic.com/image/thumb/artwork.jpg',
        previewUrl: 'https://audio-ssl.itunes.apple.com/preview.m4a',
        ...overrides
    };
}

function response(results = [appleSong()]) {
    return { ok: true, json: async () => ({ results }) };
}

test('finds the matching recording rather than the first provider result and prefers its album', () => {
    const match = matchSongMetadata(track, [
        appleSong({ trackName: 'Blinding Lights (Remix)' }),
        appleSong({ artistName: 'The Weeknd Tribute Band' }),
        appleSong({ collectionName: 'The Highlights' }),
        appleSong()
    ]);
    assert.equal(match.status, 'matched');
    assert.equal(match.details.album, 'After Hours');
    assert.equal(match.details.albumMatchesCatalogue, true);
    assert.equal(match.source.note, undefined);
    assert.equal(match.details.releaseDate, '2019-11-29');
    assert.equal(match.details.durationMs, 200040);
    assert.equal(match.source.url, match.details.trackUrl);
});

test('rejects wrong artists, covers, versions, non-songs, and partial title matches', () => {
    const misses = [
        { artistName: 'Different Artist' },
        { artistName: 'The Weeknd Tribute' },
        { trackName: 'Blinding Lights Live' },
        { trackName: 'Blinding Lights (Remix)' },
        { trackName: 'Blinding Lights (Acoustic)' },
        { trackName: 'Blinding Lights - Instrumental' },
        { trackName: 'Blinding Lights Remastered' },
        { trackName: 'Blinding Lights and More' },
        { kind: 'music-video' }
    ];
    for (const item of misses) assert.equal(matchSongMetadata(track, [appleSong(item)]), null);
    assert.equal(matchSongMetadata({ ...track, track_name: 'Blinding Lights (Live)' }, [appleSong()]), null);
});

test('normalizes punctuation, accents, and featured-artist formatting without changing versions', () => {
    const source = { ...track, track_name: 'Halo - Acoustic (feat. Jay-Z)', artists: 'Beyoncé;Jay-Z' };
    const match = matchSongMetadata(source, [appleSong({
        trackName: 'HALO (Acoustic)', artistName: 'Beyonce & Jay-Z'
    })]);
    assert.equal(match.status, 'matched');
    assert.equal(matchSongMetadata(source, [appleSong({ trackName: 'Halo', artistName: 'Beyonce' })]), null);
});

test('preserves full band names and does not match partial artist names', () => {
    const source = { ...track, artists: 'Earth, Wind & Fire' };
    assert.equal(matchSongMetadata(source, [appleSong({ artistName: 'Earth, Wind & Fire' })]).status, 'matched');
    assert.equal(matchSongMetadata({ ...track, artists: 'Wind' }, [appleSong({ artistName: 'Wind Tribute' })]), null);
    assert.equal(matchSongMetadata({ ...track, artists: 'Wind' }, [appleSong({ artistName: 'Earth, Wind & Fire' })]), null);
});

test('labels album edition uncertainty instead of claiming an exact catalogue match', () => {
    const match = matchSongMetadata(track, [appleSong({ collectionName: 'The Highlights' })]);
    assert.equal(match.details.albumMatchesCatalogue, false);
    assert.match(match.source.note, /Album edition may differ/);
});

test('whitelists returned fields, validates store links, and never includes audio previews', () => {
    const match = matchSongMetadata(track, [appleSong({
        collectionViewUrl: 'https://music.apple.com.evil.example/album',
        releaseDate: 'not a date', trackTimeMillis: -10, trackNumber: 1.5,
        trackExplicitness: 'unexpected', internalData: 'private'
    })]);
    assert.equal(match.details.albumUrl, null);
    assert.equal(match.details.releaseDate, null);
    assert.equal(match.details.durationMs, null);
    assert.equal(match.details.trackNumber, null);
    assert.equal(match.details.explicitness, null);
    for (const field of ['artworkUrl100', 'artworkUrl60', 'previewUrl', 'internalData']) {
        assert.equal(field in match.details, false);
    }
    for (const url of ['javascript:alert(1)', 'http://music.apple.com/song',
        'https://music.apple.com.evil.example/song', 'https://user@music.apple.com/song',
        'https://music.apple.com:8080/song', 'https://example.com/song']) {
        assert.equal(matchSongMetadata(track, [appleSong({ trackViewUrl: url })]), null);
    }
});

test('returns validated provider artwork unchanged, with a smaller-image fallback', () => {
    const artworkUrl100 = 'https://is1-ssl.mzstatic.com/image/thumb/Music/cover/100x100bb.jpg';
    const artworkUrl60 = 'https://is2-ssl.mzstatic.com/image/thumb/Music/cover/60x60bb.jpg';
    const full = matchSongMetadata(track, [appleSong({ artworkUrl100, artworkUrl60 })]);
    assert.equal(full.details.artworkUrl, artworkUrl100);

    const fallback = matchSongMetadata(track, [appleSong({ artworkUrl100: null, artworkUrl60 })]);
    assert.equal(fallback.details.artworkUrl, artworkUrl60);
    const invalidPrimary = matchSongMetadata(track, [appleSong({ artworkUrl100: 'https://example.com/cover.jpg', artworkUrl60 })]);
    assert.equal(invalidPrimary.details.artworkUrl, artworkUrl60);

    const missing = matchSongMetadata(track, [appleSong({ artworkUrl100: undefined })]);
    assert.equal(missing.status, 'matched');
    assert.equal(missing.details.artworkUrl, null);
});

test('rejects artwork URLs outside the HTTPS Apple CDN and URLs with credentials or ports', () => {
    for (const artworkUrl100 of [
        'javascript:alert(1)', 'data:image/svg+xml,<svg></svg>',
        'http://is1-ssl.mzstatic.com/cover.jpg',
        'https://mzstatic.com.evil.example/cover.jpg',
        'https://evilmzstatic.com/cover.jpg',
        'https://music.apple.com/cover.jpg',
        'https://example.com/cover.jpg',
        'https://user:password@is1-ssl.mzstatic.com/cover.jpg',
        'https://@is1-ssl.mzstatic.com/cover.jpg',
        'https://is1-ssl.mzstatic.com:8080/cover.jpg',
        'https://is1-ssl.mzstatic.com:443/cover.jpg',
        '//is1-ssl.mzstatic.com/cover.jpg',
        '/cover.jpg', {}, '', null
    ]) {
        const match = matchSongMetadata(track, [appleSong({ artworkUrl100, artworkUrl60: artworkUrl100 })]);
        assert.equal(match.status, 'matched');
        assert.equal(match.details.artworkUrl, null);
    }
});

test('validates catalogue ID syntax before the route can look up a song', () => {
    assert.equal(isValidTrackId(track.track_id), true);
    for (const id of [null, '', '../tracks', 'https://example.com', 'a'.repeat(23), 'a'.repeat(21), 'a'.repeat(21) + '!']) {
        assert.equal(isValidTrackId(id), false);
    }
});

test('queries only the configured provider with encoded song and primary artist', async () => {
    const getMetadata = createSongMetadataService({ fetchImpl: async (url, options) => {
        assert.equal(url.origin, 'https://itunes.apple.com');
        assert.equal(url.pathname, '/search');
        assert.equal(url.searchParams.get('term'), 'Rock & Roll AC/DC');
        assert.equal(url.searchParams.get('entity'), 'song');
        assert.equal(url.searchParams.get('media'), 'music');
        assert.equal(url.searchParams.get('limit'), '15');
        assert.equal(url.searchParams.get('country'), 'US');
        assert.equal(options.redirect, 'error');
        assert.equal(options.signal.aborted, false);
        return response([]);
    } });
    assert.equal((await getMetadata({ ...track, track_name: 'Rock & Roll', artists: 'AC/DC;Guest' })).status, 'not_found');
});

test('coalesces concurrent selections and caches matched metadata for six hours', async () => {
    let timestamp = 0;
    let calls = 0;
    let resolveFetch;
    const getMetadata = createSongMetadataService({
        now: () => timestamp,
        fetchImpl: () => {
            calls++;
            return new Promise((resolve) => { resolveFetch = resolve; });
        }
    });
    const first = getMetadata(track);
    const second = getMetadata(track);
    assert.equal(first, second);
    assert.equal(calls, 1);
    resolveFetch(response());
    const matched = await first;
    timestamp = 6 * 60 * 60 * 1000 - 1;
    assert.equal(await getMetadata(track), matched);
    assert.equal(calls, 1);
    timestamp++;
    const refreshed = getMetadata(track);
    assert.equal(calls, 2);
    resolveFetch(response());
    await refreshed;
});

test('caches no-match responses for ten minutes and bounds stored results', async () => {
    let timestamp = 0;
    let calls = 0;
    const getMetadata = createSongMetadataService({
        now: () => timestamp, cacheSize: 2,
        fetchImpl: async () => { calls++; return response([]); }
    });
    const miss = await getMetadata(track);
    assert.deepEqual(miss, { status: 'not_found', source: { name: 'Apple iTunes' } });
    timestamp = 10 * 60 * 1000 - 1;
    await getMetadata(track);
    assert.equal(calls, 1);
    timestamp++;
    await getMetadata(track);
    assert.equal(calls, 2);
    await getMetadata({ ...track, track_id: 'second' });
    await getMetadata({ ...track, track_id: 'third' });
    await getMetadata(track);
    assert.equal(calls, 5);
});

test('upstream HTTP, network, and malformed-response failures are not cached', async () => {
    for (const failure of [
        () => ({ ok: false }),
        () => { throw new Error('network detail must not escape'); },
        () => ({ ok: true, json: async () => ({ unexpected: [] }) }),
        () => ({ ok: true, json: async () => { throw new Error('invalid JSON'); } })
    ]) {
        let calls = 0;
        const getMetadata = createSongMetadataService({ fetchImpl: async () => {
            calls++;
            return calls === 1 ? failure() : response();
        } });
        await assert.rejects(getMetadata(track), MetadataUnavailableError);
        assert.equal((await getMetadata(track)).status, 'matched');
        assert.equal(calls, 2);
    }
});

test('timeouts abort upstream work without caching failure, including a stalled response body', async () => {
    for (const stallBody of [false, true]) {
        let signal;
        let calls = 0;
        const getMetadata = createSongMetadataService({
            timeoutMs: 10,
            fetchImpl: async (_url, options) => {
                calls++;
                if (calls > 1) return response();
                signal = options.signal;
                const stalled = new Promise(() => {});
                return stallBody ? { ok: true, json: () => stalled } : stalled;
            }
        });
        await assert.rejects(getMetadata(track), MetadataUnavailableError);
        assert.equal(signal.aborted, true);
        assert.equal((await getMetadata(track)).status, 'matched');
    }
});

test('limits fresh upstream calls per instance while allowing cached selections and later recovery', async () => {
    let timestamp = 0;
    let calls = 0;
    const getMetadata = createSongMetadataService({
        now: () => timestamp,
        fetchImpl: async () => { calls++; return response([]); }
    });
    for (let i = 0; i < 20; i++) await getMetadata({ ...track, track_id: String(i) });
    await assert.rejects(getMetadata(track), MetadataUnavailableError);
    assert.equal((await getMetadata({ ...track, track_id: '0' })).status, 'not_found');
    assert.equal(calls, 20);
    timestamp = 60000;
    assert.equal((await getMetadata(track)).status, 'not_found');
    assert.equal(calls, 21);
});
