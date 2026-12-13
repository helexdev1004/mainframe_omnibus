import type { ApiFailure, SessionUser } from "../core/types";
import { BASE_PATH, IS_DEMO } from "../mode";

// How the pages talk to the platform. On a server build this is a request
// to /api; on the demo site the request is answered inside the browser.

/** Fired on window when the platform says the session has ended. */
export const SESSION_ENDED = "mainframe:session-ended";

/** A call that failed. `code` is a key of the dictionaries' `errors`. */
export class ApiProblem extends Error {
  constructor(
    public code: string,
    public status = 0,
    public fields: Record<string, string> = {},
  ) {
    super(code);
  }
}

type Route = `${"GET" | "POST"} /${string}`;

/**
 * Calls the platform: api("GET /portal/wave", { id }) or
 * api("POST /auth/login", { email, password }).
 */
export async function api<T>(route: Route, input?: object): Promise<T> {
  const [method, path] = route.split(" ");
  let status: number;
  let body: unknown;

  try {
    if (IS_DEMO) {
      const { demoHandle } = await import("../demo/runtime");
      const response = await demoHandle({
        method,
        path,
        query: method === "GET" ? ((input ?? {}) as Record<string, string>) : {},
        body: input ?? {},
      });
      ({ status, body } = response);
    } else {
      const query =
        method === "GET" && input ? `?${new URLSearchParams(input as Record<string, string>)}` : "";
      const response = await fetch(`${BASE_PATH}/api${path}/${query}`, {
        method,
        credentials: "same-origin",
        headers: method === "POST" ? { "content-type": "application/json" } : undefined,
        body: method === "POST" ? JSON.stringify(input ?? {}) : undefined,
      });
      status = response.status;
      body = await response.json();
    }
  } catch {
    throw new ApiProblem("network");
  }

  if (status !== 200) {
    const failure = (body as { error?: ApiFailure }).error;
    // the session ended: the header's "My bookings" goes back to "Log in",
    // and an open portal or admin page sends the visitor to log in again
    if (failure?.code === "session") {
      forgetAccount();
      window.dispatchEvent(new Event(SESSION_ENDED));
    }
    throw new ApiProblem(failure?.code ?? "unknown", status, failure?.fields);
  }
  return body as T;
}

/* ------------------------------------------------------------------ */
/* A note that someone is logged in                                    */
/*                                                                     */
/* The public pages are static, so they cannot know who is visiting.   */
/* Logging in leaves this note in the browser; the header reads it to  */
/* show "My bookings" instead of "Log in". It is a hint for the menu   */
/* only: what a visitor may see or do is always decided by the API.    */
/* ------------------------------------------------------------------ */
const ACCOUNT_KEY = "mainframe:account";

export type AccountNote = { name: string; role: SessionUser["role"] };

export function rememberAccount(user: SessionUser) {
  try {
    const note: AccountNote = { name: user.firstName, role: user.role };
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(note));
  } catch {
    // no storage: the header keeps saying "Log in", which still works
  }
}

export function forgetAccount() {
  try {
    localStorage.removeItem(ACCOUNT_KEY);
  } catch {
    // nothing to forget
  }
}

export function readAccount(): AccountNote | null {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNT_KEY) ?? "null") as AccountNote | null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Messages                                                            */
/* ------------------------------------------------------------------ */
type ErrorCopy = { unknown: string; field: { required: string } } & Record<string, unknown>;

/** The message for a failed call, from the dictionaries' `errors`. */
export function problemText(copy: ErrorCopy, error: unknown) {
  const code = error instanceof ApiProblem ? error.code : "unknown";
  const text = copy[code];
  return typeof text === "string" ? text : copy.unknown;
}

/** The message under a field the API found wrong. */
export function fieldText(copy: ErrorCopy, code: string | undefined) {
  if (!code) return null;
  const text = (copy.field as Record<string, string>)[code];
  return text ?? copy.field.required;
}
