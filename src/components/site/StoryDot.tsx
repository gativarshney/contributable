"use client";

import { usePathname } from "next/navigation";
import { STORY_URL } from "@/lib/site";

/**
 * A small round button in the corner that opens the article about what the index shows.
 * It grows to show its label on hover or keyboard focus, and sits under the star card so
 * the card covers it for the moment the two share a narrow screen.
 */
export function StoryDot() {
  const pathname = usePathname();
  // It would sit on the pay buttons on Sponsor and the line to copy on Badge.
  if (pathname === "/sponsor" || pathname === "/badge") return null;
  return (
    <a
      href={STORY_URL}
      target="_blank"
      rel="noreferrer"
      aria-label="Read the story behind the data"
      className="group border-accent/60 bg-bg-2/95 text-accent hover:bg-accent hover:text-accent-ink focus-visible:bg-accent focus-visible:text-accent-ink fixed right-4 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 flex h-11 items-center rounded-full border shadow-[0_12px_30px_-12px_rgb(0_0_0/0.7)] backdrop-blur-xl transition-colors lg:right-6 lg:bottom-6"
    >
      <span className="grid size-11 shrink-0 place-items-center" aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          className="size-[18px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 6.5C10.2 5.2 7.6 4.7 4 5v13c3.6-.3 6.2.2 8 1.500 1.800-1.300 4.400-1.800 8-1.500V5c-3.600-.3-6.200.2-8 1.500Zm0 0V19.500" />
        </svg>
      </span>
      <span className="max-w-0 overflow-hidden text-[13px] font-medium whitespace-nowrap transition-[max-width,padding] duration-300 group-hover:max-w-40 group-hover:pr-4 group-focus-visible:max-w-40 group-focus-visible:pr-4">
        Read the story
      </span>
    </a>
  );
}
