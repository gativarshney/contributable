import { describe, expect, it, vi } from "vitest";
import { analyzeRepository, toReportError } from "@/lib/report/run";
import { createGitHubClient, GitHubError, parseLinkHeader } from "./client";
import {
  fetchComments,
  fetchCommits,
  fetchCommunityFiles,
  fetchReleases,
  fetchIssuesAndPulls,
  fetchOpenPullRequestCount,
  fetchRepository,
  fetchStarterIssues,
  normalizeIssue,
} from "./fetchers";
import { parseRepoInput } from "./parse";

describe("parseRepoInput", () => {
  it.each([
    ["https://github.com/vercel/next.js", "vercel", "next.js"],
    ["http://www.github.com/facebook/react/", "facebook", "react"],
    ["github.com/sindresorhus/ky", "sindresorhus", "ky"],
    ["https://github.com/vercel/next.js/tree/canary/packages", "vercel", "next.js"],
    ["https://github.com/nodejs/node.git", "nodejs", "node"],
    ["git@github.com:torvalds/linux.git", "torvalds", "linux"],
    ["  rust-lang/rust  ", "rust-lang", "rust"],
    ["https://github.com/a/b?tab=readme#top", "a", "b"],
    ["ssh://git@github.com/vercel/next.js.git", "vercel", "next.js"],
    ["vercel/next.js/tree/canary", "vercel", "next.js"],
    ["git clone https://github.com/vercel/next.js.git", "vercel", "next.js"],
    ["gh repo clone vercel/next.js", "vercel", "next.js"],
    ["vercel / next.js", "vercel", "next.js"],
    ["vercel/next.js.", "vercel", "next.js"],
    ["<https://github.com/vercel/next.js>", "vercel", "next.js"],
    ["[DaCe](https://github.com/spcl/dace)", "spcl", "dace"],
    ["[DaCe source](<https://github.com/spcl/dace/tree/main>)", "spcl", "dace"],
    ["m.github.com/vercel/next.js", "vercel", "next.js"],
  ])("accepts %s", (input, owner, name) => {
    expect(parseRepoInput(input)).toEqual({ ok: true, ref: { owner, name } });
  });

  it.each([
    ["", "empty"],
    ["   ", "empty"],
    ["https://gitlab.com/group/project", "not_github"],
    ["[Project](https://gitlab.com/group/project)", "not_github"],
    ["https://github.com/vercel", "account"],
    ["https://github.com/", "malformed"],
    ["https://github.com/settings/profile", "malformed"],
    ["https://github.com/-bad/repo", "malformed"],
    ["https://github.com/owner/..", "malformed"],
    ["not a url", "malformed"],
    ["notaurl", "malformed"],
    ["ftp://github.com/a/b", "malformed"],
    ["javascript:alert(1)", "malformed"],
  ])("rejects %j as %s", (input, reason) => {
    expect(parseRepoInput(input)).toEqual({ ok: false, reason });
  });
});

describe("parseLinkHeader", () => {
  it("reads next and last page", () => {
    const header =
      '<https://api.github.com/repositories/1/pulls?state=open&per_page=1&page=2>; rel="next", <https://api.github.com/repositories/1/pulls?state=open&per_page=1&page=412>; rel="last"';
    expect(parseLinkHeader(header)).toEqual({ hasNext: true, lastPage: 412 });
    expect(parseLinkHeader(null)).toEqual({ hasNext: false, lastPage: null });
  });
});

type Route = { status?: number; body?: unknown; headers?: Record<string, string> };

/** A fetch stand-in that answers by URL substring and records what was requested. */
function fakeFetch(routes: Record<string, Route | ((url: URL) => Route)>) {
  const calls: URL[] = [];
  const impl = vi.fn(async (input: URL | RequestInfo) => {
    const url = new URL(String(input));
    calls.push(url);
    const key = Object.keys(routes).find((k) => url.pathname.endsWith(k));
    const route = key ? routes[key] : { status: 404, body: {} };
    const {
      status = 200,
      body = [],
      headers = {},
    } = typeof route === "function" ? route(url) : route;
    return new Response(JSON.stringify(body), { status, headers });
  });
  return { fetch: impl as unknown as typeof fetch, calls };
}

