/**
 * What a maintainer needs to put a badge in a README: which badges exist, where each
 * image lives and the line to paste. Shared by the badge page and the repo page.
 */

export const BADGE_SITE = "https://contributable.vercel.app";

export const BADGE_METRICS = ["reply", "merge", "first-timers", "issues"] as const;
export type BadgeMetric = (typeof BADGE_METRICS)[number];

export const BADGE_STYLES = ["flat", "flat-square", "for-the-badge"] as const;
export type BadgeStyle = (typeof BADGE_STYLES)[number];

export const CARD_THEMES = ["dark", "light"] as const;
export type CardTheme = (typeof CARD_THEMES)[number];

export const SNIPPET_FORMATS = ["markdown", "html", "rst", "asciidoc"] as const;
export type SnippetFormat = (typeof SNIPPET_FORMATS)[number];

/** The words on the left of each badge, and what the figure counts. */
export const BADGE_INFO: Record<
  BadgeMetric,
  { label: string; alt: string; counts: string }
> = {
  reply: {
    label: "first reply",
    alt: "First reply",
    counts:
      "The usual wait before a person, not a bot, first answers a pull request from outside the team.",
  },
  merge: {
    label: "outside PRs merged",
    alt: "Outside PRs merged",
    counts: "Of the outside pull requests that were decided, the share that was merged.",
  },
  "first-timers": {
    label: "first-timer PRs merged",
    alt: "First-timer PRs merged",
    counts: "The same share, counting only people sending their first pull request here.",
  },
  issues: {
    label: "free first issues",
    alt: "Free first issues",
    counts: "Open beginner issues that nobody has claimed and that have not gone stale.",
  },
};

export function isBadgeMetric(value: string | null | undefined): value is BadgeMetric {
  return (BADGE_METRICS as readonly string[]).includes(value ?? "");
}

export function isBadgeStyle(value: string | null | undefined): value is BadgeStyle {
  return (BADGE_STYLES as readonly string[]).includes(value ?? "");
}

/** Path of a badge image. The defaults (reply, flat) are left out of the address. */
export function badgePath(
  id: string,
  metric: BadgeMetric,
  style: BadgeStyle = "flat",
): string {
  const query = new URLSearchParams();
  if (metric !== "reply") query.set("metric", metric);
  if (style !== "flat") query.set("style", style);
  const tail = query.toString();
  return `/badge/${id}${tail ? `?${tail}` : ""}`;
}

export function cardPath(id: string, theme: CardTheme = "dark"): string {
  return `/badge/${id}/card${theme === "light" ? "?theme=light" : ""}`;
}

/** The address shields.io reads when a maintainer wants its styling instead of ours. */
export function shieldsUrl(id: string, metric: BadgeMetric): string {
  return `https://img.shields.io/endpoint?url=${BADGE_SITE}/badge/${id}/${metric}.json`;
}

export interface Embed {
  alt: string;
  /** Absolute address of the image. */
  image: string;
  /** Where a click on the image goes. */
  link: string;
}

const attr = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** One linked image in the chosen markup. */
export function embed(format: SnippetFormat, { alt, image, link }: Embed): string {
  switch (format) {
    case "html":
      return `<a href="${attr(link)}"><img src="${attr(image)}" alt="${attr(alt)}"></a>`;
    case "rst":
      return `.. image:: ${image}\n   :alt: ${alt}\n   :target: ${link}`;
    case "asciidoc":
      return `image:${image}[${alt},link=${link}]`;
    default:
      return `[![${alt}](${image})](${link})`;
  }
}

/** Several badges as they sit in a README: on one line where the markup allows it. */
export function embedRow(format: SnippetFormat, items: Embed[]): string {
  return items
    .map((item) => embed(format, item))
    .join(format === "rst" ? "\n\n" : format === "html" ? "\n" : " ");
}

/**
 * The stats card that follows the reader's GitHub theme. GitHub's Markdown takes this
 * HTML as it is, so it serves both the Markdown and the HTML choice.
 */
export function cardAuto(id: string): string {
  const link = `${BADGE_SITE}/repo/${id}`;
  const dark = `${BADGE_SITE}${cardPath(id, "dark")}`;
  const light = `${BADGE_SITE}${cardPath(id, "light")}`;
  return [
    `<a href="${link}">`,
    `  <picture>`,
    `    <source media="(prefers-color-scheme: dark)" srcset="${dark}">`,
    `    <img src="${light}" alt="How ${attr(id)} treats new contributors">`,
    `  </picture>`,
    `</a>`,
  ].join("\n");
}
