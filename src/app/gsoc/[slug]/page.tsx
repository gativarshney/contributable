import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrgLogo } from "@/components/data/OrgLogo";
import { RepoTable } from "@/components/data/RepoList";
import {
  InfoTip,
  MERGED_INFO,
  REPLY_48H_INFO,
  REPLY_7D_INFO,
  SEASON_INFO,
  STARTER_INFO,
} from "@/components/site/InfoTip";
import { SEASON } from "@/core/season";
import { getIndex } from "@/lib/data";
import { date, percent } from "@/lib/format";
import { GSOC_ORGS, MIN_ORG_SAMPLE, orgStats, seasonRows } from "@/lib/gsoc/orgs";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 3600;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const org = GSOC_ORGS.find((o) => o.slug === slug);
  if (!org) return { title: "Organisation not found" };
  return {
    title: `${org.name}: how it treats outside contributors`,
    description: `${org.name} took part in Google Summer of Code ${org.years.join(", ")}. Reply times, outside merge rate and the repository to start with.`,
    alternates: { canonical: `/gsoc/${org.slug}` },
  };
}

function Figure({
  label,
  value,
  sample,
  info,
  infoAlign,
}: {
  label: string;
  value: string;
  sample: string;
  info: string;
  infoAlign?: "left" | "right";
}) {
  return (
    <div className="card p-5">
      <h2 className="text-ink-2 flex items-center gap-1.5 text-sm">
        {label}
        <InfoTip text={info} align={infoAlign} />
      </h2>
      <p className="num mt-2 text-[2.25rem] leading-none font-medium">{value}</p>
      <p className="text-ink-3 num mt-2 text-xs">{sample}</p>
    </div>
  );
}

