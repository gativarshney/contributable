"use client";

import { usePathname } from "next/navigation";
import { REPO_URL } from "@/lib/site";
import { GitHubMark } from "./GitHubMark";
import { GoldStar } from "./GoldStar";

/**
 * The one button that asks for a star, fixed in the corner of every page. It is the gold
 * sibling of the header's Sponsor pill (see .star-pill in globals.css): a glossy star that
 * twinkles, the GitHub mark and a label that is always visible.
 */
export function StarDot() {
  // On phones the whole pill would cover the label of Sponsor's pay button, so there it
  // is the star alone.
  const compact = usePathname() === "/sponsor";
  return (
    <a
      href={REPO_URL}
      target="_blank"
      rel="noreferrer"
      aria-label="Star Contributable on GitHub"
      className={`star-pill star-pill-float fixed right-4 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 inline-flex h-11 items-center justify-center gap-2 rounded-full text-sm font-medium whitespace-nowrap lg:right-6 lg:bottom-6 ${compact ? "w-11 sm:w-auto sm:px-4" : "px-4"}`}
    >
      <GoldStar twinkle />
      <span className={compact ? "hidden sm:inline" : ""}>
        Star<span className="hidden sm:inline"> on GitHub</span>
      </span>
      <GitHubMark className={`size-4 opacity-80 ${compact ? "hidden sm:block" : ""}`} />
    </a>
  );
}
