/**
 * The hint tools, as tools and not penalties: check, reveal a letter, 초성, and submit. Only what the puzzle allows is
 * shown; the counts are facts about what is left ("남은 3번"). Buttons are at least 48px tall for a finger.
 */
import { useState } from "react";
import { PLAY_TEXT } from "@/features/crossword/play/messages";
import type { PlayLimits } from "@/features/crossword/play/types";

/** Team mode only: the one fixed "call the teacher" button (G2). Open = the team is already waiting for the teacher. */
export type TeacherCall = { open: boolean; waitSeconds: number | null; onCall: () => void };

type Props = {
  limits: PlayLimits;
  disabled: boolean;
  canSubmit: boolean;
  onCheck: (scope: "cell" | "word" | "puzzle") => void;
  onReveal: () => void;
  onChosung: () => void;
  onSubmit: () => void;
  teacherCall?: TeacherCall;
};

const BASE = "min-h-12 rounded border px-3 py-2 text-sm font-medium sm:px-4 sm:text-base disabled:cursor-not-allowed disabled:opacity-60";
const BTN = `${BASE} border-slate-600 bg-white text-slate-900`;
const OPENER = `${BTN} sm:hidden`;
const SUBMIT = `${BASE} ml-auto border-slate-900 bg-slate-900 text-white`;

export function PlayTools({ limits, disabled, canSubmit, onCheck, onReveal, onChosung, onSubmit, teacherCall }: Props) {
  const anytime = limits.checkMode === "anytime";
  const checksLeft = limits.checksRemaining;
  const checkBlocked = limits.checkMode === "submitOnly" || limits.checksAllowed === 0 || (checksLeft !== null && checksLeft <= 0);
  const left = checksLeft === null ? "" : ` (남은 ${checksLeft}번)`;
  // Phone: one row (확인 · 도움 · 제출) so the clue, the grid and the input stay visible above it (H-6); 확인 and 도움 open
  // their tools in a row above. From 640px up every tool is in the bar, as before, and the two openers are not there.
  const [open, setOpen] = useState<"check" | "help" | null>(null);
  const canCheck = limits.checkMode !== "submitOnly" && limits.checksAllowed !== 0;
  const hasHelp = limits.revealsAllowed > 0 || limits.chosungAllowed || (teacherCall !== undefined && !disabled);
  const panel = (name: "check" | "help") =>
    `${open === name ? "order-first flex w-full flex-wrap gap-2" : "hidden"} sm:order-none sm:contents`;
  const opener = (name: "check" | "help", label: string) => (
    <button
      type="button"
      className={OPENER}
      disabled={disabled}
      aria-expanded={open === name}
      aria-controls={`play-tools-${name}`}
      onClick={() => setOpen((o) => (o === name ? null : name))}
    >
      {label} <span aria-hidden="true">{open === name ? "▾" : "▴"}</span>
    </button>
  );
  return (
    <div role="group" aria-label="도구" className="flex flex-wrap items-center gap-2">
      {canCheck ? opener("check", "확인") : null}
      {hasHelp ? opener("help", "도움") : null}
      {canCheck ? (
        <div id="play-tools-check" className={panel("check")}>
          {anytime ? (
            <button type="button" className={BTN} disabled={disabled || checkBlocked} onClick={() => onCheck("cell")}>
              칸 확인{left}
            </button>
          ) : null}
          <button type="button" className={BTN} disabled={disabled || checkBlocked} onClick={() => onCheck("word")}>
            낱말 확인{left}
          </button>
          {anytime ? (
            <button type="button" className={BTN} disabled={disabled || checkBlocked} onClick={() => onCheck("puzzle")}>
              전체 확인{left}
            </button>
          ) : null}
        </div>
      ) : null}
      {hasHelp ? (
        <div id="play-tools-help" className={panel("help")}>
          {limits.revealsAllowed > 0 ? (
            <button type="button" className={BTN} disabled={disabled || limits.revealsRemaining <= 0} onClick={onReveal}>
              글자 알려주기 (남은 {limits.revealsRemaining}번)
            </button>
          ) : null}
          {limits.chosungAllowed ? (
            <button type="button" className={BTN} disabled={disabled} onClick={onChosung}>
              초성 보기
            </button>
          ) : null}
          {teacherCall && !disabled ? (
            <button
              type="button"
              className={BTN}
              data-teacher-call={teacherCall.open ? "open" : teacherCall.waitSeconds ? "wait" : "ready"}
              disabled={teacherCall.open || teacherCall.waitSeconds !== null}
              onClick={teacherCall.onCall}
            >
              {teacherCall.open
                ? PLAY_TEXT.callTeacherOpen
                : teacherCall.waitSeconds !== null
                  ? PLAY_TEXT.callTeacherWait(teacherCall.waitSeconds)
                  : PLAY_TEXT.callTeacher}
            </button>
          ) : null}
        </div>
      ) : null}
      <button type="button" className={SUBMIT} disabled={disabled || !canSubmit} onClick={onSubmit}>
        제출
      </button>
    </div>
  );
}
