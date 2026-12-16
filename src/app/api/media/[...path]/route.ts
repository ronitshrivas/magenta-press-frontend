import { NextRequest, NextResponse } from "next/server";
import { API_BASE } from "@/lib/server/backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NOT_FOUND = () => new NextResponse(null, { status: 404 });

async function serve(_request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const segments = (await params).path;
  if (segments.length !== 2 || segments[0] !== "uploads" || !/^[a-f0-9]{32}\.(jpg|png|webp|gif)$/i.test(segments[1])) return NOT_FOUND();

  try {
    const upstream = await fetch(`${API_BASE}/uploads/${segments[1]}`, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
    if (!upstream.ok || !upstream.body) return NOT_FOUND();
    return new NextResponse(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": upstream.headers.get("content-type") || "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse(null, { status: 502 });
  }
}

export { serve as GET };
