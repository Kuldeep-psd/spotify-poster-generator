<script context="module">
    // Browser-only, in-memory continuity while visiting the Info page.
    let rememberedStudio = null;
</script>

<script>
    import { onDestroy, onMount, tick } from 'svelte';
    import { beforeNavigate } from '$app/navigation';
    import PosterCanvas from '$lib/components/PosterCanvas.svelte';
    import SongDetails from '$lib/components/SongDetails.svelte';
    import { formatArtists, posterFilename } from '$lib/poster.js';

    let mode = 'search';
    let searchText = '';
    let suggestions = [];
    let currentTrackInfo = null;
    let searchState = 'idle';
    let mounted = false;
    let restoringPreview = false;
    let restoreRenderState = null;
    let navigationRenderState = null;
    let mobileView = 'controls';
    let mobilePosterButton;
    let algorithm = 'resonance';
    let posterAlgorithm = 'resonance';
    let variation = 0;
    let motionEnabled = false;
    let posterCanvas;
    let isExporting = false;
    let exportError = '';
    let posterScore = null;
    let searchError = '';
    let searchContainer;
    let searchInput;
    let controlsScroller;
    let resultButtons = [];
    let debounceTimer;
    let searchController;
    let searchRequest = 0;
    let sandboxTrackInfo = {
        track_name: 'My sound, in color', artists: 'Made by you',
        energy: 0.75, danceability: 0.8, valence: 0.6,
        loudness: -7, tempo: 125, acousticness: 0.1
    };
    const features = [
        { key: 'energy', label: 'Energy', hint: 'Changes the direction of the composition.', min: 0, max: 1, step: 0.01 },
        { key: 'danceability', label: 'Danceability', hint: 'Moves the shapes away from the center.', min: 0, max: 1, step: 0.01 },
        { key: 'acousticness', label: 'Acousticness', hint: 'Changes the width of the ellipses.', min: 0, max: 1, step: 0.01 },
        { key: 'valence', label: 'Valence', hint: 'Musical positivity. Changes color and brightness.', min: 0, max: 1, step: 0.01 },
        { key: 'loudness', label: 'Loudness', hint: 'Changes the size of the central circle.', min: -60, max: 0, step: 1 },
        { key: 'tempo', label: 'Tempo', hint: 'Changes how many layers appear.', min: 0, max: 250, step: 1 }
    ];
    const resonanceHints = {
        energy: 'Changes the density and turbulence of the lines.',
        danceability: 'Changes repetition and rhythmic symmetry.',
        acousticness: 'Changes organic folds and ribbon width.',
        valence: 'Changes palette warmth and color balance.',
        loudness: 'Changes the sculpture’s scale and contrast.',
        tempo: 'Changes the band frequency and pace of motion.'
    };
    const pigmentHints = {
        energy: 'Changes the number of paint gestures and their roughness.',
        danceability: 'Changes the direction and reach of the brush gestures.',
        acousticness: 'Changes edge bleeding and dry-brush texture.',
        valence: 'Changes the dominant pigments and their warmth.',
        loudness: 'Changes paint coverage and opacity.',
        tempo: 'Changes the amount and length of small scratch marks.'
    };
    const algorithms = [
        { id: 'resonance', label: 'Resonance', caption: 'Sculpted lines, flowing color, living motion.' },
        { id: 'pigment', label: 'Pigment', caption: 'Wild color, rough paint, a handwritten touch.' },
        { id: 'classic', label: 'Classic', caption: 'The original soft, layered composition.' }
    ];
    $: algorithmCaption = algorithms.find(item => item.id === algorithm)?.caption;
    let posterTrackInfo = null;
    let revision = 0;
    let isGenerating = false;
    let posterIsVisible = false;
    let generationError = '';
    let downloadUrl = '';
    $: downloadFilename = posterFilename(`${posterTrackInfo?.track_name || 'music-poster'}-${posterAlgorithm}-${String(variation + 1).padStart(2, '0')}`);
    $: canGenerate = mode === 'sandbox' || !!currentTrackInfo;
    $: posterIsOutdated = mode === 'sandbox' && posterIsVisible &&
        JSON.stringify(sandboxTrackInfo) !== JSON.stringify(posterTrackInfo);

    function cancelSearch() {
        clearTimeout(debounceTimer);
        searchController?.abort();
        searchRequest += 1;
        searchState = 'idle';
    }
    function resetPoster() {
        restoringPreview = false;
        restoreRenderState = null;
        revision += 1;
        posterTrackInfo = null;
        isGenerating = false;
        posterIsVisible = false;
        generationError = '';
        downloadUrl = '';
        variation = 0;
        posterScore = null;
        exportError = '';
    }
    function switchMode(nextMode) {
        if (mode === nextMode) return;
        cancelSearch();
        suggestions = [];
        searchError = '';
        mode = nextMode;
        resetPoster();
    }
    function queueSearch() {
        if (controlsScroller) controlsScroller.scrollTop = 0;
        cancelSearch();
        suggestions = [];
        currentTrackInfo = null;
        searchError = '';
        resetPoster();
        if (searchText.trim().length < 2) return;
        searchState = 'loading';
        const request = searchRequest;
        debounceTimer = setTimeout(() => getSuggestions(request), 250);
    }
    async function getSuggestions(request) {
        const query = searchText.trim();
        const controller = new AbortController();
        searchController = controller;
        let timedOut = false;
        const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, 10000);
        try {
            const response = await fetch(`/api/search?${new URLSearchParams({ q: query })}`, { signal: controller.signal });
            if (!response.ok) throw new Error('Search is unavailable. Please try again. You can also create a poster in Sandbox.');
            const tracks = await response.json();
            if (!Array.isArray(tracks)) throw new Error('Search returned an unexpected response. Please try again.');
            if (request !== searchRequest || mode !== 'search') return;
            suggestions = tracks;
            searchState = tracks.length ? 'results' : 'empty';
        } catch (error) {
            if (request !== searchRequest || (controller.signal.aborted && !timedOut)) return;
            suggestions = [];
            searchState = 'error';
            searchError = timedOut ? 'Search took too long. Please try again.' : error.message || 'Could not search. Please try again.';
        } finally {
            clearTimeout(timeout);
        }
    }
    function selectSuggestion(track) {
        if (controlsScroller) controlsScroller.scrollTop = 0;
        cancelSearch();
        suggestions = [];
        searchError = '';
        searchText = track.track_name;
        currentTrackInfo = track;
        resetPoster();
        searchInput?.focus();
    }
    function trySearch(query) {
        searchText = query;
        queueSearch();
        searchInput?.focus();
    }
    function inputKeydown(event) {
        if (event.key === 'Escape') { cancelSearch(); suggestions = []; }
        if (suggestions.length && event.key === 'ArrowDown') {
            event.preventDefault(); resultButtons[0]?.focus();
        }
        if (event.key === 'Enter') {
            event.preventDefault();
            if (suggestions.length) selectSuggestion(suggestions[0]);
            else if (!currentTrackInfo) queueSearch();
        }
    }
    function resultKeydown(event, index) {
        if (event.key === 'ArrowDown') {
            event.preventDefault(); resultButtons[(index + 1) % suggestions.length]?.focus();
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            if (index === 0) searchInput?.focus(); else resultButtons[index - 1]?.focus();
        } else if (event.key === 'Escape') {
            cancelSearch(); suggestions = []; searchInput?.focus();
        }
    }
    function dismissSuggestions(event) {
        if (suggestions.length && !searchContainer?.contains(event.target)) {
            cancelSearch(); suggestions = [];
        }
    }
    function switchAlgorithm(nextAlgorithm) {
        if (algorithm === nextAlgorithm) return;
        algorithm = nextAlgorithm;
        if (posterTrackInfo) generatePoster(false, true);
    }
    function generatePoster(newVariation = true, replacePending = false) {
        if (!canGenerate || (isGenerating && !replacePending)) return;
        restoringPreview = false;
        restoreRenderState = null;
        if (newVariation && posterIsVisible) variation += 1;
        generationError = '';
        exportError = '';
        posterScore = null;
        downloadUrl = '';
        isGenerating = true;
        posterIsVisible = false;
        revision += 1;
        posterAlgorithm = algorithm;
        posterTrackInfo = { ...(mode === 'sandbox' ? sandboxTrackInfo : currentTrackInfo) };
    }
    function generationComplete(event) {
        if (event.detail.revision !== revision || !posterTrackInfo) return;
        isGenerating = false;
        posterIsVisible = true;
        downloadUrl = event.detail.downloadUrl;
        posterScore = event.detail.score;
        if (restoringPreview) restoringPreview = false;
        else showCompletedPreview();
    }
    function generationFailed(event) {
        if (event.detail.revision !== revision) return;
        isGenerating = false;
        posterIsVisible = false;
        generationError = event.detail.message || 'Could not create the poster. Please try again.';
        restoringPreview = false;
        showCompletedPreview();
    }
    async function showCompletedPreview() {
        mobileView = 'poster';
        await tick();
        if (mobilePosterButton?.offsetParent && !document.querySelector('dialog[open]')) {
            mobilePosterButton.focus();
        }
    }
    function formatFeature(value, key) {
        const number = Number(value);
        if (value == null || !Number.isFinite(number)) return '—';
        if (key === 'tempo') return `${Math.round(number)} BPM`;
        if (key === 'loudness') return `${Math.round(number * 10) / 10} dB`;
        return number.toFixed(2);
    }
    function downloadPoster(event) {
        if (isExporting || !posterIsVisible) { event.preventDefault(); return; }
        isExporting = true;
        exportError = '';
        const requestedRevision = revision;
        try {
            const snapshot = posterCanvas.captureFrame();
            if (!snapshot || snapshot.revision !== revision) { event.preventDefault(); return; }
            downloadUrl = snapshot.url;
            event.currentTarget.href = snapshot.url;
            event.currentTarget.download = downloadFilename;
        } catch {
            event.preventDefault();
            if (revision === requestedRevision) exportError = 'Could not save this frame. Please try again.';
        } finally {
            isExporting = false;
        }
    }
    beforeNavigate(() => {
        navigationRenderState = posterCanvas?.getRenderState?.() ?? null;
    });
    onMount(() => {
        mounted = true;
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        motionEnabled = !preference.matches;
        if (rememberedStudio) {
            ({ mode, searchText, currentTrackInfo, sandboxTrackInfo, algorithm,
                posterAlgorithm, variation, posterTrackInfo, mobileView } = rememberedStudio);
            if (!preference.matches) motionEnabled = rememberedStudio.motionEnabled;
            if (posterTrackInfo) {
                restoringPreview = true;
                restoreRenderState = rememberedStudio.renderState;
                isGenerating = true;
                revision += 1;
            }
        }
        const changed = () => { motionEnabled = !preference.matches; };
        preference.addEventListener('change', changed);
        return () => preference.removeEventListener('change', changed);
    });
    onDestroy(() => {
        cancelSearch();
        if (mounted) rememberedStudio = {
            mode, searchText, currentTrackInfo, sandboxTrackInfo: { ...sandboxTrackInfo },
            algorithm, posterAlgorithm, variation, posterTrackInfo, mobileView, motionEnabled,
            renderState: navigationRenderState
        };
    });
