# Spotify Poster Generator

**Turn a song into a poster.** Pick a track, and how loud, fast, acoustic or danceable it is decides what gets drawn.

### [Make one →](https://spotifypostergen.vercel.app)

![The studio, with a song chosen on the left and its finished poster on the right](docs/studio.webp)

One song, three styles:

| Resonance | Pigment | Classic |
| --- | --- | --- |
| ![Fine coloured filaments folded into a sculpture](static/images/info/as-it-was-resonance.webp) | ![Rough, vivid brushstrokes on grainy paper with hand-drawn lettering](static/images/info/as-it-was-pigment.webp) | ![Soft blurred ellipses around a circle](static/images/info/as-it-was-classic.webp) |
| Hundreds of fine lines, slowly moving | Uneven brushstrokes on rough paper | Soft shapes around a circle |

- **Search 114,000 track records** by title or artist. No Spotify account needed.
- **Make up your own.** Sandbox lets you set all six values, the title and the artist by hand.
- **Try another variation.** The same song gives a new composition each time you ask.
- **Keep it.** Download a 1500 × 1500 PNG.

## Run it

Needs Node 22.12 or a later version of Node 22. No keys or accounts.

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm test` | Checks search, song details and all three styles |
| `npm run build` | Builds the site, ready for Vercel |

## How it works

Every track comes with six numbers. Each style reads them in its own way. This is Pigment:

| The song's | changes the painting's |
| --- | --- |
| Energy | number of strokes, and how rough their edges are |
| Danceability | direction and reach of each gesture |
| Acousticness | bleeding edges or dry bristles |
| Mood (valence) | warmth of the colours |
| Loudness | how much of the paper is covered |
| Tempo | number and length of the small marks |

The posters are drawn in the browser on a canvas, with [p5.js](https://p5js.org) for the noise. The app is built with [SvelteKit](https://svelte.dev). It doesn't listen to or play any music.

[How each style is drawn, and how search and song details work](docs/how-it-works.md)

## Where things are

| Path | |
| --- | --- |
| `src/lib/resonance.js`, `pigment.js`, `poster.js` | The three styles |
| `src/lib/server/` | Search, and looking up covers and release details |
| `src/routes/` | The studio and the Info page |
| `tracks.json` | The song list |

## Credits

The songs and their numbers come from the [Spotify Tracks Dataset](https://huggingface.co/datasets/maharshipandya/spotify-tracks-dataset) by Maharshi Pandya, shared under a BSD licence. It is a fixed list, so newer songs may be missing. Album covers and release details come from Apple's iTunes Search API.

This is an independent project. It isn't made or endorsed by Spotify or Apple.

## Licence

[MIT](LICENSE) for the code. The song data, album covers and the iTunes badge belong to their owners and keep their own terms.

Made by [Kuldeep Singh](https://kuldes.com).
