/** Where the code lives. Linked from the footer, the home page and the star buttons. */
export const REPO_URL = "https://github.com/gativarshney/contributable";

/**
 * The GoatCounter site code that keeps the long-run visitor totals, or nothing while it
 * is not set up. The count is private: nothing on the site shows it.
 */
const code = (process.env.NEXT_PUBLIC_GOATCOUNTER_CODE ?? "").trim();
export const GOATCOUNTER_CODE = /^[a-z0-9][a-z0-9-]{0,62}$/i.test(code) ? code : null;

/**
 * Visitors before GoatCounter started on 23 Dec 2026, from Vercel Web Analytics:
 * about 2,500 in the launch weeks (from 6 Oct), about 930 from 24 Oct to 22 Nov and
 * 708 from 23 Nov to 23 Dec. Add this to GoatCounter's total for the count since launch.
 */
export const VISITORS_BEFORE_COUNTER = 4_140;

/** The article on what the index shows. Linked from the About page. */
export const STORY_URL =
  "https://medium.com/@gativarshney/i-measured-how-open-source-projects-treat-newcomers-heres-what-i-found-2003428f1434";

/** "2026" in the first year, then "2026-2027" and so on, without anyone editing it. */
export function copyrightYears(now = new Date()): string {
  const year = now.getUTCFullYear();
  return year > 2026 ? `2026-${year}` : "2026";
}
