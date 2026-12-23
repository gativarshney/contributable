import { describe, expect, it } from "vitest";
import type { RepoDetail } from "@/core/published";
import {
  badgePath,
  cardAuto,
  cardPath,
  embed,
  embedRow,
  isBadgeMetric,
  shieldsUrl,
} from "./embed";
import {
  badgeText,
  cleanLabel,
  clip,
  renderBadge,
  renderCard,
  shieldsEndpoint,
  textWidth,
} from "./render";

/** Only the fields a badge reads. */
function detail(over: {
  medianHours?: number | null;
  replies?: number;
  mergeRate?: number | null;
  firstRate?: number | null;
  available?: number;
}): RepoDetail {
  return {
    owner: "acme",
    name: "widgets",
    metrics: {
      pullFirstResponse: {
        medianHours: over.medianHours === undefined ? 5 : over.medianHours,
        n: over.replies ?? 40,
      },
      outsidePulls: {
        cohort: { mergeRate: over.mergeRate === undefined ? 0.82 : over.mergeRate },
        firstTimers: { mergeRate: over.firstRate === undefined ? 0.5 : over.firstRate },
      },
      starter: { counts: { available: over.available ?? 4 } },
    },
  } as unknown as RepoDetail;
}

describe("badgeText", () => {
  it("reads each figure", () => {
    const repo = detail({});
    expect(badgeText(repo, "reply")).toEqual({
      label: "first reply",
      value: "5 h",
      measured: true,
    });
    expect(badgeText(repo, "merge").value).toBe("82%");
    expect(badgeText(repo, "first-timers").value).toBe("50%");
    expect(badgeText(repo, "issues").value).toBe("4");
  });

  it("says so when a repository is not in the index", () => {
    expect(badgeText(null, "merge")).toMatchObject({
      value: "not indexed",
      measured: false,
    });
  });

  it("does not guess from a small sample", () => {
    const repo = detail({ medianHours: null, replies: 2, mergeRate: null });
    expect(badgeText(repo, "reply").value).toBe("not enough data");
    expect(badgeText(repo, "merge")).toMatchObject({
      value: "not enough data",
      measured: false,
    });
  });

  it("names a project whose pull requests mostly wait unanswered", () => {
    const repo = detail({ medianHours: null, replies: 30 });
    expect(badgeText(repo, "reply")).toMatchObject({
      value: "mostly unanswered",
      measured: false,
    });
  });

  it("counts zero free issues as a real figure", () => {
    expect(badgeText(detail({ available: 0 }), "issues")).toMatchObject({
      value: "0",
      measured: true,
    });
  });
});

describe("renderBadge", () => {
  const text = { label: "first reply", value: "5 h", measured: true };
  const widthOf = (svg: string) => Number(/width="(\d+)"/.exec(svg)![1]);

  it("draws each shape at its own height", () => {
    expect(renderBadge(text)).toContain('height="20"');
    expect(renderBadge(text, { style: "flat-square" })).toContain("crispEdges");
    const large = renderBadge(text, { style: "for-the-badge" });
    expect(large).toContain('height="28"');
    expect(large).toContain("FIRST REPLY");
  });

  it("is narrower without the mark", () => {
    expect(widthOf(renderBadge(text, { logo: false }))).toBeLessThan(
      widthOf(renderBadge(text)),
    );
  });

  it("gives longer words more room", () => {
    const long = { ...text, value: "mostly unanswered" };
    expect(widthOf(renderBadge(long))).toBeGreaterThan(widthOf(renderBadge(text)));
  });

  it("is grey when nothing was measured", () => {
    expect(renderBadge({ ...text, measured: false })).toContain("#6b7280");
    expect(renderBadge(text)).toContain("#0f766e");
  });

  it("escapes a label so it cannot add markup", () => {
    const svg = renderBadge({ ...text, label: '<script>"&' });
    expect(svg).not.toContain("<script>");
    expect(svg).toContain("&lt;script&gt;&quot;&amp;");
  });
});

