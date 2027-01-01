import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Stage 1 of the 2027-01 design supplement: H-2 (a passing outage is never a refusal), H-3 (every request ends),
// H-4 (no mark on a letter that was not checked) and H-5 (a teammate's newer letter stays).

const db = vi.hoisted(() => ({
  user: { data: { user: { id: "u1" } }, error: null } as unknown,
  tables: {} as Record<string, unknown>,
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { getUser: async () => db.user }, from: (t: string) => table(t) }),
}));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: () => ({ from: (t: string) => table(t) }) }));
function table(name: string) {
  const end = async () => db.tables[name] ?? { data: null, error: null };
  const q = { select: () => q, eq: () => q, maybeSingle: end, single: end };
  return q;
}

import { CALL_TIMEOUT_MS, POLL_TIMEOUT_MS, callPlay, makeSaveSender, makeTeamStateFetcher } from "@/components/student/play-api";
import { SaveQueue, type QueueSnapshot, type SaveRequest, type SendOutcome } from "@/components/student/save-queue";
import { freshResults } from "@/components/student/team-board";
import { TeamPoller } from "@/components/student/team-poller";
import { MAX_BODY_BYTES, playRoute } from "@/features/crossword/play/api-guard";
import { PlayError, orTemporary } from "@/features/crossword/play/errors";
import { saveBodySchema } from "@/features/crossword/play/schemas";
import { requireAuthenticatedUserId } from "@/features/identity/service";

const profile = { data: { id: "u1", school_id: "s", role: "student", display_name: "x", status: "active" }, error: null };
const dbDown = { data: null, error: { code: "57014", message: "canceling statement: secret-detail" } };

beforeEach(() => {
  db.user = { data: { user: { id: "u1" } }, error: null };
  db.tables = { profiles: profile, students: { data: { id: "st1" }, error: null }, student_accounts: { data: { must_change_password: false }, error: null } };
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("server: an outage is 503, not 401, 403 or 404 (H-2)", () => {
  const run = vi.fn(async () => ({ done: true }));
  const post = (body: BodyInit = JSON.stringify({ patch: {}, activeMs: 0 }), headers: Record<string, string> = {}) =>
    playRoute(
      new Request("http://localhost/student/crosswords/abc/api/save", { method: "POST", headers: { "sec-fetch-site": "same-origin", "content-type": "application/json", ...headers }, body }),
      { params: Promise.resolve({ assignmentId: "abc" }) },
      { method: "POST", body: saveBodySchema },
      run,
    );
  beforeEach(() => run.mockClear());

  const authError = (e: object) => ({ data: { user: null }, error: e });
  it.each([
    ["Auth does not answer", () => { db.user = authError({ name: "AuthRetryableFetchError", status: 0 }); }],
    ["Auth answers 503", () => { db.user = authError({ name: "AuthApiError", status: 503 }); }],
    ["Auth asks to slow down", () => { db.user = authError({ name: "AuthApiError", status: 429 }); }],
    ["a proxy answers instead of Auth", () => { db.user = authError({ name: "AuthUnknownError" }); }],
    ["the students read fails", () => { db.tables.students = dbDown; }],
    ["the account read fails", () => { db.tables.student_accounts = dbDown; }],
  ])("%s", async (_name, breakIt) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    breakIt();
    const res = await post();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "TEMPORARY" });
    expect(res.headers.get("retry-after")).toBe("2");
    expect(run).not.toHaveBeenCalled();
    // M-5: one line with a technical code and a random number; nothing about the student, the puzzle or the cause's text
    expect(log).toHaveBeenCalledTimes(1);
    const [, line] = log.mock.calls[0] as [string, Record<string, string>];
    expect(Object.keys(line).sort()).toEqual(["code", "endpoint", "kind", "requestId"]);
    expect(line.endpoint).toBe("save");
    expect(line.requestId).toBe(res.headers.get("x-request-id"));
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/secret-detail|abc|st1|u1"/);
  });

  it("a missing or expired session is still 401, and no row is still a refusal", async () => {
    db.user = authError({ name: "AuthSessionMissingError", status: 400 });
    expect((await post()).status).toBe(401);
    await expect(requireAuthenticatedUserId()).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    db.user = { data: { user: { id: "u1" } }, error: null };
    db.tables.student_accounts = { data: null, error: null };
    const change = await post();
    expect(change.status).toBe(403);
    expect(await change.json()).toEqual({ error: "FORBIDDEN", reason: "PASSWORD_CHANGE" });
    expect(orTemporary({ data: null, error: { code: "PGRST116" } })).toBeNull();
  });

  it("an unexpected error is 500 and logged without its text; a play refusal is not logged", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    run.mockRejectedValueOnce(new Error("보통 글자 secret-detail"));
    expect((await post()).status).toBe(500);
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/secret-detail|글자/);
    log.mockClear();
    run.mockRejectedValueOnce(new PlayError("CLOSED"));
    expect((await post()).status).toBe(409);
    expect(log).not.toHaveBeenCalled();
  });

  it("M-3: identity first, then the size limit, then the content", async () => {
    db.user = authError({ name: "AuthSessionMissingError", status: 400 });
    expect((await post("not json")).status).toBe(401);
    db.user = { data: { user: { id: "u1" } }, error: null };
    expect((await post("not json")).status).toBe(400);
    expect((await post("x".repeat(MAX_BODY_BYTES + 1))).status).toBe(413);
    const full = Object.fromEntries(Array.from({ length: 225 }, (_, i) => [`${Math.floor(i / 15)},${i % 15}`, "힣"]));
    const body = JSON.stringify({ patch: full, expected: full, activeMs: 30_000 });
    expect(new TextEncoder().encode(body).length).toBeLessThan(MAX_BODY_BYTES);
    expect((await post(body)).status).toBe(200);
  });
});

