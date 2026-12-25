<script>
    import { onMount, createEventDispatcher } from 'svelte';
    import { drawPoster, normalizePosterTrack, POSTER_SIZE } from '$lib/poster.js';

    export let track = null;
    export let className = '';
    export let revision = 0;
    export let algorithm = 'classic';
    export let variation = 0;
    export let motion = false;
    export let resumeState = null;

    const dispatch = createEventDispatcher();
    let canvas;
    let mounted = false;
    let renderFrame;
    let motionFrame;
    let renderSequence = 0;
    let downloadUrl = null;
    let renderer = null;
    let elapsed = 0;
    let lastRenderedSeconds = 0;
    let recordedRandomDraws = [];
    let previousTime = null;
    let lastPaint = 0;
    let inView = true;
    let pageVisible = true;
    let activeRevision = -1;

    $: description = track
        ? `${algorithm === 'pigment' ? 'Pigment' : algorithm === 'resonance' ? 'Resonance' : 'Classic'} abstract audio-feature poster for ${normalizePosterTrack(track).track_name} by ${normalizePosterTrack(track).artists}`
        : 'Your generated music poster will appear here';

    function releaseDownloadUrl() {
        if (!downloadUrl) return;
        const previousUrl = downloadUrl;
        downloadUrl = null;
        // Give a download already in progress time to acquire the blob.
        setTimeout(() => URL.revokeObjectURL(previousUrl), 1000);
    }

    function stopMotion() {
        cancelAnimationFrame(motionFrame);
        motionFrame = null;
        previousTime = null;
    }

    function canAnimate() {
        return mounted && renderer && renderer.animated !== false && motion && inView && pageVisible && !className.split(' ').includes('hidden');
    }

    function reportError(error, nextRevision) {
        stopMotion();
        renderer?.dispose();
        renderer = null;
        releaseDownloadUrl();
        dispatch('generationError', {
            revision: nextRevision,
            message: error instanceof Error ? error.message : 'The poster could not be rendered. Please try again.'
        });
    }

    function animate(timestamp) {
        motionFrame = null;
        if (!canAnimate()) return;
        if (previousTime !== null) elapsed += Math.min(timestamp - previousTime, 100) / 1000;
        previousTime = timestamp;
        if (timestamp - lastPaint >= 1000 / 24) {
            try {
                renderer.render(elapsed);
                lastRenderedSeconds = elapsed;
                lastPaint = timestamp;
            } catch (error) {
                reportError(error, activeRevision);
                return;
            }
        }
        motionFrame = requestAnimationFrame(animate);
    }

    function syncMotion() {
        if (!canAnimate()) stopMotion();
        else if (motionFrame == null) motionFrame = requestAnimationFrame(animate);
    }

    function pngBlob() {
        return new Promise((resolve, reject) => canvas.toBlob((blob) => {
            if (blob) resolve(blob);
            else reject(new Error('The PNG could not be created. Please try again.'));
        }, 'image/png'));
    }

    // Export the visible frame, including the exact pose when motion is paused.
    export function captureFrame() {
        if (!mounted || !track || activeRevision !== revision) return null;
        // Keep the native link click in the user's gesture. An asynchronous
        // synthetic click can be blocked by embedded browsers or download rules.
        const encoded = canvas.toDataURL('image/png').split(',')[1];
        if (!encoded) throw new Error('The PNG could not be created. Please try again.');
        const binary = atob(encoded);
        const bytes = new Uint8Array(binary.length);
        for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
        releaseDownloadUrl();
        downloadUrl = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
        return { url: downloadUrl, revision: activeRevision };
    }

    export function getRenderState() {
        if (!mounted || !track || activeRevision !== revision) return null;
        return { seconds: lastRenderedSeconds, classicRandom: [...recordedRandomDraws] };
    }

    function queueRender(nextTrack, nextRevision, nextAlgorithm, nextVariation, nextResumeState) {
        const restoredSeconds = Number.isFinite(nextResumeState?.seconds) && nextResumeState.seconds >= 0
            ? nextResumeState.seconds : 0;
        const restoredRandom = Array.isArray(nextResumeState?.classicRandom)
            ? [...nextResumeState.classicRandom] : [];
        const sequence = ++renderSequence;
        cancelAnimationFrame(renderFrame);
        stopMotion();
        renderer?.dispose();
        renderer = null;
        activeRevision = -1;
        elapsed = restoredSeconds;
        lastRenderedSeconds = restoredSeconds;
        recordedRandomDraws = [];
        lastPaint = 0;
        releaseDownloadUrl();

        if (!nextTrack) {
            canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
            return;
        }

        renderFrame = requestAnimationFrame(async () => {
            if (!mounted || sequence !== renderSequence) return;
            let nextRenderer = null;
            try {
                if (nextAlgorithm === 'resonance' || nextAlgorithm === 'pigment') {
                    const createRenderer = nextAlgorithm === 'pigment'
                        ? (await import('$lib/pigment.js')).createPigmentRenderer
                        : (await import('$lib/resonance.js')).createResonanceRenderer;
                    if (!mounted || sequence !== renderSequence) return;
                    nextRenderer = await createRenderer(canvas, nextTrack, { variation: nextVariation });
                    if (!mounted || sequence !== renderSequence) {
                        nextRenderer.dispose();
                        return;
                    }
                    renderer = nextRenderer;
                    renderer.render(elapsed);
                    lastRenderedSeconds = elapsed;
                } else {
                    drawPoster(canvas, nextTrack, () => {
                        const saved = restoredRandom[recordedRandomDraws.length];
                        const value = Number.isFinite(saved) && saved >= 0 && saved <= 1 ? saved : Math.random();
                        recordedRandomDraws.push(value);
                        return value;
                    });
                }
                const blob = await pngBlob();
                if (!mounted || sequence !== renderSequence) return;
                downloadUrl = URL.createObjectURL(blob);
                activeRevision = nextRevision;
                dispatch('generationComplete', {
                    revision: nextRevision,
                    downloadUrl,
                    score: nextRenderer?.score ?? null
                });
                syncMotion();
            } catch (error) {
                if (!mounted || sequence !== renderSequence) {
                    nextRenderer?.dispose();
                    return;
                }
                reportError(error, nextRevision);
            }
        });
    }

    onMount(() => {
        mounted = true;
        pageVisible = document.visibilityState !== 'hidden';
        const visibilityChanged = () => {
            pageVisible = document.visibilityState !== 'hidden';
            syncMotion();
        };
        document.addEventListener('visibilitychange', visibilityChanged);
        const observer = new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting;
            syncMotion();
        });
        observer.observe(canvas);
        return () => {
            mounted = false;
            renderSequence += 1;
            cancelAnimationFrame(renderFrame);
            stopMotion();
            observer.disconnect();
            document.removeEventListener('visibilitychange', visibilityChanged);
            renderer?.dispose();
            renderer = null;
            releaseDownloadUrl();
        };
    });

    $: if (mounted && canvas) queueRender(track, revision, algorithm, variation, resumeState);
    $: if (mounted && motion !== undefined && className !== undefined) syncMotion();
</script>

<div class="canvas-wrapper {className}" role="img" aria-label={description} aria-hidden={!track || className.split(' ').includes('hidden')}>
    <canvas bind:this={canvas} width={POSTER_SIZE} height={POSTER_SIZE} aria-hidden="true"></canvas>
</div>

<style>
    .canvas-wrapper { width: 100%; min-width: 0; aspect-ratio: 1; transition: opacity .2s ease-in-out; }
    canvas { display: block; width: 100%; height: auto; aspect-ratio: 1; }
    .canvas-wrapper.hidden { opacity: 0; pointer-events: none; }
    @media (prefers-reduced-motion: reduce) { .canvas-wrapper { transition: none; } }
</style>
