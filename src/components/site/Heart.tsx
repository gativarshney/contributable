/**
 * The sponsor heart, for every link that leads to the Sponsor page: filled with a pink
 * to rose gradient and a small highlight, so it reads as a glossy badge, not a glyph.
 * `beat` makes it pulse (see .heartbeat in globals.css). Every copy defines the same
 * gradient, so whichever comes first on the page serves them all.
 */
export function Heart({
  className = "size-4",
  beat = false,
}: {
  className?: string;
  beat?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${className} ${beat ? "heartbeat" : ""} drop-shadow-[0_1px_4px_color-mix(in_oklch,var(--heart)_55%,transparent)]`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="heart-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--heart)" }} />
          <stop offset="1" style={{ stopColor: "var(--heart-2)" }} />
        </linearGradient>
      </defs>
      <path
        className="heart-shape"
        fill="url(#heart-fill)"
        d="M12 20.7c-.3 0-.6-.1-.8-.3C7.5 17.3 2.5 13.4 2.5 8.6 2.5 5.7 4.8 3.4 7.6 3.4c1.8 0 3.4.9 4.4 2.3 1-1.4 2.6-2.3 4.4-2.3 2.8 0 5.1 2.3 5.1 5.2 0 4.8-5 8.7-8.7 11.8-.2.2-.5.3-.8.3Z"
      />
      <path
        fill="white"
        opacity="0.45"
        d="M6.4 6.2c.9-.6 2-.6 2.8 0 .3.2.2.6-.1.7-1 .3-1.8 1-2.2 2-.1.3-.6.3-.7 0-.3-1 0-2.1.2-2.7Z"
      />
    </svg>
  );
}
