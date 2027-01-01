/**
 * Something the student or teacher did nothing wrong for: the Auth server or the database did not answer, answered 5xx
 * or asked to slow down. It is never turned into "signed out" or "not found"; the play API answers 503 and the browser
 * keeps what was typed and tries again. `code` is the technical code only (for the log), never a message or a value.
 */
export class TemporaryError extends Error {
  constructor(public readonly code: string) {
    super("TEMPORARY");
    this.name = "TemporaryError";
  }
}

/** A short technical code for the log, from any error shape; anything that is not code-like becomes "UNKNOWN". */
export function technicalCode(error: unknown): string {
  const e = error as { code?: unknown; status?: unknown; name?: unknown } | null | undefined;
  for (const v of [e?.code, e?.status, e?.name]) {
    const s = typeof v === "number" ? String(v) : v;
    if (typeof s === "string" && /^[A-Za-z0-9_]{1,40}$/.test(s)) return s;
  }
  return "UNKNOWN";
}
