<script>
    import { onMount } from 'svelte';
    import { formatArtists } from '$lib/poster.js';
    import SongDataPanel from '$lib/components/SongDataPanel.svelte';

    export let track;

    let mounted = false;
    let loadedId;
    let requestId = 0;
    let controller;
    let state = 'loading';
    let details = null;
    let source = null;
    let coverFailed = false;
    let badgeFailed = false;
    let badgeLoaded = false;
    $: storeUrl = getStoreUrl(source?.url);
    $: showCover = state === 'matched' && details?.artworkUrl && storeUrl && badgeLoaded && !coverFailed && !badgeFailed;
    $: keyFacts = state === 'matched' ? [
        details.releaseDate?.slice(0, 4),
        details.durationMs ? formatDuration(details.durationMs) : null,
        details.genre
    ].filter(Boolean) : [];

    function getStoreUrl(value) {
        if (!value) return '';
        const url = new URL(value);
        url.searchParams.set('app', 'itunes');
        return url.href;
    }

    function cancelRequest() {
        requestId += 1;
        controller?.abort();
    }

    async function loadDetails(trackId) {
        cancelRequest();
        const currentRequest = requestId;
        const pending = new AbortController();
        controller = pending;
        state = 'loading';
        coverFailed = false;
        badgeFailed = false;
        badgeLoaded = false;
        details = null;
        source = null;
        const timeout = setTimeout(() => pending.abort(), 10000);

        try {
            const response = await fetch(`/api/tracks/${encodeURIComponent(trackId)}`, {
                signal: pending.signal
            });
            if (!response.ok) throw new Error('Song details are unavailable.');
            const result = await response.json();
            if (currentRequest !== requestId || !mounted) return;
            if (result.status === 'matched' && result.details) {
                details = result.details;
                source = result.source;
                state = 'matched';
            } else if (result.status === 'not_found') {
                state = 'not_found';
            } else {
                state = 'error';
            }
        } catch {
            if (currentRequest === requestId && mounted) state = 'error';
        } finally {
            clearTimeout(timeout);
        }
    }

    function formatDuration(milliseconds) {
        if (!Number.isFinite(milliseconds) || milliseconds <= 0) return 'Not listed';
        const seconds = Math.round(milliseconds / 1000);
        const minutes = Math.floor(seconds / 60);
        return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
    }

    onMount(() => {
        mounted = true;
        return () => { mounted = false; cancelRequest(); };
    });

    $: if (mounted && track?.track_id && track.track_id !== loadedId) {
        loadedId = track.track_id;
        loadDetails(loadedId);
    }
</script>

