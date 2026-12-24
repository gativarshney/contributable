import { CDN_CACHE, STATUS_CACHE } from "@/lib/cache";

/** Shared headers for the public, read-only API: open to any origin, cached at the edge. */
export const API_HEADERS = {
  "access-control-allow-origin": "*",
  "cache-control": CDN_CACHE,
};

/**
 * The same, for answers that can change at any moment: the sweep's status, and "not in
 * the index", which stops being true the hour a repository is added.
 */
export const BRIEF_HEADERS = {
  ...API_HEADERS,
  "cache-control": STATUS_CACHE,
};

export const ATTRIBUTION = {
  source: "https://contributable.vercel.app",
  licence: "CC BY 4.0",
  methodology: "https://contributable.vercel.app/methodology",
};