const ref = { owner: "acme", name: "widget" };
const since = "2026-01-01T00:00:00Z";

describe("GitHub client", () => {
  it("maps HTTP failures to error codes", async () => {
    const cases: [Route, string][] = [
      [{ status: 404 }, "not_found"],
      [
        {
          status: 403,
          headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1790000000" },
        },
        "rate_limited",
      ],
      [{ status: 429, headers: { "retry-after": "30" } }, "rate_limited"],
      [{ status: 409 }, "empty"],
      [{ status: 410 }, "gone"],
      [{ status: 403 }, "too_large"],
      [{ status: 502 }, "unavailable"],
    ];
    for (const [route, code] of cases) {
      const client = createGitHubClient({ fetch: fakeFetch({ "/x": route }).fetch });
      await expect(client.get("/x")).rejects.toMatchObject({ code });
    }
  });

  it("treats network failures as unavailable and never leaks the cause", async () => {
    const client = createGitHubClient({
      fetch: (async () => {
        throw new TypeError("getaddrinfo ENOTFOUND api.github.com");
      }) as unknown as typeof fetch,
    });
    const error = await client.get("/x").catch((e) => e);
    expect(error).toBeInstanceOf(GitHubError);
    expect(toReportError(error).message).not.toContain("ENOTFOUND");
  });

  it("sends the token only when configured", async () => {
    const { fetch } = fakeFetch({ "/x": { body: {} } });
    await createGitHubClient({ fetch, token: "secret" }).get("/x");
    await createGitHubClient({ fetch }).get("/x");
    const headers = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls.map(
      (call) => call[1].headers.Authorization,
    );
    expect(headers).toEqual(["Bearer secret", undefined]);
  });
});

