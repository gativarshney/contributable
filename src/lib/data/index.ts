import {
  PUBLISHED_VERSION,
  type AvailableIssue,
  type IndexRow,
  type RepoDetail,
  type SweepStatus,
} from "@/core/published";
import { DATA_SECONDS, MEMORY_SECONDS, STATUS_SECONDS } from "@/lib/cache";

/**
 * The published index lives on the repository's "data" branch. Pages read it through
 * the framework's fetch cache, so a visit never waits on GitHub's API and never spends
 * any of its allowance.
 */
const DATA_BASE =
  process.env.DATA_BASE_URL?.trim() ||
  "https://raw.githubusercontent.com/gativarshney/contributable/data";

/**
 * The index and the issue list are read by almost every page, and the index is over a
 * megabyte. A server instance keeps the parsed copy: for a few minutes it answers from
 * that copy without reading anything, and after that it reads the file again but parses
 * only if the text changed. Callers treat the result as read-only. Per-repository files
 * are too many to keep.
 *
 * A file that is not there (a repository outside the index) reads as null. A read that
 * fails is a different thing: answers are cached for hours further out, so a failure
 * must never be passed on as "empty" or "not indexed". The kept copy is used if there
 * is one, and otherwise the error is thrown for the caller to decide.
 */
const SHARED = new Set(["index.json", "issues.json"]);
const parsed = new Map<string, { text: string; body: unknown; at: number }>();

async function read<T extends { v?: number }>(
  path: string,
  seconds = DATA_SECONDS,
): Promise<T | null> {
  const current = (body: T) => (body.v === PUBLISHED_VERSION ? body : null);
  const kept = parsed.get(path);
  if (kept && Date.now() - kept.at < MEMORY_SECONDS * 1000)
    return current(kept.body as T);
  try {
    const response = await fetch(`${DATA_BASE}/${path}`, {
      next: { revalidate: seconds },
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    const text = await response.text();
    const body = (kept?.text === text ? kept.body : JSON.parse(text)) as T;
    if (SHARED.has(path)) parsed.set(path, { text, body, at: Date.now() });
    return current(body);
  } catch (error) {
    if (kept) return current(kept.body as T);
    throw error;
  }
}

export interface IndexFile {
  v: number;
  generatedAt: string;
  rows: IndexRow[];
}

/** Every indexed repository. Empty, never an error, while the index is being built. */
export async function getIndex(): Promise<IndexFile> {
  return (
    (await read<IndexFile>("index.json").catch(() => null)) ?? {
      v: PUBLISHED_VERSION,
      generatedAt: new Date(0).toISOString(),
      rows: [],
    }
  );
}

/**
 * One repository's figures, or null when it is not in the index. Throws when the file
 * could not be read, so that a passing failure is not cached as "not indexed".
 */
export async function getRepoDetail(
  owner: string,
  name: string,
): Promise<RepoDetail | null> {
  const safe = /^[A-Za-z0-9_.-]+$/;
  if (!safe.test(owner) || !safe.test(name)) return null;
  return read<RepoDetail>(`repos/${owner.toLowerCase()}/${name.toLowerCase()}.json`);
}

export async function getAvailableIssues(): Promise<AvailableIssue[]> {
  const file = await read<{ v: number; issues: AvailableIssue[] }>("issues.json").catch(
    () => null,
  );
  return file?.issues ?? [];
}

/** Read more often than the rest, so the Status page shows a run soon after it ends. */
export async function getStatus(): Promise<SweepStatus | null> {
  return read<SweepStatus>("status.json", STATUS_SECONDS).catch(() => null);
}