describe("cleanLabel", () => {
  it("keeps one short line of text", () => {
    expect(cleanLabel("  replies\n in  ")).toBe("replies in");
    expect(cleanLabel("x".repeat(90))).toHaveLength(40);
  });

  it("is nothing when empty", () => {
    expect(cleanLabel(null)).toBeNull();
    expect(cleanLabel("   ")).toBeNull();
  });
});

describe("textWidth", () => {
  it("knows narrow letters from wide ones", () => {
    expect(textWidth("ill")).toBeLessThan(textWidth("mmm"));
    expect(textWidth("82%")).toBeGreaterThan(textWidth("82"));
  });
});

describe("renderCard", () => {
  it("shows the three figures", () => {
    const svg = renderCard("acme/widgets", detail({}), "dark");
    for (const part of ["acme/widgets", "5 h", "82%", "free first issues", "#0d1117"]) {
      expect(svg).toContain(part);
    }
  });

  it("has a light version", () => {
    expect(renderCard("acme/widgets", detail({}), "light")).toContain("#ffffff");
  });

  it("says when the repository is not measured", () => {
    const svg = renderCard("acme/new", null);
    expect(svg).toContain("Not measured yet");
    expect(svg).not.toContain("not indexed");
  });

  it("cuts a very long name and escapes it", () => {
    expect(clip("a".repeat(50), 32)).toHaveLength(32);
    expect(renderCard("a<b/c", null)).toContain("a&lt;b/c");
  });
});

describe("shieldsEndpoint", () => {
  it("follows the shields.io endpoint schema", () => {
    expect(
      shieldsEndpoint({ label: "first reply", value: "5 h", measured: true }),
    ).toEqual({
      schemaVersion: 1,
      label: "first reply",
      message: "5 h",
      color: "0f766e",
      cacheSeconds: 3600,
    });
  });
});

describe("addresses and snippets", () => {
  it("leaves the defaults out of a badge address", () => {
    expect(badgePath("a/b", "reply")).toBe("/badge/a/b");
    expect(badgePath("a/b", "merge", "for-the-badge")).toBe(
      "/badge/a/b?metric=merge&style=for-the-badge",
    );
    expect(cardPath("a/b")).toBe("/badge/a/b/card");
    expect(cardPath("a/b", "light")).toBe("/badge/a/b/card?theme=light");
    expect(shieldsUrl("a/b", "issues")).toBe(
      "https://img.shields.io/endpoint?url=https://contributable.vercel.app/badge/a/b/issues.json",
    );
  });

  it("recognises the badges that exist", () => {
    expect(isBadgeMetric("first-timers")).toBe(true);
    expect(isBadgeMetric("stars")).toBe(false);
    expect(isBadgeMetric(null)).toBe(false);
  });

  const item = {
    alt: "First reply",
    image: "https://x.test/i.svg",
    link: "https://x.test/r",
  };

  it("writes each markup", () => {
    expect(embed("markdown", item)).toBe(
      "[![First reply](https://x.test/i.svg)](https://x.test/r)",
    );
    expect(embed("html", item)).toBe(
      '<a href="https://x.test/r"><img src="https://x.test/i.svg" alt="First reply"></a>',
    );
    expect(embed("rst", item)).toContain(":target: https://x.test/r");
    expect(embed("asciidoc", item)).toBe(
      "image:https://x.test/i.svg[First reply,link=https://x.test/r]",
    );
  });

  it("puts Markdown badges on one line", () => {
    expect(embedRow("markdown", [item, item]).split("\n")).toHaveLength(1);
    expect(embedRow("rst", [item, item])).toContain("\n\n");
  });

  it("offers a card that follows the reader's theme", () => {
    const html = cardAuto("a/b");
    expect(html).toContain('media="(prefers-color-scheme: dark)"');
    expect(html).toContain("/badge/a/b/card?theme=light");
  });
});
