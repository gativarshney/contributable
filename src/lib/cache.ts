/**
 * How long each layer keeps a copy. The index is rebuilt four times a day, and every
 * render saved is function time the free plan does not spend. The layers add up: a new
 * snapshot reaches a statically built page within about two hours, and a page or API
 * answer rendered per address within about four.
 *
 * This file has no imports so that next.config.ts can read it too.
 */

/** How long a server keeps a fetched data file before asking for a newer one. */
export const DATA_SECONDS = 3_600;

/**
 * How long a running server reuses the index it already parsed without reading it
 * again. Reading it back from the fetch cache means decoding over a megabyte on every
 * request.
 */
export const MEMORY_SECONDS = 300;

/** The sweep's own report is small and people open it to see what just happened. */
export const STATUS_SECONDS = 300;

/** How long the CDN serves a page or API answer without calling the server. */
export const CDN_SECONDS = 10_800;

/** After that, the CDN may serve the old copy once more while it fetches a new one. */
export const STALE_SECONDS = 86_400;

/** Cache-Control for public answers that only change when the index does. */
export const CDN_CACHE = `public, s-maxage=${CDN_SECONDS}, stale-while-revalidate=${STALE_SECONDS}`;

/** Cache-Control for the sweep's status and "not in the index", which stay close to live. */
export const STATUS_CACHE = `public, s-maxage=${STATUS_SECONDS}, stale-while-revalidate=${STALE_SECONDS}`;
