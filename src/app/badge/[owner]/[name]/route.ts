import { isBadgeMetric, isBadgeStyle } from "@/lib/badge/embed";
import { badgeText, cleanLabel, renderBadge } from "@/lib/badge/render";
import { getRepoDetail } from "@/lib/data";

/**
 * GET /badge/{owner}/{name}?metric=&style=&label=&logo=0
 * A README badge. Shows "not enough data" instead of guessing.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ owner: string; name: string }> },
) {
  const { owner, name } = await params;
  const query = new URL(request.url).searchParams;
  const metric = query.get("metric");
  const style = query.get("style");
  const text = badgeText(
    // A badge that fails to load is a broken image in a README: show "not indexed".
    await getRepoDetail(owner, name).catch(() => null),
    isBadgeMetric(metric) ? metric : "reply",
  );
  const svg = renderBadge(
    { ...text, label: cleanLabel(query.get("label")) ?? text.label },
    { style: isBadgeStyle(style) ? style : "flat", logo: query.get("logo") !== "0" },
  );
  return new Response(svg, {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
