/**
 * Browser side of the play API: JSON over fetch to /student/crosswords/<assignment>/api/<name>.
 * Three kinds of "no" (H-2), because the board must react differently:
 *  - "offline": the network failed, no answer came in time, or the server is in trouble (5xx, or 408/429 without one of
 *    our codes). Nothing was decided; try again later;
 *  - "signedOut": the session ended or the password must be changed first. What was typed is kept; signing in fixes it;
 *  - "rejected": the play rules (or the server) really refused, with the stable code.
 * Every request ends (H-3): an answer that never comes would otherwise stop saving and team sync without a word.
 * No student or attempt id is sent: the server derives both from the session and the URL. `owner` is the opaque tag the
 * server put in the payload; it only lets the server refuse a screen left open by another student.
 */
import { PLAY_ERROR_CODES, type PlayErrorCode, type TeamState } from "@/features/crossword/play/types";
import type { SaveRequest, SendOutcome } from "./save-queue";
import type { PollOutcome } from "./team-poller";

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; kind: "offline" }
  | { ok: false; kind: "signedOut" }
  | { ok: false; kind: "rejected"; code: PlayErrorCode | null; status: number; seconds?: number };

const codeOf = (value: unknown): PlayErrorCode | null =>
  typeof value === "string" && (PLAY_ERROR_CODES as readonly string[]).includes(value) ? (value as PlayErrorCode) : null;

/** A poll comes round again in seconds; a save or a tool waits a little longer for a slow school network. */
export const POLL_TIMEOUT_MS = 8_000;
export const CALL_TIMEOUT_MS = 15_000;

export async function callPlay<T>(
  assignmentId: string,
  name: "state" | "save" | "check" | "reveal" | "chosung" | "submit" | "team-state" | "help",
  body?: object,
  options: { keepalive?: boolean; known?: number | null; owner?: string } = {},
): Promise<ApiResult<T>> {
  const query = name === "team-state" && typeof options.known === "number" ? `?known=${options.known}` : "";
  const url = `/student/crosswords/${assignmentId}/api/${name}${query}`;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (options.owner) headers["x-play-owner"] = options.owner;
  const abort = new AbortController();
  const limit = setTimeout(() => abort.abort(), name === "team-state" ? POLL_TIMEOUT_MS : CALL_TIMEOUT_MS);
  let res: Response;
  let json: unknown = null;
  try {
    res = await fetch(url, {
      method: body === undefined ? "GET" : "POST",
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      keepalive: options.keepalive === true,
      cache: "no-store",
      credentials: "same-origin",
      signal: abort.signal,
    });
    if (res.status >= 500 || res.status === 0) return { ok: false, kind: "offline" };
    const text = await res.text(); // a body that stops half way is a network failure, not an empty answer
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  } catch {
    return { ok: false, kind: "offline" };
  } finally {
    clearTimeout(limit);
  }
  if (res.ok && json === null) return { ok: false, kind: "offline" }; // a portal or proxy page instead of our answer
  if (res.ok) return { ok: true, data: json as T };
  const err = json as { error?: unknown; retryAfterSeconds?: unknown; reason?: unknown } | null;
  if (res.status === 401 || err?.reason === "PASSWORD_CHANGE") return { ok: false, kind: "signedOut" };
  if ((res.status === 408 || res.status === 429) && codeOf(err?.error) === null) return { ok: false, kind: "offline" };
  return {
    ok: false,
    kind: "rejected",
    code: codeOf(err?.error),
    status: res.status,
    seconds: typeof err?.retryAfterSeconds === "number" ? err.retryAfterSeconds : undefined,
  };
}

/** The SaveQueue's sender: exactly { patch, activeMs } goes out, plus `expected` from a team board. */
export function makeSaveSender(assignmentId: string, owner?: string) {
  return async (request: SaveRequest, options: { keepalive: boolean }): Promise<SendOutcome> => {
    const r = await callPlay<{ revision: number; conflicts?: unknown }>(
      assignmentId,
      "save",
      { patch: request.patch, activeMs: request.activeMs, ...(request.expected ? { expected: request.expected } : {}) },
      { ...options, owner },
    );
    if (r.ok) {
      const conflicts = Array.isArray(r.data.conflicts) ? r.data.conflicts.map(String) : [];
      return { kind: "ok", revision: Number(r.data.revision), ...(conflicts.length > 0 ? { conflicts } : {}) };
    }
    if (r.kind !== "rejected") return { kind: r.kind };
    return { kind: "rejected", code: r.code };
  };
}

/**
 * The TeamPoller's fetch: GET team-state with the revision this browser knows. An ended session is a failure to retry,
 * not a refusal: polling goes on once the student has signed in again.
 */
export function makeTeamStateFetcher(assignmentId: string, owner?: string) {
  return async (known: number | null): Promise<PollOutcome> => {
    const r = await callPlay<TeamState>(assignmentId, "team-state", undefined, { known, owner });
    if (r.ok) return { kind: "ok", state: r.data };
    if (r.kind !== "rejected") return { kind: "offline" };
    return { kind: "rejected", code: r.code };
  };
}