describe("browser: what each answer means (H-2)", () => {
  const answer = (status: number, body: unknown) => vi.stubGlobal("fetch", vi.fn(async () => new Response(typeof body === "string" ? body : JSON.stringify(body), { status })));
  it.each([
    [503, { error: "TEMPORARY" }, "offline"],
    [500, { error: "SERVER_ERROR" }, "offline"],
    [429, "<html>too many</html>", "offline"],
    [408, "", "offline"],
    [200, "<html>학교 무선망 로그인</html>", "offline"],
    [401, { error: "UNAUTHENTICATED" }, "signedOut"],
    [403, { error: "FORBIDDEN", reason: "PASSWORD_CHANGE" }, "signedOut"],
    [403, { error: "OTHER_STUDENT" }, "rejected"],
    [429, { error: "CHECK_RATE" }, "rejected"],
    [409, { error: "CLOSED" }, "rejected"],
  ])("%i %j is %s", async (status, body, kind) => {
    answer(status, body);
    expect(await callPlay("a", "check", {})).toMatchObject({ ok: false, kind });
  });

  it("the owner tag goes as a header; a team save sends what was seen; conflicts come back", async () => {
    const fetch = vi.fn(async (...args: unknown[]) => { void args; return new Response(JSON.stringify({ revision: 4, filled: 1, conflicts: ["0,0"] })); });
    vi.stubGlobal("fetch", fetch);
    const out = await makeSaveSender("a", "tag")({ patch: { "0,0": "가" }, activeMs: 0, expected: { "0,0": null } }, { keepalive: false });
    expect(out).toEqual({ kind: "ok", revision: 4, conflicts: ["0,0"] });
    const init = fetch.mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>)["x-play-owner"]).toBe("tag");
    expect(JSON.parse(String(init.body))).toEqual({ patch: { "0,0": "가" }, activeMs: 0, expected: { "0,0": null } });
  });
});

describe("browser: a request that is never answered ends (H-3)", () => {
  beforeEach(() => vi.useFakeTimers());
  const hang = () => vi.fn((_url: string, init: RequestInit) => new Promise<Response>((_, reject) => init.signal!.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")))));

  it("team polling goes on, reports the degraded sync after three, and recovers", async () => {
    const fetch = hang();
    vi.stubGlobal("fetch", fetch);
    const health: boolean[] = [];
    const onStop = vi.fn();
    const poller = new TeamPoller({ fetchState: makeTeamStateFetcher("a"), onState: () => "applied", onStop, onHealth: (d) => health.push(d), initialKnown: null });
    poller.start();
    await vi.advanceTimersByTimeAsync(4_000 + 3 * POLL_TIMEOUT_MS + 3_000);
    expect(fetch.mock.calls.length).toBeGreaterThanOrEqual(3);
    expect(health).toEqual([true]);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ revision: 1, status: "in_progress", changed: false, helpOpen: false, used: {} }))));
    await vi.advanceTimersByTimeAsync(60_000);
    expect(health).toEqual([true, false]);
    expect(onStop).not.toHaveBeenCalled();
    poller.dispose();
  });

  it("a hanging save becomes offline, is sent again and nothing is lost", async () => {
    vi.stubGlobal("fetch", hang());
    let last: QueueSnapshot | undefined;
    const queue = new SaveQueue({ send: makeSaveSender("a"), onChange: (s) => (last = s), initialRevision: 0 });
    queue.setCell("0,0", "가");
    queue.flushNow();
    await vi.advanceTimersByTimeAsync(CALL_TIMEOUT_MS);
    expect(last).toMatchObject({ state: "offline", blocked: null, pendingCells: 1 });
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ revision: 1 }))));
    await vi.advanceTimersByTimeAsync(1_000);
    expect(last).toMatchObject({ state: "saved", revision: 1, pendingCells: 0 });
  });

  it("an answer whose body stops half way ends too", async () => {
    vi.stubGlobal("fetch", vi.fn(async (_u: string, init: RequestInit) => ({
      ok: true, status: 200, text: () => new Promise((_, reject) => init.signal!.addEventListener("abort", () => reject(new Error("aborted")))),
    })));
    const r = callPlay("a", "check", {});
    await vi.advanceTimersByTimeAsync(CALL_TIMEOUT_MS);
    expect(await r).toEqual({ ok: false, kind: "offline" });
  });
});

