/**
 * Start a detached p5 instance for seeded noise and other generative primitives.
 * Import and setup are bounded so a stalled engine cannot leave the UI waiting.
 * The caller owns cleanup: call p.remove(), then host.remove() when finished.
 * Artwork layers should use native canvases, not p5.Graphics (its renderer has
 * a disposal bug in p5 1.11.13).
 */
export async function createP5Engine(document) {
    let importTimer;
    const imported = await Promise.race([
        import('p5'),
        new Promise((_, reject) => {
            importTimer = setTimeout(() => reject(new Error('The generative art engine took too long to load. Please try again.')), 15000);
        }),
    ]).finally(() => clearTimeout(importTimer));
    const P5 = imported.default;
    const host = document.createElement('div');
    // A detached host owns p5's tiny engine canvas. It never owns the Svelte canvas.
    let instance;
    let setupTimer;
    let settled = false;
    try {
        return await new Promise((resolve, reject) => {
            const fail = (error) => {
                if (settled) return;
                settled = true;
                clearTimeout(setupTimer);
                instance?.remove();
                host.remove();
                reject(error);
            };
            setupTimer = setTimeout(() => fail(new Error('The generative art engine could not start. Please try again.')), 10000);
            instance = new P5((p) => {
                p.setup = () => {
                    if (settled) {
                        p.remove();
                        return;
                    }
                    try {
                        p.pixelDensity(1);
                        p.createCanvas(1, 1);
                        p.noLoop();
                        settled = true;
                        clearTimeout(setupTimer);
                        resolve({ p, host });
                    } catch (error) {
                        p.remove();
                        fail(error);
                    }
                };
                p.draw = () => {};
            }, host);
        });
    } catch (error) {
        clearTimeout(setupTimer);
        instance?.remove();
        host.remove();
        throw error;
    }
}
