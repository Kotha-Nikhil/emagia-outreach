import { NextRequest, NextResponse } from "next/server";

/** Default matches `npm run agents:dev` (uvicorn --host 127.0.0.1) — `localhost` can hit IPv6 ::1 and fail. */
const upstreamBase =
  process.env.AGENTS_API_URL ||
  process.env.NEXT_PUBLIC_AGENTS_API_URL ||
  "http://127.0.0.1:8000";

function targetUrl(pathSegments: string[] | undefined, search: string): string {
  const path = (pathSegments ?? []).join("/");
  const base = upstreamBase.replace(/\/$/, "");
  const prefix = `${base}/api/v1`;
  return path ? `${prefix}/${path}${search}` : `${prefix}${search}`;
}

async function proxy(req: NextRequest, ctx: { params: Promise<{ path?: string[] }> }) {
  const { path } = await ctx.params;
  const url = new URL(req.url);
  const target = targetUrl(path, url.search);

  const headers = new Headers();
  const contentType = req.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);
  const auth = req.headers.get("authorization");
  if (auth) headers.set("authorization", auth);

  const init: RequestInit = {
    method: req.method,
    headers,
    redirect: "manual",
  };

  if (req.method !== "GET" && req.method !== "HEAD") {
    const body = await req.arrayBuffer();
    if (body.byteLength > 0) init.body = body;
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, init);
  } catch (e) {
    console.error("[api/agents] upstream unreachable:", target, e);
    return NextResponse.json(
      { error: "Agents backend unreachable", detail: String(e) },
      { status: 502 },
    );
  }

  const outHeaders = new Headers();
  const ct = upstream.headers.get("content-type");
  if (ct) outHeaders.set("content-type", ct);
  const cache = upstream.headers.get("cache-control");
  if (cache) outHeaders.set("cache-control", cache);

  return new NextResponse(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: outHeaders,
  });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const HEAD = proxy;
