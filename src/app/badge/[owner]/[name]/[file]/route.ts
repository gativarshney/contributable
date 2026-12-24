import { isBadgeMetric } from "@/lib/badge/embed";
import { badgeText, renderCard, shieldsEndpoint } from "@/lib/badge/render";
import { getRepoDetail } from "@/lib/data";

const CACHE = "public, s-maxage=3600, stale-while-revalidate=86400";

/**
 * GET /badge/{owner}/{name}/card?theme=dark|light  the stats card for a README
 * GET /badge/{owner}/{name}/{metric}.json          the same figure for shields.io
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ owner: string; name: string; file: string }> },
) {
  const { owner, name, file } = await params;
  // A badge that fails to load is a broken image in a README: show "not indexed".
  const detail = await getRepoDetail(owner, name).catch(() => null);

  if (file === "card" || file === "card.svg") {
    const theme =
      new URL(request.url).searchParams.get("theme") === "light" ? "light" : "dark";
    const id = detail ? `${detail.owner}/${detail.name}` : `${owner}/${name}`;
    return new Response(renderCard(id, detail, theme), {
      headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": CACHE },
    });
  }

  const metric = file.endsWith(".json") ? file.slice(0, -5) : null;
  if (!isBadgeMetric(metric)) return new Response("Not found", { status: 404 });
  return Response.json(shieldsEndpoint(badgeText(detail, metric)), {
    headers: { "access-control-allow-origin": "*", "cache-control": CACHE },
  });
}