</script>

<svelte:head>
    <title>Spotify Poster Generator</title>
    <meta name="description" content="Turn a track’s audio features into an abstract poster. Search the included music catalogue or create your own composition." />
</svelte:head>
<svelte:window on:pointerdown={dismissSuggestions} />

<main>
    <h1 class="sr-only">Spotify Poster Generator</h1>

    <nav class="view-switcher" aria-label="Dashboard view">
        <button aria-pressed={mobileView === 'controls'} on:click={() => mobileView = 'controls'}>Create</button>
        <button bind:this={mobilePosterButton} aria-pressed={mobileView === 'poster'} on:click={() => mobileView = 'poster'}>Poster</button>
    </nav>
    <div class="workspace" class:show-poster={mobileView === 'poster'}>
        <section class="controls" aria-label="Poster controls">
            <div class="mode-toggle" role="group" aria-label="Creation mode">
                <button class:active={mode === 'search'} aria-pressed={mode === 'search'} on:click={() => switchMode('search')}>Search</button>
                <button class:active={mode === 'sandbox'} aria-pressed={mode === 'sandbox'} on:click={() => switchMode('sandbox')}>Sandbox</button>
            </div>

            <div class="controls-body">
            {#if mode === 'search'}
                <div class="search-container" bind:this={searchContainer}>
                    <div class="search-header">
                        <label for="track-search" class="sr-only">Song or artist</label>
                        <div class="search-input-wrap">
                            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>
                            <input id="track-search" type="search" bind:this={searchInput} bind:value={searchText} on:input={queueSearch} on:keydown={inputKeydown} placeholder="Search a song or artist…" autocomplete="off" maxlength="120" aria-describedby="search-help search-status" />
                        </div>
                        <p id="search-help" class="sr-only">At least 2 characters. Use ↓ to browse results.</p>
                    </div>
                    <div class="controls-scroll" bind:this={controlsScroller}>
                        {#if suggestions.length}
                            <ul class="suggestions-list" aria-label="Matching tracks">
                                {#each suggestions as suggestion, index (suggestion.track_id)}
                                    <li><button bind:this={resultButtons[index]} on:click={() => selectSuggestion(suggestion)} on:keydown={(event) => resultKeydown(event, index)}>
                                        <span class="result-title">{suggestion.track_name}</span>
                                        <span class="result-artist">{formatArtists(suggestion.artists)}</span>
                                    </button></li>
                                {/each}
                            </ul>
                        {/if}
                        <div id="search-status" class="search-status" class:sr-only={searchState === 'results'} role="status" aria-live="polite">
                            {#if searchState === 'loading'}Searching the catalogue…
                            {:else if searchState === 'empty'}No matches. Try another title or artist, or use Sandbox to make your own.
                            {:else if searchState === 'results'}{suggestions.length} matching tracks. Choose one to continue.
                            {:else if searchState === 'error'}<span class="error-text">{searchError}</span> <button class="text-button" on:click={queueSearch}>Retry search</button>{/if}
                        </div>
                        {#if currentTrackInfo}
                            <SongDetails track={currentTrackInfo} />
                        {:else if searchState === 'idle'}
                            <div class="try-tracks"><p class="helper">A few places to start</p><div class="chips">
                                {#each ['Blinding Lights', 'As It Was', 'Daft Punk'] as query}
                                    <button on:click={() => trySearch(query)}>{query}<span aria-hidden="true"> ↗</span></button>
                                {/each}
                            </div></div>
                        {/if}
                    </div>
                </div>
            {:else}
                <div class="controls-scroll">
                <div class="section-intro"><h2>Make it your own</h2></div>
                <div class="name-fields">
                    <label for="custom-title">Poster title<input id="custom-title" type="text" maxlength="100" bind:value={sandboxTrackInfo.track_name} placeholder="Untitled track" /></label>
                    <label for="custom-artist">Artist or credit<input id="custom-artist" type="text" maxlength="100" bind:value={sandboxTrackInfo.artists} placeholder="Your name" /></label>
                </div>
                <div class="sandbox-controls">
                    {#each features as feature}
                        <div class="slider-group">
                            <div class="slider-header"><label for={feature.key}>{feature.label}</label><output for={feature.key}>{formatFeature(sandboxTrackInfo[feature.key], feature.key)}</output></div>
                            <input type="range" id={feature.key} min={feature.min} max={feature.max} step={feature.step} bind:value={sandboxTrackInfo[feature.key]} aria-describedby={`${feature.key}-hint`} style={`--progress: ${(sandboxTrackInfo[feature.key] - feature.min) / (feature.max - feature.min) * 100}%`} />
                            <p id={`${feature.key}-hint`} class="sr-only">{algorithm === 'pigment' ? pigmentHints[feature.key] : algorithm === 'resonance' ? resonanceHints[feature.key] : feature.hint}</p>
                        </div>
                    {/each}
                </div>
                </div>
            {/if}
            </div>

            <div class="controls-footer">
            <div class="algorithm-picker">
                <div class="algorithm-options" role="group" aria-label="Poster style">
                    {#each algorithms as item}
                        <button class:active={algorithm === item.id} aria-pressed={algorithm === item.id} on:click={() => switchAlgorithm(item.id)}>{item.label}</button>
                    {/each}
                </div>
                <p class="algorithm-caption">{algorithmCaption}</p>
            </div>
            <button class="generate-button" on:click={() => generatePoster()} disabled={!canGenerate || isGenerating}>
                {isGenerating ? 'Composing…' : posterIsVisible ? 'New variation' : 'Generate poster'}<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>
            </button>
            {#if posterIsOutdated}<p class="helper generate-help" role="status">Generate again to apply your changes.</p>{/if}
            </div>
        </section>

        <section class="preview-section" aria-label="Poster preview">
            <div class="preview-heading"><span class="eyebrow">{posterIsVisible ? `${algorithms.find(item => item.id === posterAlgorithm)?.label} / ${String(variation + 1).padStart(2, '0')}` : 'Your poster'}</span><span class="export-spec">1500 × 1500 PNG</span></div>
            <div class="canvas-stage">
            <div class="canvas-container" aria-busy={isGenerating}>
                <PosterCanvas bind:this={posterCanvas} track={posterTrackInfo} {revision} algorithm={posterAlgorithm} {variation} motion={motionEnabled} resumeState={restoreRenderState} className={!posterIsVisible ? 'hidden' : ''} on:generationComplete={generationComplete} on:generationError={generationFailed} />
                {#if !posterIsVisible && !isGenerating}
                    <div class="canvas-placeholder">
                        <svg class="placeholder-art" aria-hidden="true" width="96" height="96" viewBox="0 0 96 96" fill="none"><ellipse cx="48" cy="48" rx="18" ry="38" transform="rotate(-32 48 48)"/><ellipse cx="48" cy="48" rx="18" ry="38" transform="rotate(32 48 48)"/><circle cx="48" cy="48" r="5"/></svg>
                        <h2>Start with a song.</h2>
                        <p>{mode === 'sandbox' ? 'Adjust the features, then generate your own composition.' : 'Choose a track and turn its audio features into a piece of art.'}</p>
                        <a class="placeholder-caption" href="/info">Explore the three styles <span aria-hidden="true">↗</span></a>
                    </div>
                {/if}
                {#if isGenerating}<div class="loading-overlay" role="status"><span class="spinner"></span><p>Creating your poster…</p></div>{/if}
            </div>
            {#if exportError}<p class="error-box" role="alert">{exportError}</p>{/if}
            {#if generationError}<p class="error-box" role="alert">{generationError}</p>{/if}
            </div>
            <div class="preview-footer">
                {#if posterIsVisible && posterAlgorithm === 'resonance'}
                    <button class="motion-button" aria-pressed={motionEnabled} on:click={() => motionEnabled = !motionEnabled}><span aria-hidden="true">{motionEnabled ? 'Ⅱ' : '▷'}</span>{motionEnabled ? 'Pause motion' : 'Play motion'}</button>
                {:else}<p>{isGenerating ? 'Drawing your composition…' : posterIsOutdated ? 'Preview shows your last generation.' : posterIsVisible ? 'Your poster is ready.' : 'Your next piece starts here.'}</p>{/if}
                {#if posterIsVisible && downloadUrl}
                    <a class="download-button" href={downloadUrl} download={downloadFilename} on:click={downloadPoster} aria-disabled={isExporting}>{isExporting ? 'Saving…' : 'Download PNG'}<span aria-hidden="true">↓</span></a>
                {:else}
                    <button class="download-button" disabled>Download PNG<span aria-hidden="true">↓</span></button>
                {/if}
            </div>
            <p class="sr-only" role="status" aria-live="polite">{isGenerating ? 'Creating your poster.' : posterIsVisible ? `${algorithms.find(item => item.id === posterAlgorithm)?.label} poster ready. Variation ${variation + 1}.` : ''}</p>
            <p class="frame-note">{#if posterIsVisible && posterAlgorithm === 'resonance'}{posterScore?.topologyLabel ? `${posterScore.topologyLabel} · ` : ''}PNG saves the current frame.{/if}</p>
        </section>
    </div>
</main>

<style>
    main { height: 100%; display: flex; flex-direction: column; gap: 28px; overflow: hidden; padding: 28px 0 24px; background: var(--bg); }
    .view-switcher { display: none; }
    .workspace { display: grid; grid-template-columns: 292px minmax(0, 1fr); gap: clamp(28px, 4vw, 60px); width: calc(100% - 64px); max-width: 1360px; min-height: 0; flex: 1; margin: 0 auto; }
    .controls { display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: 24px; height: 100%; padding: 0 28px 0 0; border-right: 1px solid var(--line); min-width: 0; min-height: 0; }
    .controls-body { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
    .controls-scroll { flex: 1; min-width: 0; min-height: 0; overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #55565d transparent; padding: 4px; margin: -4px; overflow-anchor: none; }
    .controls-footer { min-width: 0; padding-top: 16px; }
    .mode-toggle { display: flex; gap: 24px; border-bottom: 1px solid var(--line); }
    .mode-toggle button { position: relative; min-height: 44px; padding: 8px 0 14px; border: 0; color: var(--text-muted); background: transparent; font-size: 14px; font-weight: 500; }
    .mode-toggle button.active { color: var(--text); }
    .mode-toggle button.active::after { content: ''; position: absolute; bottom: -1px; left: 0; right: 0; height: 2px; background: var(--text); }
    h2 { font-size: 20px; font-weight: 500; margin: 0 0 8px; letter-spacing: -.55px; }
    .section-intro { margin-bottom: 18px; }
    label { display: block; font-size: 12px; color: var(--text-secondary); }
    input[type='search'], input[type='text'] { width: 100%; padding: 12px 0; min-height: 44px; border: 0; border-bottom: 1px solid #74747d; border-radius: 0; background: transparent; color: var(--text); margin-top: 4px; font-size: 14px; }
    input::placeholder { color: var(--text-muted); }
    input:focus { border-color: var(--text); }
    .search-container { display: flex; flex-direction: column; gap: 22px; flex: 1; min-width: 0; min-height: 0; }
    .search-header { flex-shrink: 0; }
    .search-input-wrap { position: relative; }
    .search-input-wrap svg { position: absolute; top: 13px; left: 0; color: var(--text-muted); pointer-events: none; }
    input[type='search'] { padding-left: 28px; margin-top: 0; }
    .helper { color: var(--text-muted); font-size: 12px; line-height: 1.6; margin: 9px 0 0; }
    .search-status { font-size: 12px; line-height: 1.6; color: var(--text-secondary); }
    .search-status:empty { display: none; }
    .suggestions-list { list-style: none; margin: 0; padding: 0; }
    .suggestions-list li + li { border-top: 1px solid var(--line); }
    .suggestions-list button { display: block; width: 100%; text-align: left; padding: 13px 8px; border: none; background: transparent; color: var(--text); border-radius: 4px; }
    .suggestions-list button:hover, .suggestions-list button:focus-visible { background: var(--surface); outline-offset: -2px; }
    .result-title { display: block; font-size: 14px; overflow-wrap: anywhere; }
    .result-artist { display: block; color: var(--text-muted); margin-top: 5px; font-size: 12px; overflow-wrap: anywhere; }
    .try-tracks { margin: 0; }
    .chips { display: grid; margin-top: 12px; }
    .chips button { display: flex; align-items: center; justify-content: space-between; text-align: left; min-height: 44px; font-size: 13px; padding: 10px 0; border: 0; background: transparent; color: var(--text-secondary); }
    .chips button:hover { color: var(--text); }
    .chips span { color: var(--text-muted); }
    .name-fields { display: grid; gap: 12px; margin-bottom: 24px; }
    .name-fields input { padding: 10px 0; margin-top: 2px; }
    .sandbox-controls { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 18px; }
    .slider-header { display: flex; justify-content: space-between; align-items: center; gap: 4px; }
    .slider-header label { font-size: 11px; }
    output { font-size: 11px; font-variant-numeric: tabular-nums; color: var(--text-secondary); white-space: nowrap; }
    input[type='range'] { appearance: none; width: 100%; margin: 5px 0 0; padding: 0; height: 24px; background: transparent; cursor: pointer; }
    input[type='range']::-webkit-slider-runnable-track { height: 2px; border-radius: 2px; background: linear-gradient(to right, #d0d0d6 var(--progress), #5a5b62 var(--progress)); }
    input[type='range']::-webkit-slider-thumb { appearance: none; width: 14px; height: 14px; margin-top: -6px; border-radius: 50%; background: var(--text); box-shadow: 0 1px 3px #0004; }
    input[type='range']::-moz-range-track { height: 2px; border-radius: 2px; background: #5a5b62; }
    input[type='range']::-moz-range-progress { background: #d0d0d6; height: 2px; }
    input[type='range']::-moz-range-thumb { width: 14px; height: 14px; border: 0; border-radius: 50%; background: var(--text); }
    .generate-button { width: 100%; display: flex; justify-content: space-between; align-items: center; border: 0; border-radius: 8px; padding: 15px 17px; background: var(--accent); color: #242427; font-size: 13px; font-weight: 550; margin-top: 20px; min-height: 48px; }
    .generate-button:hover:enabled { background: #fff; }
    .generate-button:active:enabled { transform: translateY(1px); }
    .generate-button:disabled { background: var(--surface-raised); color: var(--text-muted); }
    .generate-help { text-align: center; }
    .algorithm-picker { min-width: 0; }
    .algorithm-options { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
    .algorithm-options button { display: flex; align-items: center; justify-content: center; min-height: 44px; padding: 10px 0; border: 0; border-bottom: 1px solid transparent; border-radius: 0; background: transparent; color: var(--text-muted); font-size: 12px; text-align: center; }
    .algorithm-options button.active { border-color: var(--text); color: var(--text); }
    .algorithm-caption { font-size: 11px; line-height: 1.6; color: var(--text-muted); margin: 10px 0 0; min-height: 35px; }
    .preview-section { display: grid; grid-template-rows: auto minmax(0, 1fr) 61px 26px; min-width: 0; min-height: 0; }
    .preview-heading { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 4px 0 20px; }
    .eyebrow { font-size: 12px; font-weight: 500; color: var(--text-secondary); }
    .export-spec { font-size: 11px; color: var(--text-muted); }
    .canvas-stage { display: grid; place-items: center; position: relative; min-height: 0; min-width: 0; container-type: size; }
    .canvas-container { position: relative; width: min(100cqw, 100cqh); aspect-ratio: 1; overflow: hidden; background: #202123; border-radius: 1px; box-shadow: 0 12px 40px #0003; }
    .canvas-container:has(.canvas-placeholder) { background: transparent; box-shadow: none; }
    .canvas-placeholder, .loading-overlay { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px; text-align: center; }
    .canvas-placeholder { color: var(--text); }
    .canvas-placeholder h2 { font-size: clamp(20px, 6cqmin, 30px); font-weight: 450; margin-top: clamp(16px, 5cqmin, 32px); letter-spacing: -.8px; }
    .canvas-placeholder p { font-size: clamp(12px, 3cqmin, 14px); color: var(--text-muted); max-width: 265px; line-height: 1.65; margin: 6px 0 0; }
    .placeholder-caption { display: inline-flex; gap: 12px; align-items: center; min-height: 44px; color: var(--text-secondary); font-size: 12px; text-decoration: none; margin-top: clamp(12px, 6cqmin, 28px); }
    .placeholder-caption:hover { color: var(--text); }
    .placeholder-art { stroke: #a8a8b0; stroke-width: .65; flex-shrink: 0; }
    .loading-overlay { background: var(--surface); color: var(--text-secondary); font-size: 13px; }
    .spinner { width: 24px; height: 24px; border: 1.5px solid #55565d; border-top-color: var(--text); border-radius: 50%; animation: spin .8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .preview-footer { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-top: 17px; }
    .preview-footer p { font-size: 12px; color: var(--text-muted); margin: 0; line-height: 1.5; }
    .motion-button { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 8px 0; border: 0; color: var(--text-secondary); background: transparent; font-size: 12px; }
    .motion-button:hover { color: var(--text); }
    .motion-button span { font-size: 15px; }
    .frame-note { font-size: 11px; color: var(--text-muted); line-height: 1.6; margin: 10px 0 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .download-button { text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 12px; border: 0; color: var(--text); border-radius: 6px; background: transparent; padding: 11px 0 11px 12px; font-size: 13px; min-height: 44px; flex-shrink: 0; }
    a.download-button:hover { color: #fff; background: #ffffff07; }
    .download-button:disabled { color: #85858d; }
    .error-box { position: absolute; bottom: 12px; left: 12px; right: 12px; max-height: 50%; overflow: auto; font-size: 13px; line-height: 1.6; background: #352725; border: 1px solid #f2b3aa55; padding: 14px; border-radius: 8px; color: var(--error); }
    .error-text { color: var(--error); }
    .text-button { border: 0; background: none; color: var(--text); padding: 4px; text-decoration: underline; font-size: 12px; }
    .sr-only { position: absolute; top: 0; left: 0; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; }
    button, a, input { transition: color .16s ease, background-color .16s ease, border-color .16s ease, opacity .16s ease; }
    @container (max-height: 330px) { .placeholder-art { display: none; } .placeholder-caption { margin-top: 10px; } }
    @media (max-width: 680px) {
        main { padding: 20px 0 max(12px, env(safe-area-inset-bottom)); gap: 20px; }
        .view-switcher { width: calc(100% - 40px); margin-inline: auto; display: flex; order: 2; flex-shrink: 0; gap: 32px; border-top: 1px solid var(--line); }
        .view-switcher button { flex: 1; min-height: 44px; border: 0; border-top: 2px solid transparent; color: var(--text-muted); background: transparent; font-size: 13px; }
        .view-switcher button[aria-pressed='true'] { border-top-color: var(--text); color: var(--text); }
        .workspace { width: calc(100% - 40px); grid-template-columns: minmax(0, 1fr); }
        .controls { padding: 0; border-right: 0; gap: 20px; }
        .preview-section { display: none; }
        .show-poster .controls { display: none; }
        .show-poster .preview-section { display: grid; }
        .preview-footer { gap: 10px; }
        input[type='search'], input[type='text'] { font-size: 16px; }
        .slider-header label, output { font-size: 12px; }
        input[type='range'] { height: 32px; }
    }
    @media (max-width: 360px) {
        .workspace, .view-switcher { width: calc(100% - 32px); }
        .canvas-placeholder { padding: 16px; }
    }
    @media (max-height: 650px) {
        main { padding-top: 16px; padding-bottom: 12px; gap: 16px; }
        .controls { gap: 14px; }
        .algorithm-caption { display: none; }
        .controls-footer { padding-top: 8px; }
        .generate-button { margin-top: 14px; }
    }
    @media (max-height: 460px) {
        .controls { gap: 8px; }
        .mode-toggle button { min-height: 32px; padding-bottom: 8px; }
        .search-container { gap: 12px; }
        .controls-footer { padding-top: 0; }
        .algorithm-options button { min-height: 32px; padding-block: 6px; }
        .generate-button { min-height: 40px; margin-top: 8px; padding-block: 10px; }
        .preview-section { grid-template-rows: auto minmax(0, 1fr) 53px; }
        .preview-footer { margin-top: 9px; }
        .frame-note { display: none; }
    }
    @media (min-width: 480px) and (max-width: 680px) and (max-height: 460px) {
        .controls { grid-template-columns: minmax(0, 1fr) 190px; grid-template-rows: auto minmax(0, 1fr); column-gap: 24px; }
        .mode-toggle { grid-column: 1; }
        .controls-body { grid-column: 1; grid-row: 2; }
        .controls-footer { grid-column: 2; grid-row: 1 / -1; align-self: end; }
        .algorithm-options { gap: 8px; }
    }
    @media (prefers-reduced-motion: reduce) { .spinner { animation: none; } button, a, input { transition: none; } }
</style>
