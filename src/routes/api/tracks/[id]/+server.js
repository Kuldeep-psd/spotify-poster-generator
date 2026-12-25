import { json } from '@sveltejs/kit';
import { findCatalogueTrack } from '$lib/server/catalogue.js';
import { getSongMetadata, isValidTrackId } from '$lib/server/song-metadata.js';

/** @type {import('./$types').RequestHandler} */
export async function GET({ params }) {
    if (!isValidTrackId(params.id)) {
        return json({ status: 'invalid', message: 'Select a valid song from the catalogue.' }, {
            status: 400, headers: { 'Cache-Control': 'no-store' }
        });
    }
    const track = findCatalogueTrack(params.id);
    if (!track) {
        return json({ status: 'not_found', message: 'This song is not in the catalogue.' }, {
            status: 404, headers: { 'Cache-Control': 'no-store' }
        });
    }

    try {
        const result = await getSongMetadata(track);
        const seconds = result.status === 'matched' ? 21600 : 600;
        return json(result, {
            headers: {
                'Cache-Control': `public, max-age=0, s-maxage=${seconds}`,
                'X-Metadata-Source': 'Apple iTunes'
            }
        });
    } catch {
        return json({
            status: 'unavailable',
            message: 'Extra song details are temporarily unavailable. Please try again shortly.'
        }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
}