export default async function OrgPage({ params }: Props) {
  const { slug } = await params;
  const org = GSOC_ORGS.find((o) => o.slug === slug);
  if (!org) notFound();
  const index = await getIndex();
  const stats = orgStats(org, index.rows);
  // The same figures for the application season, from the repositories that have them.
  const season = orgStats(org, seasonRows(index.rows));
  const seasonMeasured = stats.repos.filter((r) => r.season).length;
  // Rows with no figure at all go below the table instead of filling it with n/a.
  const hasFigure = (r: (typeof stats.repos)[number]) =>
    r.replyHours !== null || r.mergeRate !== null;
  const measured = stats.repos.filter(hasFigure);
  const quiet = stats.repos.filter((r) => !hasFigure(r));
  const na = (value: number | null) => (value === null ? "n/a" : percent(value));

  return (
    <article className="page-glow shell py-10 md:py-14">
      <nav aria-label="Breadcrumb" className="text-ink-3 text-sm">
        <Link href="/gsoc" className="hover:text-ink">
          GSoC organisations
        </Link>{" "}
        / <span className="text-ink-2">{org.name}</span>
      </nav>
      <div className="mt-5 flex items-center gap-4">
        <OrgLogo src={org.logo} name={org.name} size={64} />
        <h1 className="display text-[clamp(1.9rem,5vw,3.25rem)]">{org.name}</h1>
      </div>
      {org.tagline ? (
        <p className="text-ink-2 mt-4 max-w-2xl text-lg">{org.tagline}</p>
      ) : null}
      <p className="text-ink-2 num mt-3 text-sm">
        Google Summer of Code {org.years.join(", ")}
        {org.ideas ? (
          <>
            {" · "}
            <a href={org.ideas} className="link" target="_blank" rel="noreferrer">
              Project ideas
            </a>
          </>
        ) : null}
        {org.website ? (
          <>
            {" · "}
            <a href={org.website} className="link" target="_blank" rel="noreferrer">
              Website
            </a>
          </>
        ) : null}
        {" · "}
        <a
          href={`/feed/issues?org=${org.slug}`}
          className="link"
          title="An Atom feed for a feed reader (Feedly, Inoreader, Thunderbird): new free first issues at this organisation, without checking the site."
        >
          Follow free first issues
        </a>
        {stats.updatedAt ? ` · Updated ${date(stats.updatedAt)}` : ""}
      </p>
      <p className="mt-4 flex flex-wrap gap-1.5">
        {[...org.categories, ...org.tech, ...org.topics].slice(0, 12).map((t) => (
          <span key={t} className="tag">
            {t}
          </span>
        ))}
      </p>

      {org.unmappable ? (
        <div className="card mt-8 max-w-2xl p-6">
          <p className="font-medium">Not measured</p>
          <p className="text-ink-2 mt-2 text-sm">{org.unmappable}</p>
        </div>
      ) : stats.repos.length === 0 ? (
        <div className="card mt-8 max-w-2xl p-6">
          <p className="font-medium">Preparing this organisation</p>
          <p className="text-ink-2 mt-2 text-sm">
            Its repositories are in the queue. Figures appear here once they have been
            measured, usually within a day.
          </p>
        </div>
      ) : (
        <>
          {stats.start ? (
            <p className="mt-8 max-w-3xl text-[clamp(1.2rem,2.4vw,1.6rem)] leading-snug font-medium tracking-tight">
              Start with{" "}
              <Link href={`/repo/${stats.start.id}`} className="link">
                {stats.start.id}
              </Link>
              .{" "}
              <span className="text-ink-2 font-normal">
                {stats.start.available > 0
                  ? "It has available starter issues and the fastest first reply in this organisation."
                  : "It has the fastest first reply in this organisation."}
              </span>
            </p>
          ) : null}

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Figure
              label="Replied within 7 days"
              info={REPLY_7D_INFO}
              value={na(stats.within7d)}
              sample={`${stats.replyN} outside PRs`}
            />
            <Figure
              label="Replied within 48 hours"
              info={REPLY_48H_INFO}
              value={na(stats.within48h)}
              sample={`${stats.replyN} outside PRs`}
            />
            <Figure
              label="Outside PRs merged"
              info={MERGED_INFO}
              infoAlign="right"
              value={na(stats.mergeRate)}
              sample={`${stats.decided} decided`}
            />
            <Figure
              label="Starter issues available"
              info={STARTER_INFO}
              infoAlign="right"
              value={String(stats.available)}
              sample={`across ${stats.repos.length} repositories`}
            />
          </div>
          <p className="text-ink-3 mt-3 text-xs">
            Each figure pools the organisation&apos;s measured repositories, weighted by
            their number of outside pull requests. n/a means fewer than {MIN_ORG_SAMPLE}.
          </p>

          {seasonMeasured > 0 ? (
            <section className="mt-10" aria-labelledby="season">
              <h2 id="season" className="font-display text-2xl">
                During the {SEASON.year} application season
              </h2>
              <p className="text-ink-2 mt-2 max-w-2xl text-sm">
                Outside pull requests opened {SEASON.dates}, when GSoC {SEASON.year}{" "}
                applicants were contributing. {seasonMeasured} of {stats.repos.length}{" "}
                {stats.repos.length === 1 ? "repository has" : "repositories have"}{" "}
                complete history for those months.
              </p>
              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <Figure
                  label="Replied within 7 days"
                  info={SEASON_INFO}
                  value={na(season.within7d)}
                  sample={`${season.replyN} outside PRs`}
                />
                <Figure
                  label="Replied within 48 hours"
                  info={SEASON_INFO}
                  value={na(season.within48h)}
                  sample={`${season.replyN} outside PRs`}
                />
                <Figure
                  label="Outside PRs merged"
                  info={SEASON_INFO}
                  infoAlign="right"
                  value={na(season.mergeRate)}
                  sample={`${season.decided} decided`}
                />
              </div>
            </section>
          ) : null}

          <h2 className="font-display mt-12 text-2xl">Repositories</h2>
          <p className="text-ink-2 mt-2 mb-5 max-w-2xl text-sm">
            The most starred repositories with a push in the last 180 days and at least 5
            pull requests.
          </p>
          <RepoTable rows={measured.length > 0 ? measured : stats.repos} />
          {measured.length > 0 && quiet.length > 0 ? (
            <details className="border-hair group mt-4 rounded-2xl border px-5 py-4">
              <summary className="text-ink-2 hover:text-ink cursor-pointer text-sm">
                {quiet.length} more {quiet.length === 1 ? "repository" : "repositories"}{" "}
                with too few outside pull requests to measure
              </summary>
              <ul className="mt-4 flex flex-wrap gap-2">
                {quiet.map((row) => (
                  <li key={row.id}>
                    <Link
                      href={`/repo/${row.id}`}
                      className="border-hair-strong text-ink-2 hover:text-ink inline-flex min-h-8 items-center rounded-full border px-3 font-mono text-xs transition-colors"
                    >
                      {row.id}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </>
      )}
    </article>
  );
}