describe("fetchers", () => {
  it("normalizes repository metadata and tolerates missing fields", async () => {
    const { fetch } = fakeFetch({
      "/repos/acme/widget": {
        body: {
          name: "widget",
          full_name: "acme/widget",
          owner: { login: "acme" },
          html_url: "https://github.com/acme/widget",
          description: "",
          stargazers_count: 12,
          license: { spdx_id: "NOASSERTION", name: "Custom" },
          created_at: "2020-01-01T00:00:00Z",
        },
      },
    });
    const repo = await fetchRepository(createGitHubClient({ fetch }), ref);

    expect(repo).toMatchObject({
      fullName: "acme/widget",
      description: null,
      language: null,
      stars: 12,
      forks: 0,
      license: "Custom",
      topics: [],
      pushedAt: null,
      archived: false,
    });
  });

  it("stops at the page limit and reports how far back the data reaches", async () => {
    const page = (n: number) =>
      Array.from({ length: 2 }, (_, i) => ({
        sha: `p${n}-${i}`,
        commit: {
          committer: { date: `2026-03-0${9 - n}T0${i}:00:00Z` },
          author: { name: "Ana" },
        },
        author: i === 0 ? { login: "ana", type: "User" } : null,
      }));
    const { fetch, calls } = fakeFetch({
      "/commits": (url) => ({
        body: page(Number(url.searchParams.get("page"))),
        headers: { link: '<https://api.github.com/x?page=9>; rel="next"' },
      }),
    });
    const commits = await fetchCommits(createGitHubClient({ fetch }), ref, since, 2);

    expect(calls).toHaveLength(2);
    expect(commits.items).toHaveLength(4);
    expect(commits.complete).toBe(false);
    expect(commits.coveredSince).toBe("2026-03-07T01:00:00Z");
    expect(commits.items[0].author).toBe("ana");
    expect(commits.items[1].author).toBe("Ana");
  });

  it("treats an empty repository as a valid, empty history", async () => {
    const { fetch } = fakeFetch({
      "/commits": { status: 409, body: { message: "Git Repository is empty." } },
    });
    const commits = await fetchCommits(createGitHubClient({ fetch }), ref, since, 3);
    expect(commits).toMatchObject({
      status: "ok",
      items: [],
      complete: true,
      note: "empty",
    });
  });

  it("degrades a single section on failure but aborts on rate limits", async () => {
    const broken = fakeFetch({ "/releases": { status: 502 } });
    const releases = await fetchReleases(
      createGitHubClient({ fetch: broken.fetch }),
      ref,
    );
    expect(releases.status).toBe("unavailable");
    expect(releases.items).toEqual([]);

    const limited = fakeFetch({
      "/releases": { status: 403, headers: { "x-ratelimit-remaining": "0" } },
    });
    await expect(
      fetchReleases(createGitHubClient({ fetch: limited.fetch }), ref),
    ).rejects.toMatchObject({ code: "rate_limited" });
  });

  it("falls back to the pulls endpoint when issues are disabled", async () => {
    const { fetch } = fakeFetch({
      "/issues": { status: 410 },
      "/pulls": {
        body: [
          {
            number: 7,
            title: "Add retry",
            created_at: "2026-02-01T00:00:00Z",
            updated_at: "2026-02-03T00:00:00Z",
            closed_at: "2026-02-03T00:00:00Z",
            merged_at: "2026-02-03T00:00:00Z",
            user: { login: "ana" },
          },
        ],
      },
    });
    const result = await fetchIssuesAndPulls(
      createGitHubClient({ fetch }),
      ref,
      since,
      3,
    );

    expect(result.note).toBe("issues_disabled");
    expect(result.items[0]).toMatchObject({
      number: 7,
      isPullRequest: true,
      mergedAt: "2026-02-03T00:00:00Z",
    });
  });

  it("reads the open pull request total from the pagination header", async () => {
    const many = fakeFetch({
      "/pulls": {
        body: [{}],
        headers: {
          link: '<https://api.github.com/x?page=2>; rel="next", <https://api.github.com/x?page=57>; rel="last"',
        },
      },
    });
    expect(
      await fetchOpenPullRequestCount(createGitHubClient({ fetch: many.fetch }), ref),
    ).toBe(57);

    const none = fakeFetch({ "/pulls": { body: [] } });
    expect(
      await fetchOpenPullRequestCount(createGitHubClient({ fetch: none.fetch }), ref),
    ).toBe(0);
  });
});

