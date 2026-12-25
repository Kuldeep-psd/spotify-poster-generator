import tracks from '../../../tracks.json';
import { createSearchIndex, searchTracks } from './search.js';

// Vite bundles this import into the server build; it does not depend on the
// process working directory or send the full catalogue to the browser.
const index = createSearchIndex(tracks);
const tracksById = new Map(index.map(({ track }) => [track.track_id, track]));

export function searchCatalogue(query) {
    return searchTracks(index, query);
}

export function findCatalogueTrack(id) {
    return tracksById.get(id) ?? null;
}
