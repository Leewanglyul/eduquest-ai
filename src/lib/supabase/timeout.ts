/**
 * Every server-side call to Supabase ends: without a limit a hanging connection keeps the page or API call (and the
 * browser behind it) waiting. A caller's own signal still works. An aborted call comes back from supabase-js as an
 * error, which the callers treat as temporary.
 */
export const SUPABASE_TIMEOUT_MS = 10_000;

export const fetchWithTimeout: typeof fetch = (input, init) => {
  const limit = AbortSignal.timeout(SUPABASE_TIMEOUT_MS);
  return fetch(input, { ...init, signal: init?.signal ? AbortSignal.any([init.signal, limit]) : limit });
};
