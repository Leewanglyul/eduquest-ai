/**
 * Autosave queue for the play board (doc 08 C.6, PM SP-3). Plain TypeScript, no DOM and no React, so it can be tested
 * with a fake sender and fake timers.
 *
 * Contract:
 *  - Cell changes are collected in a dirty map and sent as ONE merge patch a little after the last change (and on
 *    request: blur, page hidden, before a check or submit). One request is in flight at a time, in order.
 *  - What is sent is exactly { patch, activeMs }, plus `expected` in team mode. Never the selected cell, the current word or the current clue.
 *  - The indicator has the three states of SP-3: "saving" (changes not yet confirmed), "saved", "offline" (the last
 *    attempt failed on the network; nothing is lost, it is retried with back-off and at once when the browser says it
 *    is back online). When the server REFUSES the save (closed, read-only) `blocked` carries the code and the board
 *    shows that notice instead of the indicator; retrying would not help.
 *  - "signedOut" is the offline case with another reason: the session ended. Nothing is lost and nothing is refused; the
 *    same cells are sent again with back-off and at once when the student comes back to this screen after signing in.
 *  - Team mode sends, with each cell, the letter this browser had last SEEN there before the student typed (`expected`).
 *    The server keeps a teammate's newer letter and names those cells (`conflicts`); they are dropped here and the board
 *    fetches the whole grid before anything else is sent or checked (H-5).
 *  - Nothing is written to browser storage: cells are not copied to localStorage on shared school devices.
 */
import type { PlayErrorCode, SaveState } from "@/features/crossword/play/types";

export type SaveRequest = { patch: Record<string, string | null>; activeMs: number; expected?: Record<string, string | null> };

export type SendOutcome =
  | { kind: "ok"; revision: number; conflicts?: readonly string[] }
  | { kind: "offline" }
  | { kind: "signedOut" }
  | { kind: "rejected"; code: PlayErrorCode | null };

export type QueueSnapshot = {
  state: SaveState;
  /** Revision the server confirmed last; the base revision for check, reveal and submit. */
  revision: number;
  /** The server refused saves (for example the assignment closed): show this instead of the indicator. */
  blocked: PlayErrorCode | "UNKNOWN" | null;
  /** Cells waiting to be saved. */
  pendingCells: number;
};

export type Timers = {
  set: (fn: () => void, ms: number) => unknown;
  clear: (handle: unknown) => void;
};

export type SaveQueueOptions = {
  send: (request: SaveRequest, options: { keepalive: boolean }) => Promise<SendOutcome>;
  onChange: (snapshot: QueueSnapshot) => void;
  initialRevision: number;
  debounceMs?: number;
  backoffMs?: readonly number[];
  maxActiveMsPerSave?: number;
  timers?: Timers;
  /**
   * Team mode only (K-5). When a save is refused with LOCKED_CELL, a teammate has revealed one of the cells: this
   * returns the keys that are now given; they are dropped and the rest is sent again instead of blocking the queue.
   * Without it (individual mode) LOCKED_CELL blocks, as before.
   */
  recoverLocked?: () => Promise<ReadonlySet<string>>;
  /** Team mode only (H-5): the letter the board shows in a cell now; asked when the cell first becomes unconfirmed. */
  seen?: (key: string) => string | null;
  /** Team mode only (H-5): these cells were kept as a teammate wrote them. Awaited before anything else is sent. */
  onConflict?: (keys: readonly string[]) => Promise<void>;
};

const DEFAULT_TIMERS: Timers = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
};

export class SaveQueue {
  private readonly send: SaveQueueOptions["send"];
  private readonly onChange: SaveQueueOptions["onChange"];
  private readonly debounceMs: number;
  private readonly backoff: readonly number[];
  private readonly maxActive: number;
  private readonly timers: Timers;
  private readonly recoverLocked: SaveQueueOptions["recoverLocked"];
  private readonly seen: SaveQueueOptions["seen"];
  private readonly onConflict: SaveQueueOptions["onConflict"];