describe("contributor data", () => {
  it("classifies authors as team, community or bot", () => {
    const raw = (association: string, user: object) => ({
      number: 1,
      created_at: "2026-02-01T00:00:00Z",
      author_association: association,
      user,
    });
    const of = (association: string, user: object = { login: "ana", type: "User" }) =>
      normalizeIssue(raw(association, user))?.association;

    expect(of("OWNER")).toBe("team");
    expect(of("MEMBER")).toBe("team");
    expect(of("COLLABORATOR")).toBe("team");
    expect(of("CONTRIBUTOR")).toBe("community");
    expect(of("FIRST_TIME_CONTRIBUTOR")).toBe("community");
    expect(of("NONE")).toBe("community");
    expect(of("MEMBER", { login: "release-bot", type: "Bot" })).toBe("bot");
    expect(of("NONE", { login: "dependabot[bot]", type: "User" })).toBe("bot");
  });

  it("links comments to their thread and reports coverage", async () => {
    const { fetch } = fakeFetch({
      "/issues/comments": {
        body: [
          {
            issue_url: "https://api.github.com/repos/acme/widget/issues/42",
            created_at: "2026-03-02T10:00:00Z",
            user: { login: "ana", type: "User" },
          },
          {
            issue_url: "https://api.github.com/repos/acme/widget/issues/7",
            created_at: "2026-03-01T10:00:00Z",
            user: { login: "ci[bot]", type: "Bot" },
          },
          { issue_url: "malformed", created_at: "2026-03-01T09:00:00Z" },
        ],
        headers: { link: '<https://api.github.com/x?page=2>; rel="next"' },
      },
      // Inline review comments reference the pull request instead of an issue.
      "/pulls/comments": {
        body: [
          {
            pull_request_url: "https://api.github.com/repos/acme/widget/pulls/9",
            created_at: "2026-02-20T08:00:00Z",
            author_association: "MEMBER",
            user: { login: "ben", type: "User" },
          },
        ],
      },
    });
    const comments = await fetchComments(createGitHubClient({ fetch }), ref, since, 1);

    expect(comments.items).toEqual([
      {
        issueNumber: 42,
        createdAt: "2026-03-02T10:00:00Z",
        author: "ana",
        association: "community",
      },
      {
        issueNumber: 7,
        createdAt: "2026-03-01T10:00:00Z",
        author: "ci[bot]",
        association: "bot",
      },
      {
        issueNumber: 9,
        createdAt: "2026-02-20T08:00:00Z",
        author: "ben",
        association: "team",
      },
    ]);
    // The conversation list was cut short, so coverage stops where it stops.
    expect(comments.complete).toBe(false);
    expect(comments.coveredSince).toBe("2026-03-01T09:00:00Z");
  });

  it("marks comments unavailable if either list cannot be read", async () => {
    const { fetch } = fakeFetch({ "/issues/comments": { body: [] } });
    const comments = await fetchComments(createGitHubClient({ fetch }), ref, since, 1);
    expect(comments.status).toBe("unavailable");
  });

  it("merges starter labels without duplicates and skips pull requests", async () => {
    const issue = (number: number, extra: object = {}) => ({
      number,
      title: `Issue ${number}`,
      html_url: `https://github.com/acme/widget/issues/${number}`,
      created_at: "2026-02-01T00:00:00Z",
      comments: 2,
      assignees: [],
      ...extra,
    });
    const { fetch, calls } = fakeFetch({
      "/issues": (url) => ({
        body:
          url.searchParams.get("labels") === "good first issue"
            ? [
                issue(1),
                issue(2, { assignees: [{ login: "ana" }] }),
                issue(3, { pull_request: {} }),
              ]
            : [issue(2), issue(4)],
      }),
    });
    const starters = await fetchStarterIssues(createGitHubClient({ fetch }), ref);

    expect(calls.map((c) => c.searchParams.get("labels"))).toEqual([
      "good first issue",
      "help wanted",
    ]);
    expect(starters.items.map((i) => [i.number, i.label, i.assigned])).toEqual([
      [1, "good first issue", false],
      [2, "good first issue", true],
      [4, "help wanted", false],
    ]);
    expect(starters.complete).toBe(true);
  });

  it("reads which community files exist", async () => {
    const { fetch } = fakeFetch({
      "/community/profile": {
        body: {
          files: {
            readme: { html_url: "https://github.com/acme/widget/blob/main/README.md" },
            contributing: null,
            code_of_conduct: {
              url: "https://api.github.com/codes_of_conduct/x",
              html_url: null,
            },
            license: { html_url: "https://github.com/acme/widget/blob/main/LICENSE" },
          },
        },
      },
    });
    const files = await fetchCommunityFiles(createGitHubClient({ fetch }), ref);

    expect(files).toEqual({
      readme: "https://github.com/acme/widget/blob/main/README.md",
      contributing: null,
      codeOfConduct: "https://api.github.com/codes_of_conduct/x",
      license: "https://github.com/acme/widget/blob/main/LICENSE",
      issueTemplate: null,
      pullRequestTemplate: null,
    });
    const missing = fakeFetch({ "/community/profile": { status: 404 } });
    expect(
      await fetchCommunityFiles(createGitHubClient({ fetch: missing.fetch }), ref),
    ).toBeNull();
  });

  it("finds a folder of issue templates the community profile does not report", async () => {
    const folder = fakeFetch({
      "/community/profile": { body: { files: { issue_template: null } } },
      "/contents/.github/ISSUE_TEMPLATE": { body: [{ name: "bug.yml" }] },
    });
    const files = await fetchCommunityFiles(
      createGitHubClient({ fetch: folder.fetch }),
      ref,
    );
    expect(files?.issueTemplate).toBe(
      "https://github.com/acme/widget/tree/HEAD/.github/ISSUE_TEMPLATE",
    );

    const single = fakeFetch({
      "/community/profile": {
        body: { files: { issue_template: { html_url: "https://x.test/template" } } },
      },
    });
    const reported = await fetchCommunityFiles(
      createGitHubClient({ fetch: single.fetch }),
      ref,
    );
    expect(reported?.issueTemplate).toBe("https://x.test/template");
    // The folder is only looked up when the profile reports nothing.
    expect(single.calls).toHaveLength(1);

    const empty = fakeFetch({
      "/community/profile": { body: { files: {} } },
      "/contents/.github/ISSUE_TEMPLATE": { body: [] },
    });
    const none = await fetchCommunityFiles(
      createGitHubClient({ fetch: empty.fetch }),
      ref,
    );
    expect(none?.issueTemplate).toBeNull();
  });

  it("passes a rate limit on the template folder up to the caller", async () => {
    const { fetch } = fakeFetch({
      "/community/profile": { body: { files: {} } },
      "/contents/.github/ISSUE_TEMPLATE": {
        status: 403,
        headers: { "x-ratelimit-remaining": "0" },
      },
    });
    await expect(
      fetchCommunityFiles(createGitHubClient({ fetch }), ref),
    ).rejects.toMatchObject({ code: "rate_limited" });
  });
});

