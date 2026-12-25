import { normalizeSearchText } from './search.js';

const SOURCE_NAME = 'Apple iTunes';
const MATCH_TTL_MS = 6 * 60 * 60 * 1000;
const MISS_TTL_MS = 10 * 60 * 1000;
const RATE_WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 20;
const STORE_HOSTS = new Set(['music.apple.com', 'itunes.apple.com', 'geo.itunes.apple.com']);

export class MetadataUnavailableError extends Error {
    constructor() {
        super('Extra song details are temporarily unavailable. Please try again shortly.');
        this.name = 'MetadataUnavailableError';
    }
}

export function isValidTrackId(id) {
    return typeof id === 'string' && /^[a-zA-Z0-9]{22}$/.test(id);
}

function text(value) {
    return typeof value === 'string' && value.trim() ? value.trim().slice(0, 500) : null;
}

function positiveInteger(value) {
    return Number.isSafeInteger(value) && value > 0 ? value : null;
}

function externalUrl(value, artwork = false) {
    if (typeof value !== 'string' || value.length > 2048) return null;
    try {
        const url = new URL(value);
        const authority = value.match(/^https:\/\/([^/?#]+)/i)?.[1];
        const allowedHost = artwork
            ? url.hostname === 'mzstatic.com' || url.hostname.endsWith('.mzstatic.com')
            : STORE_HOSTS.has(url.hostname);
        if (!authority || authority.includes('@') || authority.includes(':')) return null;
        if (url.protocol !== 'https:' || !allowedHost || url.username || url.password || url.port) return null;
        return url.href;
    } catch {
        return null;
    }
}

function titleIdentity(value) {
    return normalizeSearchText(String(value ?? '')
        .replace(/\s*[([]\s*(?:feat(?:uring)?\.?|ft\.?)\s+[^)\]]+[)\]]/gi, '')
        .replace(/\s+(?:feat(?:uring)?\.?|ft\.?)\s+[^()[\]]+$/gi, ''));
}

function versionIdentity(value) {
    // Featured-artist annotations may differ between catalogues, but recordings
    // with a different performance or mix must never be substituted silently.
    const normalized = normalizeSearchText(value);
    return ['live', 'acoustic', 'remix', 'instrumental', 'karaoke', 'remaster', 'demo', 'radio edit', 'sped up', 'slowed']
        .filter((version) => new RegExp(`\\b${version}(?:ed)?\\b`).test(normalized))
        .join('|');
}

function matchesArtist(catalogueArtists, candidateArtist) {
    const knownArtists = String(catalogueArtists ?? '').split(';').map(normalizeSearchText).filter(Boolean);
    const primary = knownArtists[0];
    const candidate = normalizeSearchText(candidateArtist);
    if (!primary || !candidate || primary === 'unknown artist') return false;
    if (candidate === primary) return true;

    // Split provider collaborations only when the catalogue names multiple
    // artists too; a solo artist named "Wind" must not match Earth, Wind & Fire.
    if (knownArtists.length < 2) return false;
    if (normalizeSearchText(knownArtists.join(' ')) === candidate) return true;
    const candidateArtists = String(candidateArtist)
        .split(/\s*(?:;|,|&|\b(?:and|feat\.?|featuring|ft\.?|with)\b)\s*/i)
        .map(normalizeSearchText).filter(Boolean);
    return candidateArtists.length === knownArtists.length &&
        candidateArtists.every((artist) => knownArtists.includes(artist));
}

export function matchSongMetadata(track, results) {
    if (!Array.isArray(results)) return null;
    const title = titleIdentity(track.track_name);
    const version = versionIdentity(track.track_name);
    const album = normalizeSearchText(track.album_name);
    if (!title) return null;

    const candidates = results.slice(0, 200).filter((candidate) => candidate &&
        candidate.kind === 'song' &&
        text(candidate.trackName) &&
        text(candidate.artistName) &&
        titleIdentity(candidate.trackName) === title &&
        versionIdentity(candidate.trackName) === version &&
        matchesArtist(track.artists, candidate.artistName) &&
        externalUrl(candidate.trackViewUrl));

    // Prefer the selected album instead of whichever result the provider ranks first.
    candidates.sort((a, b) =>
        Number(normalizeSearchText(b.collectionName) === album) -
        Number(normalizeSearchText(a.collectionName) === album));
    const match = candidates[0];
    if (!match) return null;

    const albumMatchesCatalogue = Boolean(album && normalizeSearchText(match.collectionName) === album);
    const releaseDate = typeof match.releaseDate === 'string' &&
        /^\d{4}-\d{2}-\d{2}T/.test(match.releaseDate) && Number.isFinite(Date.parse(match.releaseDate))
        ? match.releaseDate.slice(0, 10) : null;
    const trackUrl = externalUrl(match.trackViewUrl);

    return {
        status: 'matched',
        source: {
            name: SOURCE_NAME,
            url: trackUrl,
            ...(!albumMatchesCatalogue ? {
                note: 'Matched by song and artist. Album edition may differ from the selected catalogue recording.'
            } : {})
        },
        details: {
            title: text(match.trackName),
            artist: text(match.artistName),
            album: text(match.collectionName),
            albumMatchesCatalogue,
            releaseDate,
            durationMs: positiveInteger(match.trackTimeMillis),
            genre: text(match.primaryGenreName),
            trackNumber: positiveInteger(match.trackNumber),
            trackCount: positiveInteger(match.trackCount),
            discNumber: positiveInteger(match.discNumber),
            discCount: positiveInteger(match.discCount),
            explicitness: ['explicit', 'cleaned', 'notExplicit'].includes(match.trackExplicitness)
                ? match.trackExplicitness : null,
            // Keep the provider's artwork URL and size; never synthesize a larger image.
            artworkUrl: externalUrl(match.artworkUrl100, true) ?? externalUrl(match.artworkUrl60, true),
            trackUrl,
            albumUrl: externalUrl(match.collectionViewUrl)
        }
    };
}

export function createSongMetadataService({
    fetchImpl = globalThis.fetch,
    now = Date.now,
    timeoutMs = 6500,
    cacheSize = 256
} = {}) {
    const cache = new Map();
    const inFlight = new Map();
    let requestTimes = [];

    async function fetchMetadata(track) {
        const currentTime = now();
        requestTimes = requestTimes.filter((time) => currentTime - time < RATE_WINDOW_MS);
        // This budget is per running server instance. Shared/large deployments
        // should use a distributed limiter to enforce a global provider budget.
        if (requestTimes.length >= MAX_REQUESTS_PER_WINDOW) throw new MetadataUnavailableError();
        requestTimes.push(currentTime);

        const url = new URL('https://itunes.apple.com/search');
        url.search = new URLSearchParams({
            term: `${track.track_name} ${String(track.artists).split(';')[0]}`,
            entity: 'song', media: 'music', limit: '15', country: 'US'
        }).toString();
        const controller = new AbortController();
        let timer;

        try {
            const payload = await Promise.race([
                (async () => {
                    const response = await fetchImpl(url, {
                        signal: controller.signal,
                        redirect: 'error',
                        headers: { Accept: 'application/json' }
                    });
                    if (!response.ok) throw new MetadataUnavailableError();
                    const data = await response.json();
                    if (!data || !Array.isArray(data.results)) throw new MetadataUnavailableError();
                    return data;
                })(),
                new Promise((_, reject) => {
                    timer = setTimeout(() => {
                        controller.abort();
                        reject(new MetadataUnavailableError());
                    }, timeoutMs);
                })
            ]);
            const value = matchSongMetadata(track, payload.results) ?? {
                status: 'not_found', source: { name: SOURCE_NAME }
            };
            cache.delete(track.track_id);
            cache.set(track.track_id, {
                value,
                expiresAt: now() + (value.status === 'matched' ? MATCH_TTL_MS : MISS_TTL_MS)
            });
            while (cache.size > cacheSize) cache.delete(cache.keys().next().value);
            return value;
        } catch {
            // Provider failures are deliberately not cached; retry can recover.
            throw new MetadataUnavailableError();
        } finally {
            clearTimeout(timer);
        }
    }

    return function getSongMetadata(track) {
        const cached = cache.get(track.track_id);
        if (cached && cached.expiresAt > now()) return Promise.resolve(cached.value);
        cache.delete(track.track_id);
        if (inFlight.has(track.track_id)) return inFlight.get(track.track_id);

        // A browser leaving a selection does not abort the shared upstream fetch.
        const pending = fetchMetadata(track).finally(() => inFlight.delete(track.track_id));
        inFlight.set(track.track_id, pending);
        return pending;
    };
}

export const getSongMetadata = createSongMetadataService();
