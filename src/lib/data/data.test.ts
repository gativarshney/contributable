import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PUBLISHED_VERSION } from "@/core/published";
import { DATA_SECONDS, MEMORY_SECONDS, STATUS_SECONDS } from "@/lib/cache";

const index = (generatedAt: string) =>
  JSON.stringify({ v: PUBLISHED_VERSION, generatedAt, rows: [] });

type Options = { next?: { revalidate?: number } };
let fetched: ReturnType<
  typeof vi.fn<(url: string, options?: Options) => Promise<Response>>
>;
let body: string;

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  body = index("2026-12-01T00:00:00.000Z");
  fetched = vi.fn(async () => new Response(body));
  vi.stubGlobal("fetch", fetched);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("reading the published data", () => {
  it("answers from the parsed copy for a few minutes, then reads again", async () => {
    const { getIndex } = await import("./index");
    const first = await getIndex();
    expect(await getIndex()).toBe(first);
    expect(fetched).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(MEMORY_SECONDS * 1000 - 1);
    await getIndex();
    expect(fetched).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1);
    // The same text: read again, but not parsed again.
    expect(await getIndex()).toBe(first);
    expect(fetched).toHaveBeenCalledTimes(2);
  });

  it("picks up a new snapshot once the kept copy has aged", async () => {
    const { getIndex } = await import("./index");
    expect((await getIndex()).generatedAt).toBe("2026-12-01T00:00:00.000Z");
    body = index("2026-12-01T06:00:00.000Z");
    vi.advanceTimersByTime(MEMORY_SECONDS * 1000);
    expect((await getIndex()).generatedAt).toBe("2026-12-01T06:00:00.000Z");
  });

  it("asks the fetch cache for the index hourly and for the status far sooner", async () => {
    const { getIndex, getStatus } = await import("./index");
    await getIndex();
    await getStatus();
    const seconds = (file: string) =>
      fetched.mock.calls.find(([url]) => url.endsWith(file))?.[1]?.next?.revalidate;
    expect(seconds("index.json")).toBe(DATA_SECONDS);
    expect(seconds("status.json")).toBe(STATUS_SECONDS);
    expect(STATUS_SECONDS).toBeLessThan(DATA_SECONDS);
  });

  it("never keeps the status or a single repository in memory", async () => {
    const { getStatus, getRepoDetail } = await import("./index");
    await getStatus();
    await getStatus();
    await getRepoDetail("a", "b");
    await getRepoDetail("a", "b");
    expect(fetched).toHaveBeenCalledTimes(4);
  });

  it("returns an empty index, not an error, when the first read fails", async () => {
    fetched.mockResolvedValueOnce(new Response("nope", { status: 500 }));
    const { getIndex } = await import("./index");
    expect((await getIndex()).rows).toEqual([]);
  });

  it("keeps serving the last good index when a later read fails", async () => {
    const { getIndex } = await import("./index");
    const good = await getIndex();
    vi.advanceTimersByTime(MEMORY_SECONDS * 1000);
    fetched.mockResolvedValueOnce(new Response("busy", { status: 503 }));
    expect(await getIndex()).toBe(good);
    vi.advanceTimersByTime(MEMORY_SECONDS * 1000);
    fetched.mockRejectedValueOnce(new Error("network"));
    expect(await getIndex()).toBe(good);
  });

  it("tells a repository outside the index apart from a read that failed", async () => {
    const { getRepoDetail } = await import("./index");
    fetched.mockResolvedValueOnce(new Response("Not Found", { status: 404 }));
    expect(await getRepoDetail("a", "b")).toBeNull();
    fetched.mockResolvedValueOnce(new Response("busy", { status: 503 }));
    await expect(getRepoDetail("a", "b")).rejects.toThrow();
    fetched.mockRejectedValueOnce(new Error("network"));
    await expect(getRepoDetail("a", "b")).rejects.toThrow();
  });

  it("reports no status, not an error, when the status cannot be read", async () => {
    fetched.mockResolvedValueOnce(new Response("busy", { status: 503 }));
    const { getStatus } = await import("./index");
    expect(await getStatus()).toBeNull();
  });
});