describe("toReportError", () => {
  it("produces user-facing copy for each failure", () => {
    expect(toReportError(new GitHubError("not_found", 404)).message).toMatch(
      /couldn't find that public repository/,
    );
    // A visitor never reads about limits or quotas: the page says it is preparing.
    const limited = toReportError(new GitHubError("rate_limited", 403, 1790000000));
    expect(limited.title).toBe("Preparing this report");
    expect(`${limited.title} ${limited.message}`).not.toMatch(/limit|quota|GitHub/i);
    expect(toReportError(new Error("boom")).code).toBe("unavailable");
  });
});

describe("analyzeRepository", () => {
  it("reads every source, reports each stage and returns a report", async () => {
    const { fetch, calls } = fakeFetch({
      "/repos/acme/widget": {
        body: {
          name: "widget",
          full_name: "acme/widget",
          owner: { login: "acme" },
          created_at: "2020-01-01T00:00:00Z",
          open_issues_count: 4,
          license: { spdx_id: "MIT" },
        },
      },
      "/commits": {
        body: [
          {
            sha: "a1",
            commit: {
              committer: { date: "2026-03-01T10:00:00Z" },
              author: { name: "Ana" },
            },
            author: { login: "ana", type: "User" },
          },
        ],
      },
      "/releases": { body: [] },
      "/issues": { body: [] },
      "/pulls": { body: [] },
      "/issues/comments": { body: [] },
      "/pulls/comments": { body: [] },
      "/community/profile": {
        body: { files: { license: { html_url: "https://x.test" } } },
      },
      "/languages": { body: { TypeScript: 100 } },
    });
    const stages: string[] = [];
    const report = await analyzeRepository(
      ref,
      createGitHubClient({ fetch }),
      (stage) => stages.push(stage),
      new Date("2026-03-02T00:00:00Z"),
    );

    expect(stages[0]).toBe("repository");
    expect(stages.at(-1)).toBe("report");
    expect(new Set(stages).size).toBe(6);
    expect(report.repository.fullName).toBe("acme/widget");
    expect(report.analysis.activity.windows[7].commits).toBe(1);
    expect(report.analysis.stack).toEqual([{ name: "TypeScript", share: 100 }]);
    expect(report.checklist.checks.find((c) => c.id === "license")?.state).toBe("yes");
    // A small repository costs thirteen requests (one more with a contributing guide),
    // which is what makes the free tier viable.
    expect(calls).toHaveLength(13);
  });

  it("throws on a rate limit so the caller can fall back to another allowance", async () => {
    const { fetch } = fakeFetch({
      "/repos/acme/widget": { status: 403, headers: { "x-ratelimit-remaining": "0" } },
    });
    await expect(
      analyzeRepository(ref, createGitHubClient({ fetch })),
    ).rejects.toMatchObject({ code: "rate_limited" });
  });
});
