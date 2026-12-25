<script>
    let infoScroller;
    export const snapshot = {
        capture: () => infoScroller?.scrollTop ?? 0,
        restore: (scrollTop) => { if (infoScroller) infoScroller.scrollTop = scrollTop; }
    };

    const algorithms = [
        {
            id: 'resonance', number: '01', name: 'Resonance',
            imageAlt: 'Resonance poster for As It Was by Harry Styles, with fine colored filaments forming a folded sculpture.',
            character: 'Sculpted lines. Living color.',
            description: 'Hundreds of fine filaments become a dimensional sculpture. Seeded noise loosens the geometry into folds, ribbons, and delicate bands of color. The result has structure, with enough irregularity to feel alive.',
            detail: 'Acoustic tracks lean toward an organic bloom. More danceable tracks form an orbit; the rest become a folded current. Each family keeps responding to all six features.',
            mappings: [
                ['Energy', 'More filaments and stronger turbulence.'],
                ['Danceability', 'Repeating lobes and rhythmic symmetry.'],
                ['Acousticness', 'Organic folds and wider ribbons.'],
                ['Valence', 'Palette warmth and color balance.'],
                ['Loudness', 'Sculpture size and filament contrast.'],
                ['Tempo', 'Fine band frequency and the pace of motion.']
            ]
        },
        {
            id: 'pigment', number: '02', name: 'Pigment',
            imageAlt: 'Pigment poster for As It Was by Harry Styles, with vivid irregular brushstrokes on grainy paper and hand-drawn lettering.',
            character: 'Loose hands. Wild color.',
            description: 'A rough painting built from uneven gestures: translucent washes, dry bristles, scraped pigment, and flecks of color on grainy paper. Scattered marks keep the composition asymmetric and spontaneous.',
            detail: 'Noise varies the pressure along each stroke. The title and artist are drawn with an uneven, crayon-like alphabet; other scripts use font fallback to preserve their characters. The painting stays still.',
            mappings: [
                ['Energy', 'More paint strokes and rougher edges.'],
                ['Danceability', 'The direction and reach of each gesture.'],
                ['Acousticness', 'Bleeding edges versus dry, scratchy bristles.'],
                ['Valence', 'Palette warmth and subtle pigment shifts.'],
                ['Loudness', 'Paint coverage and opacity.'],
                ['Tempo', 'The number and length of small marks.']
            ]
        },
        {
            id: 'classic', number: '03', name: 'Classic',
            imageAlt: 'Classic poster for As It Was by Harry Styles, with soft blurred ellipses around a central circle.',
            character: 'A softer first impression.',
            description: 'The original study in blurred ellipses. Layers of color gather around a central circle, making a soft, spare composition from a small set of geometric rules.',
            detail: 'Every feature has a direct role in the shapes. A little randomness in the layer colors gives each generation a different atmosphere.',
            mappings: [
                ['Energy', 'The direction of the shapes around the center.'],
                ['Danceability', 'How far the shapes drift from the center.'],
                ['Acousticness', 'The width of the ellipses.'],
                ['Valence', 'Hue, saturation, and brightness.'],
                ['Loudness', 'The size of the central circle.'],
                ['Tempo', 'The number of overlapping layers.']
            ]
        }
    ];

</script>

<svelte:head>
    <title>Info · Spotify Poster Generator</title>
    <meta name="description" content="See how Classic, Resonance, and Pigment turn six song audio features into generative posters." />
</svelte:head>

