import { describe, expect, it } from "vitest";
import robots from "./robots";

const rules = () => {
  const found = robots().rules;
  return Array.isArray(found) ? found : [found];
};
const list = (value: string | string[] | undefined) =>
  value === undefined ? [] : Array.isArray(value) ? value : [value];
const ruleFor = (agent: string) => {
  const rule = rules().find((r) => list(r.userAgent).includes(agent));
  if (!rule) throw new Error(`no rule names ${agent}`);
  return rule;
};

describe("robots", () => {
  it("keeps search engines on every page, away from only live reports and filters", () => {
    const everyone = ruleFor("*");
    expect(everyone.allow).toBe("/");
    expect(list(everyone.disallow)).toEqual([
      "/report/",
      "/api/analyze",
      "/explore?",
      "/issues?",
      "/compare?",
      "/match?",
    ]);
    // Google and Bing have no rule of their own, so the open one above is theirs.
    for (const agent of ["Googlebot", "Bingbot"]) {
      expect(rules().some((r) => list(r.userAgent).includes(agent))).toBe(false);
    }
  });

  it("lets link previews read a shared filtered address", () => {
    for (const agent of [
      "LinkedInBot",
      "Twitterbot",
      "facebookexternalhit",
      "Slackbot",
      "Discordbot",
      "TelegramBot",
      "WhatsApp",
    ]) {
      const rule = ruleFor(agent);
      expect(rule.allow).toBe("/");
      expect(list(rule.disallow)).toEqual(["/report/", "/api/analyze"]);
    }
  });

  it("keeps bulk crawlers off the per-visit pages, the API, feeds and badges", () => {
    for (const agent of ["SERankingBacklinksBot", "AhrefsBot", "GPTBot"]) {
      const rule = ruleFor(agent);
      expect(rule.allow).toBe("/");
      expect(list(rule.disallow)).toEqual(
        expect.arrayContaining(["/repo/", "/gsoc/", "/feed/", "/badge/", "/api/"]),
      );
    }
  });

  it("closes the API to bulk crawlers only", () => {
    const closed = rules().filter((r) => list(r.disallow).includes("/api/"));
    expect(closed).toHaveLength(1);
    expect(list(closed[0].userAgent)).toContain("SERankingBacklinksBot");
    expect(list(closed[0].userAgent)).not.toContain("*");
  });

  it("points to the sitemap", () => {
    expect(robots().sitemap).toMatch(/\/sitemap\.xml$/);
  });
});
