# How it works

## The layout

The app stays within the viewport as a fixed dashboard. The poster fits the
available width and height, with generation and download actions kept in place.
The search field stays fixed above one scrollable area for results, the selected
song, release details, and audio features. Dropdowns expand directly in that area
without nested cards or scrollbars. Poster style and generation stay fixed below.
Studio and Info share one persistent header; each page scrolls its content below
it, so the title and navigation stay in place. **Info** opens a scrollable `/info` guide with saved poster
examples and feature mappings for all three algorithms. Its three 1200 × 1200 WebP
images in `static/images/info/` are generated once and served as ordinary assets;
the guide does not load the renderer or generate artwork in the browser. Returning to the studio
keeps the song, style, edition, and Sandbox edits during that visit. Long search results and content on short screens scroll
inside their panel. At narrow widths, **Create** and **Poster** views replace the
stacked layout; generation opens the preview automatically. Dropdowns reset when
you select another song. The charcoal theme uses a
shared neutral palette, system typography, and open sections instead of nested
cards. It respects reduced motion and increased contrast preferences.

## Search

Search uses the checked-in `tracks.json` catalogue of 114,000 records, with
duplicate track IDs and repeated title/artist pairs removed when indexed. It is a static catalogue, not live
Spotify search, so newer or missing tracks may not be available. Search ignores
case and accents, accepts title and artist terms together, and returns up to 10
results. Queries longer than 120 characters return no results.

## The three styles

Choose **Resonance** (the default), **Classic**, or **Pigment** above Generate Poster. Switching
algorithms after generation redraws the same song. **New variation** changes the
edition without changing its audio values. Sandbox includes editable titles,
credits, and all six features; changes take effect when you generate again.

Resonance uses bundled p5.js Perlin noise to sculpt three families of layered
filaments: Organic bloom, Resonant orbit, and Folded current. The six catalogue
features remain the core of the composition:

| Feature | Visual mapping |
| --- | --- |
| Energy | Filament density and turbulence |
| Danceability | Rhythmic symmetry and repeating lobes |
| Acousticness | Organic folds and ribbon width |
| Valence | Palette warmth and color balance |
| Loudness | Sculpture scale and contrast |
| Tempo | Band frequency and slow motion rate |

The track ID (or Sandbox title/artist) and edition seed repeatable details, viewing
angles, and secondary colors. These artistic mappings do not analyze or play
audio. Classic preserves the original soft ellipse renderer and its mappings.

Pigment makes a still painting from irregular, overlapping brush gestures,
translucent washes, dry bristles, scratched pigment, and grainy paper. Its scattered
composition avoids mirrored shapes and repeating motifs. Only the song title and
artist appear on the painting, drawn with an uneven stroke alphabet; other scripts
use browser font fallback to preserve their characters and shaping.

| Feature | Pigment mapping |
| --- | --- |
| Energy | Number of paint strokes and agitation of their edges |
| Danceability | Direction and reach of brush gestures |
| Acousticness | Bleeding edges versus dry, scratchy bristles |
| Valence | Palette warmth and pigment color shifts |
| Loudness | Paint coverage and opacity |
| Tempo | Number and length of small, spontaneous marks |

Seeded p5.js noise varies brush pressure and rough edges. Track identity and edition
seed the asymmetric placement and lettering, while the six features control the
materials and marks. Pigment is rendered once and remains still, including when
motion is enabled for Resonance. Studio artwork is drawn procedurally without
premade painted images or backgrounds.

Resonance prepares geometry and texture once, then composites cached layers at
up to 24 fps. Motion pauses when the tab is hidden or the canvas is off screen;
reduced-motion preferences start it paused. Play/Pause motion controls the preview.
**Download PNG** captures the current frame at 1500 × 1500, including a paused
pose. The filename includes the algorithm and edition. There are no external
runtime scripts or fonts; p5.js is loaded from the app bundle only when Resonance
or Pigment is used in the studio. Info displays the saved examples with responsive,
lazy-loaded image elements.

## Extra song details

Selecting a search result calls `/api/tracks/{track_id}`. The server resolves that
ID from the included catalogue, then looks up a matching song through Apple's
public [iTunes Search API](https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/Searching.html).
No API key or login is needed. A compact summary shows the album cover, selected
song, artist, matched album, year, duration, and genre. Release date, content rating,
and track/disc position are available under **Release details**; the original audio
features are under **Audio features**. Both expand in the same scrollable song area. The poster
keeps using the original catalogue's audio features.

Matches require the title and artist and avoid substituting covers, live versions,
or remixes. The selected album is preferred; a different album edition is labelled.
The lookup uses the US store, so some songs or editions may be unavailable. A
missing match or provider error does not prevent poster generation. The cover and
nearby **Get it on iTunes Store** badge open the matched song in a new tab.

Artwork uses the provider's returned image URL and preserves the full image
without cropping. Missing artwork or a failed image load shows a record placeholder;
the song details and poster controls remain available. If the store badge cannot
load, the cover is also hidden and a plain **View on iTunes** link remains.
Cover images appear only in the song summary, never in exported generative posters.
The app does not load audio previews.

Apple's [Search API terms](https://performance-partners.apple.com/search-api)
require a nearby approved store badge when displaying its artwork. The unmodified
English SVG at `static/itunes-badge.svg` comes from Apple's official
[iTunes Store badge archive](https://www.apple.com/105/media/us/ipoditunes/itunes/2018/3a5387c5_1ebd_4993_9633_ff7264dc27bf/itunes-store-badges/us_uk.zip),
linked by its [identity guidelines](https://marketing.services.apple/itunes-identity-guidelines).

Metadata requests have a 6.5-second upstream timeout, coalesce concurrent lookups,
and cache matches for six hours and misses for ten minutes. A bounded per-instance
cache and a 20-requests-per-minute per-instance budget reduce provider traffic;
public responses also permit CDN caching. Large deployments should use a shared
rate limiter to enforce a budget across multiple server instances. Failed lookups
are not cached, and users can retry them.

## The saved examples

These three WebP images are generated once and served as ordinary assets on
`/info`. Browsing, scrolling, and refreshing Info must never regenerate them.
The Studio continues to render new posters from song data.

All examples use the same catalogue record:

```json
{
  "track_id": "4LRPiXqCikLlN15c3yImP7",
  "artists": "Harry Styles",
  "track_name": "As It Was",
  "danceability": 0.52,
  "energy": 0.731,
  "loudness": -5.338,
  "acousticness": 0.342,
  "valence": 0.662,
  "tempo": 173.93
}
```

Generated from the existing `drawPoster`, `createResonanceRenderer`, and
`createPigmentRenderer` functions. Resonance and Pigment use variation 0;
Resonance is captured at time 0. Classic uses an LCG with seed 20260908,
`seed = (1664525 * seed + 1013904223) mod 2^32`, returning `seed / 2^32`.

Each 1500×1500 renderer output was scaled to 1200×1200 with high-quality canvas
image smoothing and encoded as WebP at quality 0.94. To deliberately update an
example after changing an algorithm, rerender it with these settings and replace
the corresponding asset. There is no generation step in the site build or page.
