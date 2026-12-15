import { ApiError } from "@/platform/core/context";
import { fromCal as meetingFromCal } from "@/platform/core/meetings";
import { handle } from "@/platform/core/router";
import { isFromCal } from "@/platform/server/cal";
import { serverContext, sessionCookie } from "@/platform/server/runtime";

// The platform's API on a server: /api/<anything> is answered by the request
// handlers in src/platform/core.
//
// This file is named route.SERVER.ts on purpose. next.config.ts only treats
// ".server.ts" files as routes when the site is built to run on a server; in
// the static build for GitHub Pages this file is ignored (a static site
// cannot have an API), and the pages run the same handlers in the browser.

export const dynamic = "force-dynamic";

const json = (status: number, body: unknown, headers?: Headers) => {
  const all = headers ?? new Headers();
  all.set("content-type", "application/json; charset=utf-8");
  all.set("cache-control", "no-store");
  return new Response(JSON.stringify(body), { status, headers: all });
};

const failure = (status: number, code: string) => json(status, { error: { code } });

/**
 * Cal.com telling the platform about a booking on Ray's page. It comes from
 * Cal.com's servers, not from our pages, so instead of the same-site check
 * it must carry Cal.com's signature.
 */
async function fromCal(request: Request) {
  const raw = await request.text();
  if (!isFromCal(raw, request.headers.get("x-cal-signature-256"), process.env.CAL_WEBHOOK_SECRET)) {
    return failure(401, "forbidden");
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return failure(400, "invalid");
  }
  try {
    return json(200, await meetingFromCal(await serverContext(request), body));
  } catch (error) {
    if (error instanceof ApiError) return failure(error.status, error.code);
    console.error("[omnibus] Cal.com webhook failed:", error);
    return failure(500, "unknown");
  }
}

async function respond(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  if (request.method === "POST" && path.join("/") === "webhooks/cal") return fromCal(request);
  const url = new URL(request.url);
  let body: unknown;

  if (request.method === "POST") {
    // Sessions are cookies, so a change must come from our own pages: other
    // sites cannot send JSON with a matching Origin.
    const origin = request.headers.get("origin");
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    if (origin && new URL(origin).host !== host) return failure(403, "forbidden");
    if (!request.headers.get("content-type")?.includes("application/json")) {
      return failure(415, "invalid");
    }
    try {
      body = await request.json();
    } catch {
      return failure(400, "invalid");
    }
  }

  try {
    const ctx = await serverContext(request);
    const response = await handle(ctx, {
      method: request.method,
      path: `/${path.join("/")}`,
      query: Object.fromEntries(url.searchParams),
      body,
    });
    const headers = new Headers();
    if (ctx.out.session !== undefined) headers.set("set-cookie", sessionCookie(ctx.out.session));
    return json(response.status, response.body, headers);
  } catch (error) {
    console.error("[omnibus] request failed:", error);
    return failure(500, "unknown");
  }
}

export { respond as GET, respond as POST };