  private dirty = new Map<string, string | null>();
  private sending: Record<string, string | null> = {};
  /** Team mode: what was seen in each unconfirmed cell before it was typed over. */
  private base = new Map<string, string | null>();
  private frozen = false;
  /** One automatic LOCKED_CELL recovery per refused batch: a second refusal of the resend blocks (R2 D). */
  private recovered = false;
  private activeMs = 0;
  private revision: number;
  private inFlight = false;
  private offline = false;
  /** Why `offline` is set: the session ended, not the network. */
  private signedOut = false;
  private blocked: QueueSnapshot["blocked"] = null;
  private failures = 0;
  private timer: unknown = null;
  private waiters: ((saved: boolean) => void)[] = [];

  constructor(options: SaveQueueOptions) {
    this.send = options.send;
    this.onChange = options.onChange;
    this.debounceMs = options.debounceMs ?? 2000;
    this.backoff = options.backoffMs ?? [1000, 2000, 4000, 8000, 16000, 30000];
    this.maxActive = options.maxActiveMsPerSave ?? 30_000;
    this.timers = options.timers ?? DEFAULT_TIMERS;
    this.revision = options.initialRevision;
    this.recoverLocked = options.recoverLocked;
    this.seen = options.seen;
    this.onConflict = options.onConflict;
  }

  /** Cells typed here that the server has not confirmed yet (in flight or waiting); the newest value of a cell wins. */
  unconfirmed(): Map<string, string | null> {
    return new Map([...Object.entries(this.sending), ...this.dirty]);
  }

  get snapshot(): QueueSnapshot {
    const state: SaveState = this.offline ? (this.signedOut ? "signedOut" : "offline") : this.dirty.size > 0 || this.inFlight ? "saving" : "saved";
    return { state, revision: this.revision, blocked: this.blocked, pendingCells: this.dirty.size };
  }

  /** A cell changed (null = emptied). The newest value of a cell wins. */
  setCell(key: string, char: string | null): void {
    if (this.blocked) return;
    if (this.seen && !this.base.has(key)) this.base.set(key, this.seen(key));
    this.dirty.set(key, char);
    this.changed();
    if (!this.offline) this.schedule(this.debounceMs);
  }

  /** The server now holds this cell itself (a reveal): do not send our copy. */
  discard(key: string): void {
    this.dirty.delete(key);
    if (!(key in this.sending)) this.base.delete(key);
    this.changed();
  }

  /** Visible, recently active time to report with the next save. */
  addActiveMs(ms: number): void {
    if (ms > 0) this.activeMs += ms;
  }

  /** Send now (blur, page hidden, tool click, periodic). Does nothing when there is nothing to send. */
  flushNow(options: { keepalive?: boolean } = {}): void {
    this.clearTimer();
    void this.run(Boolean(options.keepalive));
  }

  /** The browser's online/offline signal. Back online (or back on this screen after signing in): retry immediately. */
  setOnline(online: boolean): void {
    if (!online) {
      if (this.dirty.size > 0 || this.inFlight) {
        this.offline = true;
        this.signedOut = false;
        this.changed();
      }
      return;
    }
    if (this.offline) {
      this.failures = 0;
      this.offline = false;
      this.changed();
      this.flushNow();
    }
  }

  /**
   * Resolves true when everything is saved (nothing dirty, nothing in flight); false when that cannot happen now
   * (offline or blocked). Used before a check, a reveal or a submit, which work on SAVED state.
   */
  idle(): Promise<boolean> {
    if (this.blocked) return Promise.resolve(false);
    if (this.dirty.size === 0 && !this.inFlight) return Promise.resolve(!this.offline);
    return new Promise((resolve) => {
      this.waiters.push(resolve);
      if (!this.inFlight && !this.offline) this.flushNow();
    });
  }

  dispose(): void {
    this.clearTimer();
    this.settle(false);
  }

  /**
   * Team mode (K-9): the team has completed the puzzle. Unsent cells are discarded, no timer runs and nothing is ever
   * sent again; the board is read-only from here on.
   */
  freeze(): void {
    this.frozen = true;
    this.clearTimer();
    this.dirty = new Map();
    this.base = new Map();
    this.activeMs = 0;
    this.offline = false;
    this.blocked = "READONLY";
    this.changed();
    this.settle(false);
  }

  // ---------------------------------------------------------------------------------------------------------

