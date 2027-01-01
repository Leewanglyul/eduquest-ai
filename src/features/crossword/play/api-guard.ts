import "server-only";

import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { requireActiveProfile } from "@/features/identity/service";
import { isCollabPlayEnabled, isCrosswordPlayEnabled } from "@/lib/flags";
import { IdentityError } from "@/features/identity/errors";
import { studentMustChangePassword } from "@/lib/rbac/student-guard";
import { TemporaryError, technicalCode } from "@/lib/temporary-error";
import { getStudentIdForProfile } from "./access";
import { PlayError } from "./errors";
import { playMessage } from "./messages";
import { OWNER_HEADER, ownerTag } from "./owner";
import type { PlayErrorCode } from "./types";

/** Every play response is private and never cached. */
const HEADERS = { "Cache-Control": "no-store, max-age=0", Pragma: "no-cache", "X-Content-Type-Options": "nosniff" } as const;

export function jsonOk(data: unknown, status = 200): Response {
  return NextResponse.json(data, { status, headers: HEADERS });
}

export function jsonError(error: string, status: number, extra: Record<string, unknown> = {}): Response {
  return NextResponse.json({ error, ...extra }, { status, headers: HEADERS });
}

const STATUS: Record<PlayErrorCode, number> = {
  NOT_FOUND: 404,
  NOT_OPEN_YET: 409,
  CLOSED: 409,
  READONLY: 409,
  BAD_CELL: 400,
  BAD_CHAR: 400,
  BAD_PATCH: 400,
  PATCH_TOO_LARGE: 413,
  LOCKED_CELL: 409,
  STALE: 409,
  CHECK_NOT_ALLOWED: 403,
  CHECK_LIMIT: 403,
  CHECK_RATE: 429,
  REVEAL_NOT_ALLOWED: 403,
  REVEAL_LIMIT: 403,
  CHOSUNG_NOT_ALLOWED: 403,
  CHOSUNG_UNAVAILABLE: 409,
  SUBMIT_COOLDOWN: 429,
  NO_TEAM: 409,
  HELP_COOLDOWN: 429,
};

/**
 * Same-origin only: a cross-site page must not be able to act as the student.
 * Browsers send Sec-Fetch-Site only to secure contexts (https, localhost). Over plain http on a LAN address (a school
 * test run) it is absent, so the Origin header is compared with the Host the browser used. request.url is NOT used for
 * this: behind `next start -H 0.0.0.0` it carries the bind address, not the address the browser typed.
 */
export function isSameOrigin(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site !== null) return site === "same-origin" || site === "none";
  const origin = request.headers.get("origin");
  if (origin === null) return request.method === "GET";
  try {
    const host = request.headers.get("host") ?? new URL(request.url).host;
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** The largest honest body is a 225-cell patch with its expected letters, well under this. */
export const MAX_BODY_BYTES = 32 * 1024;

/** The body as text, or null as soon as it is larger than `max` (Content-Length may be absent or wrong). */
async function readLimited(request: Request, max: number): Promise<string | null> {
  if (Number(request.headers.get("content-length") ?? 0) > max) return null;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

type RouteContext = { params: Promise<{ assignmentId: string }> };

/**
 * One wrapper for all play handlers: the feature flag (404 when off), same-origin check, session-derived identity (a signed-in, active student
 * who finished the forced password change), then the size limit and strict validation of the body, the service call, and errors turned into short JSON
 * that never carries an expected value or a database message. The team handlers (team-state, help) pass `team: true`:
 * they are also behind the team-play switch, checked just as early.
 */
export async function playRoute<B>(
  request: Request,
  context: RouteContext,
  options: { method: "GET" | "POST"; body?: ZodType<B>; team?: boolean },
  run: (ctx: { studentId: string; assignmentId: string; body: B; url: URL }) => Promise<unknown>,
): Promise<Response> {
  // Release gate (m2/12 F-1): with Student Play off, every play endpoint behaves as if it did not exist, like the pages.
  // First on purpose: no body, cookie, session or database is touched, and the answer says nothing about the feature.
  if (!isCrosswordPlayEnabled()) return jsonError("NOT_FOUND", 404);
  if (options.team === true && !isCollabPlayEnabled()) return jsonError("NOT_FOUND", 404);

  if (request.method !== options.method) return jsonError("METHOD_NOT_ALLOWED", 405);
  if (!isSameOrigin(request)) return jsonError("FORBIDDEN", 403);

  const requestId = crypto.randomUUID();
  try {
    // Who is asking comes before what they send: an unauthenticated caller never gets a body read or parsed (M-3).
    const profile = await requireActiveProfile();
    if (profile.role !== "student") return jsonError("FORBIDDEN", 403);
    // PASSWORD_CHANGE lets the board keep the letters: the student finishes the change and comes back to this screen
    if (await studentMustChangePassword(profile.id)) return jsonError("FORBIDDEN", 403, { reason: "PASSWORD_CHANGE" });
    const studentId = await getStudentIdForProfile(profile.id);
    const { assignmentId } = await context.params;
    // A board opened by another student of this device (see PlayPayload.owner) must not act for the one signed in now.
    const owner = request.headers.get(OWNER_HEADER);
    if (owner !== null && owner !== ownerTag(studentId, assignmentId)) return jsonError("OTHER_STUDENT", 403);

    let body = undefined as B;
    if (options.body) {
      if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) {
        return jsonError("UNSUPPORTED_MEDIA_TYPE", 415);
      }
      const text = await readLimited(request, MAX_BODY_BYTES);
      if (text === null) return jsonError("PAYLOAD_TOO_LARGE", 413);
      let raw: unknown;
      try {
        raw = JSON.parse(text);
      } catch {
        return jsonError("BAD_REQUEST", 400);
      }
      const parsed = options.body.safeParse(raw);
      if (!parsed.success) return jsonError("BAD_REQUEST", 400);
      body = parsed.data;
    }
    return jsonOk(await run({ studentId, assignmentId, body, url: new URL(request.url) }));
  } catch (err) {
    if (err instanceof PlayError) {
      return jsonError(err.code, STATUS[err.code], {
        message: playMessage(err.code, err.seconds),
        ...(err.seconds !== undefined ? { retryAfterSeconds: err.seconds } : {}),
      });
    }
    if (err instanceof IdentityError) {
      return jsonError(err.code === "UNAUTHENTICATED" ? "UNAUTHENTICATED" : "FORBIDDEN", err.code === "UNAUTHENTICATED" ? 401 : 403);
    }
    // Anything else is an outage or a bug: say nothing about it. The log gets the endpoint, a technical code and a random
    // request number, never a message, a URL, a cell, a letter or anything about the student.
    const temporary = err instanceof TemporaryError;
    console.error("[play] request failed", {
      endpoint: new URL(request.url).pathname.split("/").pop(),
      kind: temporary ? "temporary" : "unexpected",
      code: technicalCode(err),
      requestId,
    });
    const res = temporary ? jsonError("TEMPORARY", 503) : jsonError("SERVER_ERROR", 500);
    res.headers.set("X-Request-Id", requestId);
    if (temporary) res.headers.set("Retry-After", "2");
    return res;
  }
}
