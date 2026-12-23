import type { RepoDetail } from "@/core/published";
import { duration, percent } from "@/lib/format";
import { BADGE_INFO, type BadgeMetric, type BadgeStyle, type CardTheme } from "./embed";

/** What a badge says: the words on each side, and whether the figure was measured. */
export interface BadgeText {
  label: string;
  value: string;
  measured: boolean;
}

const TEAL = "#0f766e";
const GREY = "#6b7280";

export const escapeXml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** The figure for one badge. Says "not enough data" instead of guessing. */
export function badgeText(detail: RepoDetail | null, metric: BadgeMetric): BadgeText {
  const label = BADGE_INFO[metric].label;
  if (!detail) return { label, value: "not indexed", measured: false };
  const { outsidePulls, pullFirstResponse, starter } = detail.metrics;
  if (metric === "issues") {
    return { label, value: String(starter.counts.available), measured: true };
  }
  if (metric === "reply") {
    const hours = pullFirstResponse.medianHours;
    if (hours !== null) return { label, value: duration(hours), measured: true };
    // Enough pull requests to judge, and most of them never got an answer.
    const value = pullFirstResponse.n >= 5 ? "mostly unanswered" : "not enough data";
    return { label, value, measured: false };
  }
  const rate = (metric === "merge" ? outsidePulls.cohort : outsidePulls.firstTimers)
    .mergeRate;
  return rate === null
    ? { label, value: "not enough data", measured: false }
    : { label, value: percent(rate), measured: true };
}