  private async run(keepalive: boolean): Promise<void> {
    if (this.inFlight || this.blocked) return;
    if (this.dirty.size === 0 && this.activeMs < 1000) {
      this.settleIfDone();
      return;
    }
    const patch = Object.fromEntries(this.dirty);
    const activeMs = Math.min(this.activeMs, this.maxActive);
    const expected = this.seen ? Object.fromEntries(Object.keys(patch).map((k) => [k, this.base.get(k) ?? null])) : undefined;
    this.dirty = new Map();
    this.sending = patch;
    this.inFlight = true;
    this.changed();

    let outcome: SendOutcome;
    try {
      outcome = await this.send({ patch, activeMs, ...(expected ? { expected } : {}) }, { keepalive });
    } catch {
      outcome = { kind: "offline" };
    }
    this.inFlight = false;
    this.sending = {};
    if (this.frozen) {
      // frozen while this save was in flight: whatever the answer, nothing is put back and nothing is retried
      if (outcome.kind === "ok") this.revision = Math.max(this.revision, outcome.revision);
      this.changed();
      return;
    }

    if (outcome.kind === "ok") {
      this.recovered = false;
      this.activeMs = Math.max(0, this.activeMs - activeMs);
      this.revision = Math.max(this.revision, outcome.revision);
      this.failures = 0;
      this.offline = false;
      this.signedOut = false;
      const conflicts = outcome.conflicts ?? [];
      for (const k of Object.keys(patch)) {
        // typed again meanwhile: the letter just saved is what was seen; in a conflict cell nothing new was seen yet
        if (!this.dirty.has(k)) this.base.delete(k);
        else if (this.seen && !conflicts.includes(k)) this.base.set(k, patch[k]);
      }
      if (conflicts.length > 0 && this.onConflict) {
        this.inFlight = true; // the board shows the teammate's letters before anything else is sent, checked or submitted
        this.changed();
        try {
          await this.onConflict(conflicts);
        } catch {
          // the next poll brings the grid
        }
        this.inFlight = false;
        if (this.frozen) return this.changed();
      }
      this.changed();
      if (this.dirty.size > 0) this.schedule(this.debounceMs);
      else this.settleIfDone();
      return;
    }

    // Not confirmed: put the cells back UNDER anything typed meanwhile (the newest value wins).
    for (const [k, v] of Object.entries(patch)) if (!this.dirty.has(k)) this.dirty.set(k, v);

    if (outcome.kind === "rejected") {
      if (outcome.code === "LOCKED_CELL" && this.recoverLocked && !this.recovered && (await this.dropLocked(Object.keys(patch)))) return;
      this.blocked = outcome.code ?? "UNKNOWN";
      this.changed();
      this.settle(false);
      return;
    }
    this.offline = true;
    this.signedOut = outcome.kind === "signedOut";
    this.failures += 1;
    this.changed();
    this.settle(false);
    this.schedule(this.backoff[Math.min(this.failures - 1, this.backoff.length - 1)]);
  }

  /**
   * K-5: ask the board which cells are given now, drop those from what is waiting and send the rest. Returns false when
   * none of the refused cells is given (the refusal has another cause), so the queue blocks as before.
   */
  private async dropLocked(keys: string[]): Promise<boolean> {
    this.inFlight = true; // nothing else is sent while the board refreshes what is given
    let locked: ReadonlySet<string>;
    try {
      locked = await this.recoverLocked!();
    } catch {
      locked = new Set();
    }
    this.inFlight = false;
    const dropped = keys.filter((k) => locked.has(k));
    if (dropped.length === 0) return false;
    this.recovered = true;
    for (const k of dropped) {
      this.dirty.delete(k);
      this.base.delete(k);
    }
    this.changed();
    if (this.dirty.size > 0) this.schedule(0);
    else this.settleIfDone();
    return true;
  }

  private schedule(ms: number): void {
    this.clearTimer();
    this.timer = this.timers.set(() => {
      this.timer = null;
      void this.run(false);
    }, ms);
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      this.timers.clear(this.timer);
      this.timer = null;
    }
  }

  private settleIfDone(): void {
    if (this.dirty.size === 0 && !this.inFlight) this.settle(!this.offline && !this.blocked);
  }

  private settle(saved: boolean): void {
    const waiters = this.waiters;
    this.waiters = [];
    for (const w of waiters) w(saved);
  }

  private changed(): void {
    this.onChange(this.snapshot);
  }
}