describe("save queue: signed out (H-2) and conflicts (H-5)", () => {
  beforeEach(() => vi.useFakeTimers());
  function setup(screen: Record<string, string> = {}) {
    const sent: SaveRequest[] = [];
    const script: SendOutcome[] = [];
    const log: string[] = [];
    let last: QueueSnapshot | undefined;
    let hold: Promise<void> | null = null;
    const queue: SaveQueue = new SaveQueue({
      send: async (r) => { sent.push(r); if (hold) await hold; return script.shift() ?? { kind: "ok", revision: sent.length }; },
      onChange: (s) => (last = s),
      initialRevision: 0,
      seen: (k) => screen[k] ?? null,
      onConflict: async (keys) => { log.push(`conflict ${keys.join()} unconfirmed=${[...queue.unconfirmed().keys()].join()}`); await new Promise((r) => setTimeout(r, 50)); log.push("shown"); },
    });
    const type = (k: string, c: string) => { queue.setCell(k, c); screen[k] = c; };
    return { queue, sent, script, log, type, screen, last: () => last!, hold: (p: Promise<void> | null) => { hold = p; } };
  }

  it("signed out keeps the letters and the input open; coming back sends them", async () => {
    const t = setup();
    t.script.push({ kind: "signedOut" });
    t.type("0,0", "가");
    t.queue.flushNow();
    await vi.advanceTimersByTimeAsync(0);
    expect(t.last()).toMatchObject({ state: "signedOut", blocked: null, pendingCells: 1 });
    t.type("0,1", "나");
    t.queue.setOnline(true);
    await vi.advanceTimersByTimeAsync(0);
    expect(t.sent[1].patch).toEqual({ "0,0": "가", "0,1": "나" });
    expect(t.last().state).toBe("saved");
  });

  it("expected is what was on screen before the first unsaved letter, through failures and retyping", async () => {
    const t = setup({ "0,0": "사" });
    t.script.push({ kind: "offline" });
    t.type("0,0", "가");
    t.type("0,0", "각");
    t.queue.flushNow();
    await vi.advanceTimersByTimeAsync(0);
    t.type("0,0", "간");
    await vi.advanceTimersByTimeAsync(1_000);
    expect(t.sent.map((r) => [r.patch["0,0"], r.expected!["0,0"]])).toEqual([["각", "사"], ["간", "사"]]);
    t.type("0,0", "나");
    await vi.advanceTimersByTimeAsync(2_000);
    expect(t.sent[2].expected).toEqual({ "0,0": "간" });
  });

  it("a letter typed while the save is on its way expects the letter just saved", async () => {
    const t = setup();
    let open = () => {};
    t.hold(new Promise<void>((r) => (open = r)));
    t.type("0,0", "가");
    t.queue.flushNow();
    await vi.advanceTimersByTimeAsync(0);
    t.type("0,0", "나");
    t.hold(null);
    open();
    await vi.advanceTimersByTimeAsync(2_000);
    expect(t.sent[1]).toMatchObject({ patch: { "0,0": "나" }, expected: { "0,0": "가" } });
  });

  it("a conflict cell is dropped, and the board is brought up to date before a waiting tool goes on", async () => {
    const t = setup();
    t.script.push({ kind: "ok", revision: 7, conflicts: ["0,0"] });
    t.type("0,0", "가");
    const idle = t.queue.idle().then((ok) => t.log.push(`idle ${ok}`));
    await vi.advanceTimersByTimeAsync(100);
    await idle;
    expect(t.log).toEqual(["conflict 0,0 unconfirmed=", "shown", "idle true"]);
    expect(t.sent).toHaveLength(1);
    expect(t.last()).toMatchObject({ state: "saved", revision: 7 });
  });

  it("frozen while the conflict is being shown: nothing is sent afterwards", async () => {
    const t = setup();
    t.script.push({ kind: "ok", revision: 7, conflicts: ["0,0"] });
    t.type("0,0", "가");
    t.queue.flushNow();
    await vi.advanceTimersByTimeAsync(10);
    t.queue.freeze();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(t.sent).toHaveLength(1);
    expect(t.last().blocked).toBe("READONLY");
  });

  it("without `seen` (individual mode) no expectation is sent", async () => {
    const sent: SaveRequest[] = [];
    const queue = new SaveQueue({ send: async (r) => { sent.push(r); return { kind: "ok", revision: 1 }; }, onChange: () => {}, initialRevision: 0 });
    queue.setCell("0,0", "가");
    queue.flushNow();
    await vi.advanceTimersByTimeAsync(0);
    expect(sent).toEqual([{ patch: { "0,0": "가" }, activeMs: 0 }]);
  });
});

describe("a check result belongs to the letter that was checked (H-4)", () => {
  it("drops cells changed, emptied or filled meanwhile", () => {
    const results = ["a", "b", "c", "d"].map((key) => ({ key, status: "wrong" as const }));
    expect(freshResults(results, { a: "힣", b: "힣", c: "힣" }, { a: "힣", b: "표", d: "지" }).map((r) => r.key)).toEqual(["a"]);
  });
});
