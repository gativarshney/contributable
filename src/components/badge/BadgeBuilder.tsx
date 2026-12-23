"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useId, useState } from "react";
import {
  BADGE_INFO,
  BADGE_METRICS,
  BADGE_SITE,
  badgePath,
  cardAuto,
  cardPath,
  embed,
  embedRow,
  shieldsUrl,
  type BadgeMetric,
  type BadgeStyle,
  type SnippetFormat,
} from "@/lib/badge/embed";
import { parseErrorMessage, parseRepoInput } from "@/lib/github/parse";
import { REPO_URL } from "@/lib/site";

const STYLES: [value: BadgeStyle, label: string][] = [
  ["flat", "Flat"],
  ["flat-square", "Square"],
  ["for-the-badge", "Large"],
];

const FORMATS: [value: SnippetFormat, label: string][] = [
  ["markdown", "Markdown"],
  ["html", "HTML"],
  ["rst", "reStructuredText"],
  ["asciidoc", "AsciiDoc"],
];

type CardLook = "auto" | "dark" | "light";
const LOOKS: [value: CardLook, label: string][] = [
  ["auto", "Match the reader"],
  ["dark", "Dark"],
  ["light", "Light"],
];

function Chips<T extends string>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-ink-3 text-xs">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {options.map(([option, label]) => (
          <button
            key={option}
            type="button"
            aria-pressed={value === option}
            onClick={() => onChange(option)}
            className="badge-chip min-h-9 rounded-full px-3.5 text-sm"
          >
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Step({ n, title, hint }: { n: number; title: string; hint?: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="bg-accent text-accent-ink num grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold">
        {n}
      </span>
      <div className="min-w-0">
        <h2 className="text-base leading-7 font-medium">{title}</h2>
        {hint ? <p className="text-ink-3 text-sm">{hint}</p> : null}
      </div>
    </div>
  );
}

/** The one button that matters on the page: it says what to do once the code is copied. */
function CopyCode({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <button
      type="button"
      className="btn !h-12 w-full justify-center px-6 text-[15px] sm:w-auto"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setState("copied");
        } catch {
          setState("failed");
        }
        setTimeout(() => setState("idle"), 4000);
      }}
    >
      <span aria-live="polite">
        {state === "copied"
          ? "Copied. Now paste it into your README"
          : state === "failed"
            ? "Select the code below and copy it"
            : "Copy the code"}
      </span>
    </button>
  );
}

/**
 * Three steps for a maintainer: name the repository, pick what to show, copy the code.
 * Starts on an example so the page shows real badges before anything is typed.
 */