/** A label a maintainer chose: one short line of plain text, or nothing. */
export function cleanLabel(raw: string | null): string | null {
  const text = (raw ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text ? text.slice(0, 40) : null;
}

// Verdana advance widths in thousandths of the font size, as README badges are set in
// it. Anything not listed is taken as a wide letter so the text can never be clipped.
const WIDTHS: Record<string, number> = {
  " ": 352,
  "!": 394,
  "%": 1076,
  "-": 454,
  ".": 364,
  "/": 454,
  ":": 454,
  f: 352,
  i: 274,
  j: 344,
  l: 274,
  m: 973,
  r: 427,
  t: 394,
  w: 818,
  I: 421,
  J: 455,
  M: 843,
  W: 989,
};
const widthOfChar = (char: string) =>
  WIDTHS[char] ??
  (/[0-9]/.test(char) ? 636 : /[a-z]/.test(char) ? 610 : /[A-Z]/.test(char) ? 700 : 800);

/** Width of a line of text in pixels at the given font size. */
export function textWidth(text: string, size = 11): number {
  let total = 0;
  for (const char of text) total += widthOfChar(char);
  return (total * size) / 1000;
}

/** The three rising bars, drawn 12 pixels tall. */
function mark(x: number, y: number): string {
  return `<g transform="translate(${x} ${y}) scale(.6)" fill="#5eead4"><rect x="1" y="10" width="4.5" height="9" rx="1.2" opacity=".55"/><rect x="7.75" y="5" width="4.5" height="14" rx="1.2" opacity=".8"/><rect x="14.5" y="1" width="4.5" height="18" rx="1.2"/></g>`;
}

const FONT = "Verdana,Geneva,DejaVu Sans,sans-serif";

/** A README badge as SVG, in the shapes people already use beside their other badges. */
export function renderBadge(
  { label, value, measured }: BadgeText,
  { style = "flat", logo = true }: { style?: BadgeStyle; logo?: boolean } = {},
): string {
  const colour = measured ? TEAL : GREY;
  const title = `${escapeXml(label)}: ${escapeXml(value)}`;
  const head = (width: number, height: number) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" role="img" aria-label="${title}"><title>${title}</title>`;

  if (style === "for-the-badge") {
    const left = label.toUpperCase();
    const right = value.toUpperCase();
    // Ten pixel capitals with letter spacing; the value is bold, so a little wider.
    const leftText = Math.round(textWidth(left, 10) + left.length * 1.25);
    const rightText = Math.round(textWidth(right, 10) * 1.14 + right.length * 1.25);
    const lead = logo ? 28 : 12;
    const leftBox = lead + leftText + 12;
    const rightBox = rightText + 24;
    const total = leftBox + rightBox;
    return `${head(total, 28)}<g shape-rendering="crispEdges"><rect width="${leftBox}" height="28" fill="#24292f"/><rect x="${leftBox}" width="${rightBox}" height="28" fill="${colour}"/></g>${logo ? mark(9, 8) : ""}<g fill="#fff" font-family="${FONT}" font-size="10" text-rendering="geometricPrecision"><text x="${lead}" y="18" textLength="${leftText}" lengthAdjust="spacing">${escapeXml(left)}</text><text x="${leftBox + 12}" y="18" font-weight="bold" textLength="${rightText}" lengthAdjust="spacing">${escapeXml(right)}</text></g></svg>`;
  }

  const leftText = Math.round(textWidth(label));
  const rightText = Math.round(textWidth(value));
  const lead = logo ? 22 : 6;
  const leftBox = lead + leftText + 5;
  const rightBox = rightText + 11;
  const total = leftBox + rightBox;
  const square = style === "flat-square";
  const words = (text: string, x: number, width: number) =>
    (square
      ? ""
      : `<text aria-hidden="true" x="${x}" y="15" fill="#010101" fill-opacity=".3" textLength="${width}">${escapeXml(text)}</text>`) +
    `<text x="${x}" y="14" textLength="${width}">${escapeXml(text)}</text>`;
  const boxes = `<rect width="${leftBox}" height="20" fill="#24292f"/><rect x="${leftBox}" width="${rightBox}" height="20" fill="${colour}"/>`;
  const body = square
    ? `<g shape-rendering="crispEdges">${boxes}</g>`
    : `<linearGradient id="s" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient><clipPath id="r"><rect width="${total}" height="20" rx="3" fill="#fff"/></clipPath><g clip-path="url(#r)">${boxes}<rect width="${total}" height="20" fill="url(#s)"/></g>`;
  return `${head(total, 20)}${body}${logo ? mark(5, 4) : ""}<g fill="#fff" font-family="${FONT}" font-size="11" text-rendering="geometricPrecision">${words(label, lead, leftText)}${words(value, leftBox + 5, rightText)}</g></svg>`;
}

/** What shields.io needs to draw the same figure in its own styles. */
export function shieldsEndpoint({ label, value, measured }: BadgeText) {
  return {
    schemaVersion: 1,
    label,
    message: value,
    color: (measured ? TEAL : GREY).slice(1),
    cacheSeconds: 3600,
  };
}

const CARD_COLOURS: Record<
  CardTheme,
  { bg: string; edge: string; ink: string; soft: string; accent: string }
> = {
  dark: {
    bg: "#0d1117",
    edge: "#30363d",
    ink: "#e6edf3",
    soft: "#8b949e",
    accent: "#5eead4",
  },
  light: {
    bg: "#ffffff",
    edge: "#d0d7de",
    ink: "#1f2328",
    soft: "#656d76",
    accent: "#0f766e",
  },
};

const CARD_FONT = "-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif";

/** Cuts a long name so it never runs under the wordmark on the right. */
export function clip(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

/**
 * The three figures a newcomer asks about, as one card for a README. Colours follow
 * GitHub's own dark and light themes so it sits flat on the page.
 */
export function renderCard(
  id: string,
  detail: RepoDetail | null,
  theme: CardTheme = "dark",
): string {
  const c = CARD_COLOURS[theme];
  const name = escapeXml(clip(id, 32));
  const stats = (["reply", "merge", "issues"] as const).map((metric) =>
    badgeText(detail, metric),
  );
  const summary = detail
    ? stats.map((s) => `${s.label} ${s.value}`).join(", ")
    : "not measured yet";
  const title = `How ${escapeXml(id)} treats new contributors: ${escapeXml(summary)}`;
  const columns = stats
    .map((stat, i) => {
      const x = 22 + i * 136;
      const long = stat.value.length > 9;
      return `<text x="${x}" y="100" font-size="${long ? 13 : 24}" font-weight="700" fill="${stat.measured ? c.accent : c.soft}">${escapeXml(stat.value)}</text><text x="${x}" y="121" font-size="11.5" fill="${c.soft}">${escapeXml(stat.label)}</text>`;
    })
    .join("");
  const body = detail
    ? columns
    : `<text x="22" y="98" font-size="14" font-weight="600" fill="${c.ink}">Not measured yet</text><text x="22" y="119" font-size="11.5" fill="${c.soft}">Ask for it at contributable.vercel.app/badge</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="142" viewBox="0 0 440 142" role="img" aria-label="${title}"><title>${title}</title><rect x=".5" y=".5" width="439" height="141" rx="10" fill="${c.bg}" stroke="${c.edge}"/><g transform="translate(22 17) scale(.9)" fill="${c.accent}"><rect x="1" y="10" width="4.5" height="9" rx="1.2" opacity=".55"/><rect x="7.75" y="5" width="4.5" height="14" rx="1.2" opacity=".8"/><rect x="14.5" y="1" width="4.5" height="18" rx="1.2"/></g><g font-family="${CARD_FONT}"><text x="48" y="31" font-size="15" font-weight="600" fill="${c.ink}">${name}</text><text x="418" y="31" font-size="11" text-anchor="end" fill="${c.soft}">Contributable</text><text x="22" y="54" font-size="11.5" fill="${c.soft}">For new contributors, measured from public pull requests</text><line x1="22" y1="68" x2="418" y2="68" stroke="${c.edge}"/>${body}</g></svg>`;
}
