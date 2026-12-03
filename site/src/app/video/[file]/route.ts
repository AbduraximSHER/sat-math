import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse } from "next/server";
import { parseRange, slice } from "@/lib/range";
import { videoBytes } from "@/lib/videos";

/**
 * Serves the lesson videos with HTTP Range support.
 *
 * Cloudflare's static-assets layer answers every request with the whole file and
 * never sends Accept-Ranges, so a browser cannot seek: jumping ahead snaps back
 * to the start. This route reads the file from the assets binding as a stream
 * and returns only the requested bytes (206), so seeking works.
 * The files themselves stay in public/videos (each must stay under 25 MiB).
 */
const TYPES: Record<string, string> = { mp4: "video/mp4", jpg: "image/jpeg" };

type AssetFetcher = { fetch(request: Request): Promise<Response> };

function assetFetcher(): AssetFetcher {
  try {
    const assets = (getCloudflareContext().env as unknown as { ASSETS?: AssetFetcher }).ASSETS;
    if (assets) return assets;
  } catch {
    // plain `next dev` / `next start`: fall through to the public folder over HTTP
  }
  return { fetch: (request) => fetch(request) };
}

export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const extension = /^[\w.-]+\.(mp4|jpg)$/.exec(file)?.[1];
  if (!extension) return new NextResponse("Not found", { status: 404 });

  const origin = new URL(request.url).origin;
  const assetUrl = `${origin}/videos/${file}`;
  const asset = await assetFetcher().fetch(new Request(assetUrl));
  if (!asset.ok || !asset.body) return new NextResponse("Not found", { status: 404 });

  // The assets binding streams without Content-Length, so the size comes from the
  // table in lib/videos.ts (a test keeps it equal to the real file size).
  let size = Number(asset.headers.get("content-length"));
  if (!(size > 0)) size = videoBytes(file) ?? 0;
  const headers: Record<string, string> = {
    "Content-Type": TYPES[extension],
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=3600",
  };
  const rangeHeader = request.headers.get("range");
  if (!rangeHeader || !Number.isFinite(size) || size <= 0) {
    return new Response(asset.body, { status: 200, headers: { ...headers, ...(size > 0 ? { "Content-Length": String(size) } : {}) } });
  }

  const range = parseRange(rangeHeader, size);
  if (!range) {
    void asset.body.cancel();
    return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${size}` } });
  }
  const [start, end] = range;
  return new Response(slice(asset.body, start, end), {
    status: 206,
    headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
  });
}
