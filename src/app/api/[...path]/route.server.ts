import { handle } from "@/platform/core/router";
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

async function respond(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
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
