<script>
    import { createEventDispatcher } from 'svelte';

    export let track;
    export let details = null;
    export let state = 'loading';

    const dispatch = createEventDispatcher();
    const ratings = { explicit: 'Explicit', notExplicit: 'Not explicit', cleaned: 'Clean version' };
    const features = [
        { key: 'energy', label: 'Energy' },
        { key: 'danceability', label: 'Danceability' },
        { key: 'acousticness', label: 'Acousticness' },
        { key: 'valence', label: 'Valence' },
        { key: 'loudness', label: 'Loudness' },
        { key: 'tempo', label: 'Tempo' }
    ];

    let releaseOpen = false;
    let audioOpen = false;
    let displayedTrackId;

    $: if (track?.track_id !== displayedTrackId) {
        displayedTrackId = track?.track_id;
        releaseOpen = false;
        audioOpen = false;
    }

    function formatReleaseDate(value) {
        if (!value) return 'Not listed';
        const date = new Date(value);
        if (!Number.isFinite(date.getTime())) return 'Not listed';
        return new Intl.DateTimeFormat('en', {
            day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
        }).format(date);
    }

    function formatPosition(number, total) {
        if (!Number.isInteger(number) || number < 1) return 'Not listed';
        return Number.isInteger(total) && total >= number ? `${number} of ${total}` : String(number);
    }

    function formatFeature(value, key) {
        const number = Number(value);
        if (value == null || value === '' || !Number.isFinite(number)) return 'Not listed';
        if (key === 'tempo') return `${Math.round(number)} BPM`;
        if (key === 'loudness') return `${Math.round(number * 10) / 10} dB`;
        return number.toFixed(2);
    }
</script>

{#if track}
    <section class="song-data-panel" aria-label="Song data">
        <details bind:open={releaseOpen}>
            <summary>
                <span>Release details</span>
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="m4 6 4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
            </summary>
            <div class="section-content" aria-busy={state === 'loading'}>
                {#if state === 'matched' && details}
                    <dl>
                        <div><dt>Release date</dt><dd>{formatReleaseDate(details.releaseDate)}</dd></div>
                        <div><dt>Content rating</dt><dd>{ratings[details.explicitness] || 'Not listed'}</dd></div>
                        <div><dt>Track</dt><dd>{formatPosition(details.trackNumber, details.trackCount)}</dd></div>
                        <div><dt>Disc</dt><dd>{formatPosition(details.discNumber, details.discCount)}</dd></div>
                    </dl>
                    {#if details.albumMatchesCatalogue === false}
                        <p class="edition-note">Matched by song and artist. The cover and release details are from{details.album ? ` “${details.album}”` : ' a different edition'}{track.album_name ? `; the catalogue lists “${track.album_name}”.` : '.'}</p>
                    {/if}
                    <p class="source-note">Cover and release details from Apple’s US catalogue.</p>
                {:else}
                    <div class="unavailable">
                        <p class="status" role="status">{state === 'loading' ? 'Loading cover and release details…' : state === 'not_found' ? 'No matching cover or release details.' : 'Cover and release details unavailable.'}</p>
                        {#if state === 'error'}<button class="retry" type="button" on:click={() => dispatch('retry')}>Retry</button>{/if}
                    </div>
                {/if}
            </div>
        </details>
        <details bind:open={audioOpen}>
            <summary>
                <span>Audio features</span>
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="m4 6 4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
            </summary>
            <div class="section-content">
                <dl>
                    {#each features as feature}
                        <div><dt>{feature.label}</dt><dd>{formatFeature(track[feature.key], feature.key)}</dd></div>
                    {/each}
                </dl>
                <p class="source-note">Audio features from the included Spotify catalogue.</p>
            </div>
        </details>
    </section>
{/if}

<style>
    .song-data-panel { min-width: 0; }
    details { border-top: 1px solid var(--line); }
    summary { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px; padding: 2px 0; box-sizing: border-box; list-style: none; cursor: pointer; color: var(--text-secondary); font-size: 13px; font-weight: 500; line-height: 1.5; transition: color 150ms ease; }
    summary::-webkit-details-marker { display: none; }
    summary:hover, details[open] > summary { color: var(--text); }
    summary svg { flex: 0 0 auto; color: var(--text-muted); transition: transform 180ms ease, color 150ms ease; }
    details[open] > summary svg { transform: rotate(180deg); }
    summary:hover svg { color: var(--text-secondary); }
    summary:focus-visible, .retry:focus-visible { outline: 2px solid var(--focus); outline-offset: 3px; border-radius: 3px; }
    .section-content { padding: 6px 0 18px; }
    dl { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px 14px; margin: 0 0 16px; }
    dt { font-size: 12px; color: var(--text-muted); line-height: 1.5; }
    dd { margin: 3px 0 0; font-size: 14px; color: var(--text); line-height: 1.5; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
    .edition-note { color: var(--text-secondary); font-size: 12px; line-height: 1.6; margin: 0 0 12px; overflow-wrap: anywhere; }
    .source-note, .status { color: var(--text-muted); font-size: 12px; line-height: 1.6; margin: 0; }
    .unavailable { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
    .retry { flex-shrink: 0; min-height: 44px; border: 0; padding: 8px 0; background: transparent; color: var(--text-secondary); font-size: 12px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; transition: color 150ms ease; }
    .retry:hover { color: var(--text); }
    @media (prefers-reduced-motion: reduce) { summary, summary svg, .retry { transition: none; } }
</style>