<section class="song-details" aria-label="Selected song" aria-busy={state === 'loading'}>
    <div class="song-summary">
        {#if showCover}
            <a class="cover-link" href={storeUrl} target="_blank" rel="noopener noreferrer" aria-label={`View ${details.album || track.track_name} on iTunes Store (opens in a new tab)`}>
                <img class="cover" src={details.artworkUrl} alt={`${details.album || track.track_name} album cover`} width="88" height="88" decoding="async" referrerpolicy="no-referrer" on:error={() => coverFailed = true} />
            </a>
        {:else}
            <div class="cover-fallback" class:loading={state === 'loading'} role="img" aria-label={state === 'loading' ? 'Loading album cover' : 'Album cover unavailable'}>
                <svg aria-hidden="true" width="38" height="38" viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="19" stroke="currentColor"/><circle cx="24" cy="24" r="12" stroke="currentColor" stroke-width=".7"/><circle cx="24" cy="24" r="4" fill="currentColor"/></svg>
            </div>
        {/if}
        <div class="identity">
            <h2>{track.track_name}{#if details?.explicitness === 'explicit'}<span class="explicit" title="Explicit content" aria-label="Explicit content">E</span>{/if}</h2>
            <p class="artist">{formatArtists(track.artists)}</p>
            {#if details?.album || track.album_name}<p class="album">{details?.album || track.album_name}</p>{/if}
            {#if keyFacts.length}<p class="key-facts">{keyFacts.join(' · ')}</p>{/if}
        </div>
    </div>

    {#if state === 'matched'}
        <div class="store-row">
            {#if source?.url}
                <a class="store-badge" href={storeUrl} target="_blank" rel="noopener noreferrer" aria-label="Get this song on iTunes Store (opens in a new tab)">
                    {#if !badgeFailed}
                        <img src="/itunes-badge.svg" alt="Get it on iTunes Store" height="30" on:load={() => badgeLoaded = true} on:error={() => badgeFailed = true} />
                    {:else}<span>View on iTunes ↗</span>{/if}
                </a>
            {/if}
            {#if details.albumMatchesCatalogue === false}<span class="edition-tag">Alternate album edition</span>{/if}
        </div>
    {/if}
    <div class="data-panel-wrap">
        <SongDataPanel {track} {details} {state} on:retry={() => loadDetails(track.track_id)} />
    </div>
    <div class="unavailable" class:sr-only={state === 'matched'}>
        <p class="status" role="status" aria-live="polite">{state === 'matched' ? `Song details loaded for ${track.track_name}.` : state === 'loading' ? 'Loading cover and release details…' : state === 'not_found' ? 'No matching cover or release details.' : 'Cover and release details unavailable.'}</p>
    </div>
</section>

<style>
    .song-details { margin: 0; }
    .song-summary { display: grid; grid-template-columns: 88px minmax(0, 1fr); gap: 16px; align-items: center; }
    .cover-link, .cover { display: block; width: 88px; height: 88px; }
    .cover { object-fit: contain; }
    .cover-fallback { width: 88px; height: 88px; display: grid; place-items: center; background: var(--surface); color: var(--text-muted); }
    .cover-fallback.loading { animation: pulse 1.5s ease-in-out infinite alternate; }
    h2 { margin: 0; color: var(--text); font-size: 18px; line-height: 1.3; letter-spacing: -.4px; font-weight: 600; overflow-wrap: anywhere; }
    .artist { margin: 6px 0 0; color: var(--text-secondary); font-size: 13px; line-height: 1.5; overflow-wrap: anywhere; }
    .album { margin: 6px 0 0; font-size: 12px; color: var(--text-muted); line-height: 1.5; overflow-wrap: anywhere; }
    .key-facts { margin: 3px 0 0; font-size: 12px; color: var(--text-muted); line-height: 1.5; overflow-wrap: anywhere; }
    .explicit { display: inline-block; vertical-align: middle; margin-left: 7px; padding: 2px 3px; font-size: 9px; font-weight: 650; line-height: 1.1; color: var(--bg); background: var(--text-secondary); border-radius: 2px; }
    .store-row { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 4px 14px; margin-top: 12px; }
    .store-badge { display: inline-flex; padding: 7px 0; min-height: 44px; box-sizing: border-box; align-items: center; color: var(--text-secondary); font-size: 12px; text-decoration: none; }
    .store-badge img { display: block; height: 30px; width: auto; }
    .edition-tag { font-size: 11px; color: var(--text-muted); line-height: 1.5; }
    .data-panel-wrap { margin-top: 18px; }
    .store-badge { transition: color 150ms ease; }
    .store-badge:hover { color: var(--text); }
    .cover-link:focus-visible, .store-badge:focus-visible { outline: 2px solid var(--focus); outline-offset: 3px; border-radius: 3px; }
    .status { font-size: 12px; color: var(--text-muted); line-height: 1.5; margin: 16px 0 0; }
    .unavailable { display: flex; gap: 12px; align-items: baseline; justify-content: space-between; }
    .sr-only { position: absolute; top: 0; left: 0; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; }
    @keyframes pulse { to { opacity: .55; } }
    @media (max-width: 360px) { .song-summary { grid-template-columns: 80px minmax(0, 1fr); gap: 12px; } .cover-link, .cover, .cover-fallback { width: 80px; height: 80px; } }
    @media (prefers-reduced-motion: reduce) { .cover-fallback.loading { animation: none; } .store-badge { transition: none; } }
</style>
