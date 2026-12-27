/**
 * The glossy gold star on the buttons that ask for a star on GitHub, made to sit beside
 * the sponsor Heart. `twinkle` makes it move (see .twinkle in globals.css). Every copy
 * defines the same gradient, so whichever comes first on the page serves them all.
 */
export function GoldStar({
  className = "size-5",
  twinkle = false,
}: {
  className?: string;
  twinkle?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${className} ${twinkle ? "twinkle" : ""}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="star-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--gold)" }} />
          <stop offset="1" style={{ stopColor: "var(--gold-2)" }} />
        </linearGradient>
      </defs>
      <path
        className="star-shape"
        fill="url(#star-fill)"
        stroke="url(#star-fill)"
        strokeWidth="1.6"
        strokeLinejoin="round"
        d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"
      />
      <path
        fill="none"
        stroke="white"
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity="0.6"
        d="M11.6 5.7 10.3 8.5"
      />
    </svg>
  );
}