<!-- svelte-ignore a11y_no_noninteractive_tabindex (This scrollable main region needs focus so keyboard users can scroll it.) -->
<main class="info-page" bind:this={infoScroller} tabindex="0" aria-label="About the poster algorithms">
    <div id="info-content">
        <section class="introduction" aria-labelledby="page-title">
            <p class="eyebrow">Behind the posters</p>
            <h1 id="page-title">Music, given<br />another form.</h1>
            <p class="lead">One song. Six audio features. Three ways to see it.</p>
            <p class="intro-note">Each algorithm interprets the same musical data in its own visual language. From quiet geometry to flowing sculptures to rough paint, the song stays at the heart of the composition.</p>
            <nav class="chapter-links" aria-label="On this page">
                {#each algorithms as algorithm}
                    <a href="#{algorithm.id}"><span>{algorithm.number}</span>{algorithm.name}<span class="arrow" aria-hidden="true">↘</span></a>
                {/each}
            </nav>
        </section>

        <div class="comparison-note">
            <p>Three interpretations of <strong>As It Was</strong> by Harry Styles.</p>
            <span>Saved examples, each made from the same song data.</span>
        </div>

        {#each algorithms as algorithm}
            <section class="algorithm-chapter" id={algorithm.id} aria-labelledby="{algorithm.id}-title">
                <div class="chapter-heading">
                    <span class="chapter-number" aria-hidden="true">{algorithm.number}</span>
                    <div>
                        <h2 id="{algorithm.id}-title">{algorithm.name}</h2>
                        <p>{algorithm.character}</p>
                    </div>
                </div>

                <div class="chapter-body">
                    <figure>
                        <img
                            class="preview"
                            src="/images/info/as-it-was-{algorithm.id}.webp"
                            alt={algorithm.imageAlt}
                            width="1200"
                            height="1200"
                            loading="lazy"
                            decoding="async"
                        />
                        <figcaption><span>As It Was · Harry Styles</span><span>{algorithm.id === 'resonance' ? 'Still frame' : 'Still artwork'}</span></figcaption>
                    </figure>

                    <div class="explanation">
                        <p class="description">{algorithm.description}</p>
                        <p class="detail">{algorithm.detail}</p>
                        <h3>From sound to shape</h3>
                        <dl class="feature-map">
                            {#each algorithm.mappings as [feature, mapping]}
                                <div><dt>{feature}</dt><dd>{mapping}</dd></div>
                            {/each}
                        </dl>
                    </div>
                </div>
            </section>
        {/each}

        <section class="notes" aria-labelledby="details-title">
            <div class="notes-heading">
                <p class="eyebrow">A few details</p>
                <h2 id="details-title">The data. <br />The drawing. <br />The finishing touch.</h2>
            </div>
            <div class="notes-copy">
                <article>
                    <h3>Music data, honestly used.</h3>
                    <p>Search uses the included catalogue of 114,000 records and their stored Spotify audio features. It isn’t a live Spotify search, so some songs may be missing. The six values guide the art; the app doesn’t listen to or analyse a recording.</p>
                    <p>Album artwork and release details come from Apple’s iTunes Search API when a matching song is available. They enrich the song summary and don’t change the poster’s audio features. Album covers stay outside the exported art.</p>
                </article>
                <article>
                    <h3>A new variation, the same song.</h3>
                    <p>In Resonance and Pigment, the song identity and edition number seed the fine details and composition. The same song and edition reproduce the same artwork. New variation changes that seed while keeping the audio values intact. Classic uses fresh color variation each time.</p>
                </article>
                <article>
                    <h3>Made with code.</h3>
                    <p>In the studio, Resonance and Pigment use p5.js noise to build organic variation. The renderer draws every line, stroke, texture, and grain of paper. The examples on this page were generated once and saved as images, so they stay the same on every visit.</p>
                    <a class="text-link" href="https://p5js.org/reference/p5/noise/" target="_blank" rel="noreferrer">Explore p5.js noise <span aria-hidden="true">↗</span></a>
                </article>
                <article>
                    <h3>A little motion. A frame to keep.</h3>
                    <p>Resonance can move gently in the studio. Tempo influences the pace; it isn’t playback or beat sync. Pause it whenever you like. Motion stops off screen and starts paused if your device prefers reduced motion. Classic and Pigment stay still.</p>
                    <p>Download PNG captures the current artwork at 1500 × 1500 pixels, including the exact frame of a paused Resonance poster.</p>
                </article>
            </div>
        </section>

        <footer>
            <a class="back-link" href="/">Back to the studio <span aria-hidden="true">↗</span></a>
            <p>iTunes Store is a trademark of Apple Inc., registered in the U.S. and other countries.</p>
        </footer>
    </div>
</main>

<style>
    .info-page { width: 100%; height: 100%; min-height: 0; overflow-y: auto; overscroll-behavior: contain; background: var(--bg); color: var(--text); }
    .info-page:focus-visible { outline: 2px solid var(--focus); outline-offset: -2px; }
    a { color: inherit; text-decoration: none; }
    a:focus-visible { outline: 2px solid var(--focus); outline-offset: 5px; border-radius: 3px; }
    #info-content { max-width: 68.75rem; margin-inline: auto; padding-inline: clamp(1.5rem, 5vw, 3.5rem); }
    .introduction { padding-top: clamp(4rem, 9vw, 7rem); }
    .eyebrow { margin: 0 0 1.25rem; font-size: .8125rem; font-weight: 500; color: var(--text-secondary); }
    h1 { margin: 0; font-size: clamp(2.75rem, 7vw, 4.5rem); font-weight: 550; line-height: 1.04; letter-spacing: -.06em; }
    .lead { margin: 2rem 0 .875rem; color: var(--text); font-size: clamp(1.0625rem, 2.5vw, 1.375rem); letter-spacing: -.02em; line-height: 1.5; }
    .intro-note { max-width: 37rem; margin: 0; color: var(--text-secondary); font-size: 1rem; line-height: 1.75; }
    .chapter-links { display: flex; flex-wrap: wrap; gap: .5rem 2.5rem; margin-top: 2.5rem; }
    .chapter-links a { display: inline-flex; align-items: center; gap: .65rem; min-height: 2.75rem; font-size: .875rem; }
    .chapter-links a > span:first-child { color: var(--text-muted); font-size: .75rem; font-variant-numeric: tabular-nums; }
    .arrow { color: var(--text-secondary); margin-left: .25rem; transition: transform 160ms ease; }
    .chapter-links a:hover .arrow { transform: translate(2px, 2px); }
    .comparison-note { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .5rem 1.5rem; margin-top: 4.5rem; padding-bottom: 1.25rem; font-size: .8125rem; line-height: 1.5; color: var(--text-muted); }
    .comparison-note p { margin: 0; }
    .comparison-note strong { color: var(--text-secondary); font-weight: 500; }
    .algorithm-chapter { border-top: 1px solid var(--line); padding-block: 3rem 4.5rem; scroll-margin-top: 2rem; }
    .chapter-heading { display: flex; align-items: baseline; gap: 1.5rem; margin-bottom: 2.25rem; }
    .chapter-number { font-size: .875rem; color: var(--text-muted); font-variant-numeric: tabular-nums; }
    h2 { margin: 0; font-size: clamp(2rem, 3.8vw, 2.75rem); line-height: 1.1; font-weight: 500; letter-spacing: -.045em; }
    .chapter-heading p { margin: .625rem 0 0; color: var(--text-secondary); font-size: .9375rem; }
    .chapter-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(2rem, 5vw, 4rem); align-items: start; }
    figure { margin: 0; min-width: 0; }
    .preview { display: block; aspect-ratio: 1; width: 100%; height: auto; background: var(--surface); }
    figcaption { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .375rem .75rem; margin-top: 1rem; color: var(--text-muted); font-size: .75rem; line-height: 1.5; }
    .description { margin: -.25rem 0 1rem; font-size: .9375rem; line-height: 1.7; color: var(--text); }
    .detail { margin: 0 0 2rem; font-size: .875rem; line-height: 1.7; color: var(--text-secondary); }
    h3 { margin: 0; font-size: .875rem; font-weight: 600; letter-spacing: -.015em; line-height: 1.5; }
    .feature-map { margin: 1rem 0 0; }
    .feature-map > div { display: grid; grid-template-columns: 6.125rem minmax(0, 1fr); gap: .75rem; padding-block: .625rem; border-top: 1px solid var(--line); font-size: .8125rem; line-height: 1.6; }
    dt { color: var(--text); }
    dd { margin: 0; color: var(--text-secondary); }
    .notes { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; gap: clamp(2rem, 5vw, 4rem); border-top: 1px solid var(--line); padding-top: 4rem; }
    .notes-heading h2 { font-size: clamp(1.875rem, 3.5vw, 2.5rem); line-height: 1.25; }
    .notes-copy article + article { margin-top: 2.5rem; }
    .notes-copy h3 { font-size: 1rem; font-weight: 500; }
    .notes-copy p { margin: .875rem 0 0; font-size: .875rem; line-height: 1.8; color: var(--text-secondary); }
    .text-link { display: inline-flex; align-items: center; min-height: 2.75rem; gap: .5rem; font-size: .8125rem; text-decoration: underline; text-decoration-color: var(--control); text-underline-offset: .25rem; }
    a:hover { color: var(--text); }
    footer { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1.5rem 3rem; margin-top: 5rem; padding-block: 2rem; border-top: 1px solid var(--line); }
    .back-link { display: inline-flex; align-items: center; justify-content: space-between; gap: 1.5rem; min-height: 2.75rem; font-size: .9375rem; }
    footer p { max-width: 22rem; margin: 0; font-size: .75rem; line-height: 1.6; color: var(--text-muted); }
    @media (max-width: 760px) {
        .chapter-body, .notes { grid-template-columns: minmax(0, 1fr); gap: 2rem; }
        figure { width: min(100%, 32rem); }
        .algorithm-chapter { padding-block: 2rem 3.5rem; }
        .chapter-heading { gap: 1rem; margin-bottom: 1.75rem; }
        .comparison-note { margin-top: 3.5rem; }
        .description, .detail, .notes-copy p { font-size: .9375rem; }
        .notes { padding-top: 3rem; }
        .notes-heading h2 br { display: none; }
        .notes-heading h2 { max-width: 23rem; }
        footer { margin-top: 3rem; }
    }
    @media (prefers-reduced-motion: reduce) { .arrow { transition: none; } }
</style>