export function BadgeBuilder({ example }: { example: string }) {
  const inputId = useId();
  const errorId = useId();
  const fromLink = parseRepoInput(useSearchParams().get("repo") ?? "");
  const linked = fromLink.ok ? `${fromLink.ref.owner}/${fromLink.ref.name}` : null;

  const [chosen, setChosen] = useState<string | null>(null);
  const [value, setValue] = useState(linked ?? "");
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<BadgeMetric[]>(["reply", "merge"]);
  const [withCard, setWithCard] = useState(true);
  const [style, setStyle] = useState<BadgeStyle>("flat");
  const [format, setFormat] = useState<SnippetFormat>("markdown");
  const [theme, setTheme] = useState<CardLook>("auto");
  // Which repositories turned out to be in the index, once asked.
  const [known, setKnown] = useState<Record<string, boolean>>({});

  const id = chosen ?? linked ?? example;
  const own = chosen !== null || linked !== null;

  useEffect(() => {
    if (id in known) return;
    let live = true;
    fetch(`/badge/${id}/reply.json`)
      .then((response) => response.json())
      .then((body: { message?: string }) => {
        if (live) setKnown((now) => ({ ...now, [id]: body.message !== "not indexed" }));
      })
      .catch(() => {
        // Could not ask: show the badges and let them speak for themselves.
        if (live) setKnown((now) => ({ ...now, [id]: true }));
      });
    return () => {
      live = false;
    };
  }, [id, known]);

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const result = parseRepoInput(value);
    if (!result.ok) {
      setError(parseErrorMessage(result.reason));
      return;
    }
    const next = `${result.ref.owner}/${result.ref.name}`;
    setChosen(next);
    setValue(next);
    window.history.replaceState(null, "", `/badge?repo=${next}`);
  }

  const link = `${BADGE_SITE}/repo/${id}`;
  const metrics = BADGE_METRICS.filter((metric) => picked.includes(metric));
  const badges = embedRow(
    format,
    metrics.map((metric) => ({
      alt: BADGE_INFO[metric].alt,
      image: `${BADGE_SITE}${badgePath(id, metric, style)}`,
      link,
    })),
  );
  // GitHub only follows its own theme through HTML, which Markdown accepts as it is.
  const auto = theme === "auto" && (format === "markdown" || format === "html");
  const cardCode = !withCard
    ? ""
    : auto
      ? cardAuto(id)
      : embed(format, {
          alt: `How ${id} treats new contributors`,
          image: `${BADGE_SITE}${cardPath(id, theme === "dark" ? "dark" : "light")}`,
          link,
        });
  const code = [badges, cardCode].filter(Boolean).join("\n\n");
  const missing = known[id] === false;
  const file =
    format === "rst" ? "README.rst" : format === "asciidoc" ? "README.adoc" : "README.md";

  return (
    <div
      className="card rise overflow-hidden"
      style={{ "--rise-delay": "320ms" } as CSSProperties}
    >
      <form onSubmit={onSubmit} noValidate className="border-hair border-b p-5 sm:p-6">
        <Step n={1} title="Enter your repository" />
        <label htmlFor={inputId} className="sr-only">
          Your GitHub repository
        </label>
        <div
          className={`repo-input bg-bg-2 mt-4 flex items-center gap-1 rounded-full border p-1.5 pl-5 ${
            error ? "border-danger" : "border-hair-strong"
          }`}
        >
          <input
            id={inputId}
            type="text"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="owner/name or a GitHub link"
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              if (error) setError(null);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={errorId}
            className="placeholder:text-ink-3 h-11 min-w-0 flex-1 bg-transparent px-1 text-[15px] outline-none"
          />
          <button type="submit" className="btn !h-11 shrink-0">
            Show my badges
          </button>
        </div>
        <p id={errorId} role="alert" className="mt-2 min-h-5 px-1 text-sm">
          {error ? (
            <span className="text-danger">{error}</span>
          ) : own ? (
            <span className="text-ink-3">
              These are the badges for{" "}
              <span className="text-ink font-mono text-[13px]">{id}</span>.
            </span>
          ) : (
            <span className="text-ink-3">
              Below is an example with{" "}
              <span className="text-ink font-mono text-[13px]">{id}</span>. Enter your own
              repository to get your badges.
            </span>
          )}
        </p>
      </form>

      {missing ? (
        <div className="p-5 sm:p-6">
          <h2 className="font-display text-xl">This one is not measured yet</h2>
          <p className="text-ink-2 mt-2 max-w-xl text-sm">
            Badges only work for repositories in the index, and{" "}
            <span className="text-ink font-mono text-[13px]">{id}</span> is not in it yet.
            You can still read its report now, and ask for it to be added so the badges
            switch on.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href={`/repo/${id}`} className="btn">
              See its report <span aria-hidden="true">→</span>
            </Link>
            <a
              href={`${REPO_URL}/issues/new?title=${encodeURIComponent(`Add ${id} to the index`)}&body=${encodeURIComponent(`Please add https://github.com/${id} so its README badges work.`)}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost"
            >
              Ask to add it <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      ) : (
        <>
          <div className="border-hair grid grid-cols-[minmax(0,1fr)] border-b lg:grid-cols-2">
            <div className="border-hair border-b p-5 sm:p-6 lg:border-r lg:border-b-0">
              <Step n={2} title="Tick what you want to show" />
              <ul className="mt-4 space-y-1.5">
                {BADGE_METRICS.map((metric) => {
                  const on = picked.includes(metric);
                  return (
                    <li key={metric}>
                      <label className="badge-pick flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 py-2">
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() =>
                            setPicked((now) =>
                              on ? now.filter((m) => m !== metric) : [...now, metric],
                            )
                          }
                          className="accent-accent size-4 shrink-0"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium">
                            {BADGE_INFO[metric].alt}
                          </span>
                          <span className="text-ink-3 block text-xs leading-snug">
                            {BADGE_INFO[metric].counts}
                          </span>
                        </span>
                      </label>
                    </li>
                  );
                })}
                <li>
                  <label className="badge-pick flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 py-2">
                    <input
                      type="checkbox"
                      checked={withCard}
                      onChange={() => setWithCard((now) => !now)}
                      className="accent-accent size-4 shrink-0"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">Summary card</span>
                      <span className="text-ink-3 block text-xs leading-snug">
                        One bigger box with the three main figures together.
                      </span>
                    </span>
                  </label>
                </li>
              </ul>
            </div>

            <div className="min-w-0 p-5 sm:p-6">
              <p className="text-sm font-medium">This is what people will see</p>
              <p className="text-ink-3 text-sm">
                A preview of the top of your README on GitHub.
              </p>
              <div className="border-hair bg-bg mt-4 rounded-xl border p-4 sm:p-5">
                <p className="border-hair truncate border-b pb-2 text-xl font-semibold">
                  {id.split("/")[1]}
                </p>
                {metrics.length > 0 ? (
                  <p className="mt-3 flex flex-wrap items-center gap-1.5">
                    {metrics.map((metric) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={`${metric}-${style}`}
                        src={badgePath(id, metric, style)}
                        alt={`${BADGE_INFO[metric].alt} badge`}
                        height={style === "for-the-badge" ? 28 : 20}
                        className={style === "for-the-badge" ? "h-7" : "h-5"}
                      />
                    ))}
                  </p>
                ) : null}
                {withCard
                  ? (theme === "auto" ? (["dark", "light"] as const) : [theme]).map(
                      (look) => (
                        // The matching card shows the one for the theme this site is in.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={look}
                          src={cardPath(id, look)}
                          alt={`Summary card for ${id}`}
                          width={440}
                          height={142}
                          className={`mt-4 h-auto w-full max-w-[440px] ${theme === "auto" ? `badge-card-${look}` : ""}`}
                        />
                      ),
                    )
                  : null}
                {code ? (
                  <p className="text-ink-3 mt-4 text-xs">
                    The numbers are real and update on their own. A click opens the full
                    report.
                  </p>
                ) : (
                  <p className="text-ink-3 mt-3 text-sm">Tick at least one box.</p>
                )}
              </div>
            </div>
          </div>

          {code ? (
            <div className="p-5 sm:p-6">
              <Step
                n={3}
                title="Copy the code and paste it into your README"
                hint={`You do not need to understand the code. Copy all of it and paste it into ${file}, just under the title.`}
              />
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <CopyCode text={code} />
                <a
                  href={`https://github.com/${id}/blob/HEAD/${file}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-ghost !h-12 w-full justify-center sm:w-auto"
                >
                  Open my README on GitHub <span aria-hidden="true">↗</span>
                </a>
              </div>
              <pre
                aria-label="The code to copy"
                className="bg-bg-3 text-ink-2 mt-4 max-h-56 overflow-auto rounded-lg px-3.5 py-3 text-xs leading-relaxed"
              >
                <code>{code}</code>
              </pre>

              <ol className="mt-6 grid gap-3 text-sm md:grid-cols-3">
                {[
                  ["On GitHub, open the README and press the pencil to edit it."],
                  ["Paste the code on a new line under the title, then commit."],
                  ["Done. The badges show on your repository page straight away."],
                ].map(([text], i) => (
                  <li
                    key={text}
                    className="border-hair text-ink-2 flex gap-3 rounded-xl border p-3.5"
                  >
                    <span className="text-accent num font-semibold">{i + 1}</span>
                    <span>{text}</span>
                  </li>
                ))}
              </ol>

              <details className="badge-more border-hair-strong mt-6 rounded-xl border text-sm">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3">
                  <span>
                    <span className="block text-base font-semibold">More options</span>
                    <span className="text-ink-3 block text-xs">
                      Change the shape, the card colours or the README format
                    </span>
                  </span>
                  <span
                    className="badge-more-sign bg-accent text-accent-ink grid size-8 shrink-0 place-items-center rounded-full text-lg font-semibold"
                    aria-hidden="true"
                  />
                </summary>
                <div className="border-hair grid gap-5 border-t px-4 pt-4 md:grid-cols-3">
                  <Chips
                    legend="Badge shape"
                    options={STYLES}
                    value={style}
                    onChange={setStyle}
                  />
                  <Chips
                    legend="Summary card colours"
                    options={LOOKS}
                    value={theme}
                    onChange={setTheme}
                  />
                  <Chips
                    legend="My README is written in"
                    options={FORMATS}
                    value={format}
                    onChange={setFormat}
                  />
                </div>
                {withCard && theme === "auto" && !auto ? (
                  <p className="text-ink-3 mt-3 px-4 text-xs">
                    Following the reader&apos;s theme needs HTML, so this format gets the
                    light card.
                  </p>
                ) : null}
                <div className="text-ink-2 mt-5 space-y-3 px-4 pb-4 text-xs">
                  <p>
                    For developers: add{" "}
                    <code className="text-ink">&amp;label=your words</code> to a badge
                    address to change the left side, or{" "}
                    <code className="text-ink">&amp;logo=0</code> to drop the mark. For
                    any shields.io colour or style, point its endpoint badge at the
                    figure:
                  </p>
                  <pre className="bg-bg-3 overflow-auto rounded-lg px-3.5 py-3 leading-relaxed">
                    <code>{shieldsUrl(id, metrics[0] ?? "reply")}</code>
                  </pre>
                </div>
              </details>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
