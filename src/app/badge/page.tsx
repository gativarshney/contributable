import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { Suspense } from "react";
import { BadgeBuilder } from "@/components/badge/BadgeBuilder";
import { famousPair } from "@/components/home/Story";
import { getIndex } from "@/lib/data";
import { count } from "@/lib/format";
import { REPO_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "README badges for maintainers",
  description:
    "Show newcomers how fast your project replies to a first pull request and how often it merges one. Free README badges and a stats card, measured from public data.",
  alternates: { canonical: "/badge" },
};

export const revalidate = 3600;

const REASONS: [icon: string, title: string, text: string][] = [
  [
    "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z",
    "It answers the first question",
    "A newcomer wants to know one thing: will anyone reply? The badge tells them before they ask, so the ones who open a pull request are the ones who mean it.",
  ],
  [
    "M5 12.5 10 17 19 7.5",
    "The numbers are real",
    "Counted from your public pull requests by people outside the team. Nothing is self-reported, and a small sample says so instead of guessing.",
  ],
  [
    "M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4",
    "Nothing to maintain",
    "It is an image that refreshes itself. No token, no workflow file, no script and no tracking on your README.",
  ],
];

const rise = (step: number) => ({ "--rise-delay": `${step * 80}ms` }) as CSSProperties;

export default async function BadgePage() {
  const index = await getIndex();
  const example = famousPair(index.rows)?.fast.id ?? "fastify/fastify";
  return (
    <div className="page-glow shell py-10 md:py-14">
      <header className="max-w-3xl">
        <p
          className="border-accent/50 bg-accent-soft/50 text-accent rise inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium"
          style={rise(0)}
        >
          For maintainers
        </p>
        <h1
          className="display rise mt-5 text-[clamp(2.1rem,5.5vw,3.6rem)]"
          style={rise(1)}
        >
          Show newcomers <em>you answer.</em>
        </h1>
        <p className="text-ink-2 rise mt-4 max-w-2xl text-lg" style={rise(2)}>
          Put a small label on your project&apos;s GitHub page that tells new contributors
          how fast you reply and how often you merge their work.
        </p>
        <ul className="rise mt-5 flex flex-wrap gap-2 text-sm" style={rise(3)}>
          {["Free", "No sign-up", "An image, not a script", "Updates itself"].map(
            (item) => (
              <li
                key={item}
                className="border-hair-strong text-ink-2 inline-flex items-center gap-1.5 rounded-full border px-3 py-1"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="text-accent size-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12.5 10 17 19 7.5" />
                </svg>
                {item}
              </li>
            ),
          )}
        </ul>
      </header>

      <section aria-labelledby="what" className="rise mt-9" style={rise(4)}>
        <h2 id="what" className="sr-only">
          What this page does
        </h2>
        <ol className="grid gap-3 md:grid-cols-3">
          <li className="card p-5">
            <p className="eyebrow !text-accent">What is a badge?</p>
            <p className="mt-3 font-medium">A small label like this one</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/badge/${example}`}
              alt="Example badge: first reply time"
              height={20}
              className="mt-3 h-6"
            />
            <p className="text-ink-2 mt-3 text-sm">
              It sits at the top of your project&apos;s page on GitHub, where every
              visitor sees it.
            </p>
          </li>
          <li className="card p-5">
            <p className="eyebrow !text-accent">Why add it?</p>
            <p className="mt-3 font-medium">It tells newcomers you will answer</p>
            <p className="text-ink-2 mt-3 text-sm">
              People choose projects that reply. The label shows your real reply time, so
              more of them pick yours.
            </p>
          </li>
          <li className="card p-5">
            <p className="eyebrow !text-accent">What do I do?</p>
            <p className="mt-3 font-medium">Three steps, about a minute</p>
            <p className="text-ink-2 mt-3 text-sm">
              Type your repository, tick what to show, then copy one piece of code into
              your README. That is all.
            </p>
          </li>
        </ol>
      </section>

      <section aria-label="Badge builder" className="mt-6">
        <Suspense fallback={<div className="card min-h-[32rem]" />}>
          <BadgeBuilder example={example} />
        </Suspense>
      </section>

      <section aria-labelledby="why" className="mt-14">
        <h2 id="why" className="font-display text-2xl">
          Why maintainers add it
        </h2>
        <ul className="mt-5 grid gap-3 md:grid-cols-3">
          {REASONS.map(([icon, title, text]) => (
            <li key={title} className="card p-5">
              <span className="bg-accent-soft text-accent grid size-9 place-items-center rounded-full">
                <svg
                  viewBox="0 0 24 24"
                  className="size-[18px]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={icon} />
                </svg>
              </span>
              <h3 className="mt-4 font-medium">{title}</h3>
              <p className="text-ink-2 mt-1.5 text-sm">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="fair" className="mt-14 max-w-3xl">
        <h2 id="fair" className="font-display text-2xl">
          Fair by design
        </h2>
        <ul className="text-ink-2 mt-4 space-y-3">
          <li>
            <strong className="text-ink font-medium">It measures the project.</strong> No
            person is named or ranked, and bots do not count as a reply.
          </li>
          <li>
            <strong className="text-ink font-medium">It shows what happened.</strong>{" "}
            There is no score to argue with: a wait in hours or days, a share merged, a
            count of open issues. Every formula is on the{" "}
            <Link href="/methodology" className="text-accent hover:underline">
              methodology page
            </Link>
            .
          </li>
          <li>
            <strong className="text-ink font-medium">It is your choice.</strong> The badge
            appears only where you paste it. {count(index.rows.length)} repositories are
            measured today; if yours has a wrong number, or you would rather not be
            listed,{" "}
            <a
              href={`${REPO_URL}/issues/new/choose`}
              target="_blank"
              rel="noreferrer"
              className="text-accent hover:underline"
            >
              say so here
            </a>
            .
          </li>
        </ul>
      </section>
    </div>
  );
}
