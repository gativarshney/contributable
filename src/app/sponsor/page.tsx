import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import { SponsorPay, type PayOption } from "@/components/sponsor/SponsorPay";
import { GitHubMark } from "@/components/site/GitHubMark";
import { Heart } from "@/components/site/Heart";
import { getAvailableIssues, getIndex } from "@/lib/data";
import { count } from "@/lib/format";
import { GSOC_ORGS } from "@/lib/gsoc/orgs";
import { REPO_URL } from "@/lib/site";
import { getSponsor, qrSvgPath } from "@/lib/sponsor";

export const metadata: Metadata = {
  title: "Sponsor",
  description:
    "Every first pull request deserves a reply. Contributable is free, with no ads and no sign-up; support it with UPI to keep it that way.",
  alternates: { canonical: "/sponsor" },
};

export const revalidate = 3600;

/** Suggested amounts; the last choice leaves the amount to the payer's UPI app. */
const AMOUNTS: [rupees: number | null, label: string][] = [
  [49, "a chai"],
  [99, "a coffee"],
  [199, "a meal"],
  [null, "you choose"],
];

const FUNDS: [icon: string, title: string, text: string][] = [
  [
    "M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4",
    "Fresh numbers",
    "Every repository is measured again through the day, so a reply time is never months old.",
  ],
  [
    "M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z",
    "GSoC 2027, ready on day one",
    "Next year's organisations measured and ranked as soon as they are announced.",
  ],
  [
    "M12 5v14M5 12h14",
    "More projects measured",
    "More languages, more organisations, more first issues nobody has taken.",
  ],
];

const FREE_WAYS: [title: string, text: string, href: string][] = [
  ["Star it on GitHub", "Stars help other students find it.", REPO_URL],
  [
    "Improve it",
    "Fix a bug or add a repository. Your first pull request here gets an answer.",
    `${REPO_URL}/blob/main/CONTRIBUTING.md`,
  ],
];

/** Hearts drifting up behind the card: where each starts, how big, how late. */
const DRIFT: [left: string, size: number, delay: string, seconds: string][] = [
  ["6%", 14, "0s", "9s"],
  ["18%", 10, "3.5s", "11s"],
  ["34%", 12, "6s", "10s"],
  ["52%", 9, "1.5s", "12s"],
  ["68%", 13, "4.5s", "9.5s"],
  ["84%", 11, "7.5s", "11.5s"],
  ["94%", 9, "2.5s", "10.5s"],
];

/** Staggers each block's entrance by `step` tenths of a second. */
const rise = (step: number) => ({ "--rise-delay": `${step * 90}ms` }) as CSSProperties;

export default async function SponsorPage() {
  const sponsor = getSponsor();
  if (!sponsor) notFound();
  const options: PayOption[] = AMOUNTS.map(([rupees, label]) => {
    const link = rupees === null ? sponsor.link : sponsor.linkFor(rupees);
    return { rupees, label, link, qr: qrSvgPath(link) };
  });
  const [index, issues] = await Promise.all([getIndex(), getAvailableIssues()]);

  const keeps: [value: string, label: string][] = [
    [count(index.rows.length), "repositories measured"],
    [count(GSOC_ORGS.length), "GSoC organisations ranked"],
    [count(issues.filter((i) => i.label === "beginner").length), "free first issues"],
    ["0", "ads, accounts or paywalls"],
  ];

  return (
    <div className="page-glow shell max-w-5xl py-5 md:py-8">
      {/* One card, so the QR is in the first screen: on phones it follows the heading,
          on wide screens it sits beside the heading and the UPI ID. */}
      <section
        aria-labelledby="sponsor-title"
        className="card hero-glow-card sponsor-card rise relative grid gap-5 overflow-hidden p-5 sm:p-7 lg:grid-cols-[1fr_auto] lg:gap-x-12 lg:gap-y-6 lg:p-10"
      >
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {DRIFT.map(([left, size, delay, seconds]) => (
            <span
              key={left}
              className="drift-heart absolute bottom-0"
              style={{
                left,
                width: size,
                height: size,
                animationDelay: delay,
                animationDuration: seconds,
              }}
            >
              <Heart className="size-full opacity-60" />
            </span>
          ))}
        </div>

        <div className="relative">
          <div className="rise flex items-center gap-3" style={rise(1)}>
            <span className="border-heart/50 grid size-10 shrink-0 place-items-center rounded-full border bg-[color-mix(in_oklch,var(--heart)_12%,transparent)] shadow-[0_0_0_4px_color-mix(in_oklch,var(--heart)_14%,transparent)]">
              <Heart beat className="size-5" />
            </span>
            <p className="eyebrow">Sponsor</p>
          </div>
          <h1
            id="sponsor-title"
            className="display rise mt-3 text-[clamp(1.75rem,4.5vw,2.75rem)]"
            style={rise(2)}
          >
            Every first PR <em className="sponsor-shine">deserves a reply.</em>
          </h1>
          <p className="text-ink-2 rise mt-3 max-w-xl" style={rise(3)}>
            Contributable shows students which projects give one. No ads, no sign-up, no
            paywall. For the price of one chai, keep it free for the next student.
          </p>
        </div>

        <SponsorPay options={options} upiId={sponsor.upiId} name={sponsor.name} />
      </section>

      <section aria-labelledby="keeps" className="mt-10">
        <h2 id="keeps" className="font-display rise text-2xl" style={rise(5)}>
          What your support keeps running
        </h2>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {keeps.map(([value, label], i) => (
            <li key={label} className="card rise lift p-4" style={rise(6 + i)}>
              <p className="num text-3xl leading-none font-medium tracking-tight">
                {value}
              </p>
              <p className="text-ink-2 mt-1.5 text-xs">{label}</p>
            </li>
          ))}
        </ul>
        <ul className="mt-3 grid gap-3 md:grid-cols-3">
          {FUNDS.map(([icon, title, text], i) => (
            <li key={title} className="card rise lift p-5" style={rise(10 + i)}>
              <span className="text-heart">
                <svg
                  viewBox="0 0 24 24"
                  className="size-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={icon} />
                </svg>
              </span>
              <p className="mt-3 font-medium">{title}</p>
              <p className="text-ink-2 mt-1 text-sm">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-hair mt-10 border-t pt-8">
        <h2 className="font-display text-2xl">Free ways to help</h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {FREE_WAYS.map(([title, text, href]) => (
            <li key={title}>
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                className="card lift hover:border-accent/60 flex h-full items-start gap-4 p-5 transition-colors"
              >
                <GitHubMark className="text-accent mt-0.5 size-5 shrink-0" />
                <span>
                  <span className="font-medium">
                    {title} <span aria-hidden="true">↗</span>
                  </span>
                  <span className="text-ink-2 mt-1 block text-sm">{text}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
