/**
 * Types of the student play side. There is deliberately NO field that can carry an answer: PlayWord has no
 * `answer`, a check result is a status, and the only letters a payload holds are `given` (prefilled and
 * revealed cells) and the student's own `cells`.
 */
import type { CheckMode } from "../generator/constants";

export type Direction = "across" | "down";

/** "row,col", zero-based, the key used in cells, prefill_keys and revealed_keys. */
export type CellKey = string;

/**
 * Which characters a cell takes, for the whole puzzle (PLAY-E5-1): "hangul" when every cell of the puzzle is a complete
 * Hangul syllable, otherwise "mixed". Derived on the server (fn_crossword_play_input_mode); one word per puzzle, never
 * per cell, so it says nothing about any one cell.
 */
export type CrosswordInputMode = "hangul" | "mixed";

export type PlayWord = {
  number: number;
  direction: Direction;
  row: number;
  col: number;
  length: number;
  /** A one-cell word: it sits on a cell of another word. */
  single: boolean;
  clue: string;
};

export type AttemptStatus = "in_progress" | "completed";

/**
 * What the save indicator shows (PM SP-3): saving, saved, offline (the changes are kept and will be retried), or
 * signedOut (the session ended; the changes are kept and are sent once the same student has signed in again).
 */
export const SAVE_STATES = ["saving", "saved", "offline", "signedOut"] as const;
export type SaveState = (typeof SAVE_STATES)[number];

export type PlayLimits = {
  checkMode: CheckMode;
  /** null = unlimited */
  checksAllowed: number | null;
  checksRemaining: number | null;
  revealsAllowed: number;
  revealsRemaining: number;
  chosungAllowed: boolean;
};

/** Everything the browser receives for a puzzle (doc 08 C.3). Version 1. */
export type PlayPayload = {
  v: 1;
  assignmentId: string;
  /**
   * An opaque tag of "this student on this assignment" (a one-way hash, no id). The board sends it back with every call
   * so that, after someone else signs in on a shared device, the letters left on this screen are never saved for them.
   */
  owner: string;
  attempt: { status: AttemptStatus; revision: number };
  puzzle: { title: string; rows: number; cols: number; words: PlayWord[]; inputMode: CrosswordInputMode };
  /** Letters the student was given: prefilled and revealed cells. */
  given: Record<CellKey, string>;
  /** The student's own typed letters. */
  cells: Record<CellKey, string>;
  limits: PlayLimits;
  readonly: boolean;
  closesAt: string | null;
  /**
   * Team mode only (absent in individual mode): the team's label and how many classmates are in it. Never a name, an
   * id or anything about one member (P3-D1).
   */
  team?: TeamInfo;
};

export type TeamInfo = { label: string; memberCount: number };

/**
 * One poll of the shared team attempt (P3 readiness section 3). Built field by field from fn_crossword_team_state:
 * cells, given and otherKeys only when the revision changed; participation only once the team has completed.
 * otherKeys are cell keys whose last writer is someone else: never who.
 */
export type TeamState = {
  revision: number;
  status: AttemptStatus;
  changed: boolean;
  helpOpen: boolean;
  used: { checks: number; reveals: number; chosung: number; wrongSubmits: number };
  cells?: Record<CellKey, string>;
  given?: Record<CellKey, string>;
  otherKeys?: CellKey[];
  participation?: { me: boolean; all: boolean };
};

/** Asking the teacher for help: one open call per team, so a second tap returns the open one (created = false). */
export type HelpCall = { open: true; created: boolean; createdAt: string };

export type CheckStatus = "ok" | "wrong" | "empty";
export type CheckScope = "cell" | "word" | "puzzle";
export type CheckResult = { key: CellKey; status: CheckStatus };

export type SubmitResult =
  | { result: "completed"; justCompleted: boolean }
  | { result: "incomplete"; empty: number }
  | { result: "wrong"; wrongCells?: number };

/** What the cell on screen is (doc 08 C.7). checked-* are client-only overlays and are not part of this. */
export type CellState = "empty" | "typed" | "pending" | "given" | "revealed";

/** The stable codes of the database errors (the part after CROSSWORD_PLAY_). */
export const PLAY_ERROR_CODES = [
  "NOT_FOUND",
  "NOT_OPEN_YET",
  "CLOSED",
  "READONLY",
  "BAD_CELL",
  "BAD_CHAR",
  "BAD_PATCH",
  "PATCH_TOO_LARGE",
  "LOCKED_CELL",
  "STALE",
  "CHECK_NOT_ALLOWED",
  "CHECK_LIMIT",
  "CHECK_RATE",
  "REVEAL_NOT_ALLOWED",
  "REVEAL_LIMIT",
  "CHOSUNG_NOT_ALLOWED",
  "CHOSUNG_UNAVAILABLE",
  "SUBMIT_COOLDOWN",
  "NO_TEAM",
  "HELP_COOLDOWN",
] as const;
export type PlayErrorCode = (typeof PLAY_ERROR_CODES)[number];
