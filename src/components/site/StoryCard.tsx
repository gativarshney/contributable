import { STORY_URL } from "@/lib/site";

// Heights of the skyline, in percent: the home page's bars, drawn small.
const BARS = [26, 44, 34, 62, 48, 78, 58, 92, 70, 100, 82, 64];

/**
 * The way into the article about what the index shows: a teal card with a small skyline
 * of the measured projects, which ripples while the card is hovered or focused.
 */
export function StoryCard() {
  return (
    <a
      href={STORY_URL}
      target="_blank"
      rel="noreferrer"
      className="story-card group mt-10 block overflow-hidden rounded-3xl p-6 sm:p-8"
    >
      <span className="story-bars" aria-hidden="true">
        {BARS.map((height, i) => (
          <span key={i} style={{ height: `${height}%`, animationDelay: `${i * 70}ms` }} />
        ))}
      </span>
      <span className="relative block sm:max-w-[62%]">
        <span className="eyebrow !text-accent block">The story · 3 min read</span>
        <span className="display mt-3 block text-[clamp(1.75rem,4.5vw,2.5rem)]">
          The story <em>behind the data.</em>
        </span>
        <span className="text-ink-2 mt-3 block">
          I measured how open source projects treat newcomers. Here&apos;s what I found.
        </span>
        <span className="story-cta mt-6 inline-flex h-11 items-center gap-2.5 rounded-full px-5 text-sm font-medium">
          <svg
            viewBox="0 0 24 24"
            className="h-[18px] w-auto"
            fill="currentColor"
            aria-hidden="true"
          >
            <ellipse cx="6.8" cy="12" rx="6.3" ry="6.4" />
            <ellipse cx="17" cy="12" rx="3.1" ry="6" />
            <ellipse cx="22.3" cy="12" rx="1.1" ry="5.4" />
          </svg>
          Read it on Medium
          <span
            className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          >
            ↗
          </span>
        </span>
      </span>
    </a>
  );
}
