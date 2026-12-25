# Fixed Info examples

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
