# EduQuest Product Design and Differentiation

Status: **core definition and differentiation principle APPROVED by the PM (2026-11-12)** as the product standard
for reviewing new product decisions. The rest of this text was drafted on 2026-11-12 from the approved governance
documents. Conflicts K-1 to K-8 were **resolved by the PM on 2026-11-15** (section 17); every resolution keeps the
approved governance documents in force.
Review state: R1 Internal Project Review; then **R2 Same-Session Red Team Review (2026-11-15): HOLD**. The R2
corrections R-1 to R-7 (and editorial notes E-1 to E-7) are applied in this text. Then **Independent R3 Review
(2026-11-15): HOLD**, with blockers B-1 and B-2 (section 8) and notes N-1 to N-7. The corrections for B-1, B-2 and
N-1 to N-7 are applied in this text. Then **Independent R3 re-review (2026-11-15): HOLD**: B-1 and B-2 resolved;
blocker B-3 (section 8, teacher view of an individual student) identified, with notes W-1 and W-2. The corrections
for B-3, W-1 and W-2 are applied in this text. Then **Final independent R3 review (2026-11-15): PASS WITH
CONDITIONS**: no blocker; one condition, the authority labels of the data-governance documents (section 8 and the
related-documents table). The D-6 / pilot-14 authority correction is applied in this text: D-6 is final text
awaiting signature and not in force; pilot/14 is a draft with PM review GO and not in force; team and shared-attempt
data has no data-governance entry (section 8). Then **Expression-only confirmation (2026-11-15): PASS**.
**PM staging decision (2026-11-15): approved** for exactly two files, this document and the governance README. At the
time of this edit the text is not yet staged and not committed; commit and push are separate decisions.
Authority: an **approved cross-domain product synthesis and decision lens**, below level 1 and level 2 and above
level 3 (section 0.2). It does not replace or amend a level-1 or level-2 document, and it does not replace a technical
specification, a security policy or a privacy or data-governance policy. Hosted Gate 3 has not passed (section 0.1).
Documentation only: no code, schema, migration, flag or deployment change.

> **EduQuest는 AI가 문제를 대신 풀어주는 서비스가 아니라, 교사가 실제 수업에서 운영할 수 있는 협력형 학습 게임 플랫폼이다.**
>
> **AI 콘텐츠 생성, 실시간 협력, 교사 운영, 장기 성장 기록을 하나의 수업 흐름으로 연결한다.**

---

## 0. Document status and authority

### 0.1 Status labels used in this document

Every statement of direction carries one label. A statement without a label is explanation, not a decision.

| Label | Meaning | What it does **not** mean |
|---|---|---|
| **[Approved]** Approved product principle | decided by the PM in this document or in the governance documents it cites | that the feature exists |
| **[Current]** Current implementation | exists in the code today, with the validation state given next to it | that it is released to students or hosted-validated, unless said so |
| **[Near-term]** Near-term committed direction | approved by the PM and placed in the governance priorities, not built yet | a date or a release; it still needs its own package, approval and gate |
| **[Future]** Future exploration | a candidate worth exploring | an approval, a plan or a schedule |
| **[Non-goal]** Explicit non-goal | something EduQuest does not do | - |

**Current validation state, referenced as "[Current] (local)" below.** Sources: the
[M3 readiness record](../m3/stage1-gate3-hosted-readiness-proposal.md) F.13, F.14, F.15, F.16 and F.17.
- **Hosted Gate 3 has not passed.**
- Team play (shared board, team help request, teacher team setup and in-class view) is implemented. Its local tests
  pass; its hosted Gate 3 run failed (F.13), and that hosted result remains authoritative. It sits behind the feature flags `CROSSWORD_PLAY_ENABLED` and `COLLAB_PLAY_ENABLED`, which were
  returned to OFF after the hosted run (F.14).
- **The hosted blocker results remain authoritative.** The hosted Gate 3 run of 2026-11-03 stopped with two blockers
  (F.13):
  - C-4 shared-board synchronization: **FAIL / BLOCKER**;
  - PLAY-E5-1 Hangul-cell validation: **FAIL / BLOCKER**.
- **Subsequent fixes have local evidence only:**
  - the local fixes for both blockers passed locally (F.15);
  - the local Windows Korean IME checks passed (F.16);
  - Migration 34 was applied to Acceptance (F.17), which is not a hosted rerun of C-4 or PLAY-E5-1.

**Abbreviations used for sources.** CON = [constitution](../../PROJECT_CONSTITUTION.md) · PKG =
[Collaboration Governance Package v1](../governance/eduquest-collaboration-governance-package-v1.md) · OPS =
[Teacher Dashboard and Classroom Operations v1](../governance/teacher-dashboard-and-classroom-operations-v1.md) · TPS =
[Teacher Package Specification v1](../governance/teacher-package-specification-v1.md) · OX =
[Operational UX Principles v1.0](../governance/operational-ux-principles-v1.md) · DV =
[Design Vision v1](../governance/design-vision-v1.md) · GM =
[Growth Model and Mastery v1](../governance/growth-model-and-mastery-v1.md) · CE = PM addendum 2 of the
[M2-3 competition framework](../m2/06-m2-3-competition-framework.md) (section 12, approved PM decisions) · M3 = the
M3 readiness record above.

### 0.2 Authority

1. **Use.** Every new feature, activity type, game mechanic, information-display change, growth or analytics proposal,
   AI content proposal and external positioning statement is checked against this document (section 14), in
   addition to the governance rule of the [constitution](../../PROJECT_CONSTITUTION.md).
2. **Place in the hierarchy.** This document sits below the [constitution](../../PROJECT_CONSTITUTION.md) (level 1)
   and below every approved level-2 governance document, and above feature packages (level 3)
   ([governance README](../governance/README.md)). It is a cross-domain product synthesis and decision lens over the
   level-2 documents. It does not replace or amend them.
3. **Conflicts.** When this document disagrees with an approved level-1 or level-2 document, the approved document
   applies until that governing document is amended through its required review and approval process. A PM decision
   recorded here does not amend a level-1 or level-2 document by itself. The conflict is reported first (governance
   rule, step 2). Known conflicts and their PM decisions are recorded in section 17.
4. **Not a specification.** It does not replace a technical specification, a feature package, a data-governance
   document or a gate procedure. Implementation details stay in those documents.
5. **No weakening.** Nothing here weakens a security, privacy, data-retention, deletion, approval or operational gate.
   A positioning sentence never overrides a governance rule.

---

## 1. Product definition

**[Approved]** EduQuest is an **AI-supported collaborative learning game platform that a teacher can run in a real lesson**.

- **The role of AI [Approved]:** producing learning content and reducing the teacher's preparation load. AI does not
  produce answers for students, and it is not the centre of the student experience.
- **AI today:** there is no AI content generation in the product. The current content flow is:
  - Teachers upload word sets as CSV (`term,definition`) ([M2-1](../m2/01-csv-content-pipeline.md)).
  - Crosswords are made by a deterministic generator, and the teacher reviews, regenerates and publishes them
    ([M2-2](../m2/19-m2-2-puzzle-generation-design.md)).
  - AI-assisted words or clues were evaluated there and not chosen for M2-2.
- **AI content generation itself is [Future]** (section 12, axis 6).

| Centre of the student experience | Label |
|---|---|
| solving a shared problem as a team | [Current] (local) for the crossword |
| a meaningful contribution from each member | [Approved] principle (D-1); recognised as "모두 참여 달성" (recognition only, B-5) |
| knowing the team's state (a neutral notice "다른 팀원이 수정했어요") | [Current] (local) |
| asking for help (team help request) | [Current] (local) |
| finishing a shared result | [Current] (local) |
| a long-term personal growth record | [Future]: none exists; needs the data-governance amendment ([GM](../governance/growth-model-and-mastery-v1.md) 8) |

| Centre of the teacher experience | Label |
|---|---|
| running a Course Room | [Current] (stored as a classroom) |
| managing student accounts and activity assignments | [Current] |
| forming teams | [Current] (local) |
| opening and closing an activity ("활동 닫기") | [Current] |
| watching progress during class ("수업 중 보기") | [Current] (local) |
| answering help requests | [Current] (local) |
| seeing participation imbalance | [Approved] in principle for teacher diagnosis (PKG C-2); per-student contribution counts and balance indicators are excluded from the MVP (OPS F-6) and are not built |
| reviewing results and growth after the lesson | results [Current] in part (teacher visibility, TV-1); growth [Future] |

---

## 2. Target users and classroom context

- **[Approved]** Middle-school students first, high-school students second. Teachers are first-class users. Elementary-
  school assumptions do not drive decisions (constitution; PKG G-1; [Design Vision](../governance/design-vision-v1.md)
  P-1, P-2).
- **[Approved]** Design for the real lesson: 45 to 50 minutes, intermittent use, a teacher in the room
  ([OX](../governance/operational-ux-principles-v1.md) section 1, OX-1, OX-8).
- **[Approved]** Design for real classroom devices: school PCs, tablets and phones, uneven networks (OX-11 Graceful
  Degradation).
- **[Approved]** Korean-language lessons. Input quality with the Windows Korean IME and mobile Korean keyboards is a
  product requirement (section 10).

Wording rule: product text and visuals must not read as an elementary-school product (DV P-3 "playful, not childish").

---

## 3. Teacher-centered operating model

- **[Approved]** The teacher is the **operator of the lesson**, not only a content author (constitution rule 2; PKG G-2,
  G-6; [Teacher Dashboard and Classroom Operations](../governance/teacher-dashboard-and-classroom-operations-v1.md)).
- **[Approved]** The **Course Room** is the unit of operation (PKG G-3). Today it is stored as a `classroom`.
- **[Approved]** Fast start and minimum setup: Five-Minute Rule (OX-1, measured as in PKG I-6) and Three-Step Launch
  (OX-2).
- **[Approved]** Intervention during play: the teacher can see blocked teams and help calls and can act (OX-7 Teacher
  Override; PKG I-10).
- **[Approved]** Closing and clean-up are part of operation.
  - An activity is closed explicitly.
  - Test data has an owner, a retention deadline and an approved clean-up path.
  - Approval, retention and clean-up boundaries are never skipped for speed ([M3 readiness record](../m3/stage1-gate3-hosted-readiness-proposal.md)
    sections B, E, F.12; [data governance policy](../pilot/12-d6-data-governance-policy.md)).

### 3.1 Classroom language

**[Approved]** Screens use classroom words, not technical words. The current UI labels come from the code. Where no
label exists yet, the word is a **product wording candidate**, not a decided label.

| Technical term | Current UI label (code) | Candidate | Note |
|---|---|---|---|
| Course Room (`classroom`) | "학급" (e.g. "학급 목록", "학급 관리") | - | governance term is Course Room; the screens say "학급" today. A wider classroom word for elective / credit courses is not decided |
| assignment | "활동"; "팀 활동" / "개인 활동"; "활동 닫기" | 활동 배정 (teacher action) | the label "활동" exists; "활동 배정" is a candidate |
| attempt | not shown as a word | 풀이 진행 | candidate |
| team state | "진행 상황", "팀 배정 대기" | 팀 진행 상황 | candidate |
| teacher help request | "도움 요청", "도움 요청 중" | - | label exists |
| structured collaboration signal (member signal) | none (not built) | set in the signals feature package (PKG H.2) | a separate concept from the help request (PKG H-8; K-6) |

The teacher help request and a member signal are **separate concepts** (PKG H-8). Neither term is a translation of the
other, and their wording is never merged (K-6, resolved).

---

## 4. Student collaboration model

| Principle | Label | Source / state |
|---|---|---|
| one shared team board per team | [Approved]; [Current] (local) | P3 team play; PKG B-2 |
| one shared team attempt | [Approved]; [Current] (local) | P1 schema, P2 functions |
| synchronized input from several students: team state converges within a reasonable time from the user's point of view | [Approved] experience goal (K-4); [Current] (local) via team-state polling (4 s interval, backoff, pause when hidden) | [Gate 3 package](../m3/stage1-gate3-integrated-implementation-package.md) section 4 |
| conflict rules for concurrent input: pending overlay (my unsent cells win until confirmed), Korean IME composition protection, locked cells, STALE retry; **same-cell concurrent saves use last-save-wins**. This is not a conflict-free merge | [Approved]; [Current] (local) | Gate 3 package appendix B (rules K-1 to K-10 there); `src/components/student/team-board.ts` |
| visible save state ("저장됨") | [Approved]; [Current] (local) | `src/features/crossword/play/messages.ts`; `src/components/student/save-indicator.tsx` |
| state kept after reload (the attempt is stored on the server) | [Approved]; [Current] (local) | `src/features/crossword/play/service.ts` (`startOrResume`: resumes the stored attempt, also from a second tab or device); `supabase/tests/00018_crossword_team_play.test.sql`. The hosted C-4 check included "survives reload" (Gate 3 package section 6) and failed (M3 F.13) |
| final convergence on a slow network | [Approved] requirement. The hosted run of 2026-11-03 failed it (C-4 FAIL / BLOCKER, still authoritative). The fix has local evidence only | M3 F.13, F.15 |
| Korean IME composition protected from remote updates | [Approved]; [Current] (local) | M3 F.16 |
| achievement at team level | [Approved] | PKG B-5; OPS H-3 |
| individual rankings and individual comparison | **prohibited** [Approved] [Non-goal] (K-3) | CON rules 4, 5; PKG E.2 |

**The current crossword vs the long-term model.**
- The crossword shared board is the first collaboration activity [Current] (local).
- Approved but not built, in the order of PKG F: (1) Course Room shared progress (priority 1), (2) structured signals
  (priority 2), (3) Shared-Action Jigsaw (priority 3). All three are [Near-term] proposals; each still needs its own
  package and PM approval (PKG F rule 1).
- **Synchronization (K-4, resolved).** The [Approved] goal is an experience: the team's state converges within a
  reasonable time from the user's point of view. It is not a transport commitment. No adoption of push, WebSocket or
  Supabase Realtime is promised; Realtime was excluded from the first Gate 3 (PKG I-11). [Current] (local): polling
  with eventual convergence.
- The 4 s polling interval is a current implementation parameter, not a long-term product guarantee or service level.
  Numeric acceptance criteria (for example Gate 3 C-4 "within one poll") belong to implementation and verification
  documents. This document fixes no numeric service level.

---

## 5. Participation and game mechanics

| Direction | Label | Note |
|---|---|---|
| design that reduces one student's monopoly of the board | [Approved] | PKG D-1, D-4; DV P-9 |
| collaborative goals over competitive ones; team goals over individual comparison | [Approved] | constitution value order; PKG B-2, G-4 |
| "모두 참여 달성" when every member solved at least one clue | [Approved] as **recognition only**: no points, badges, items or ranking effect | PKG B-5; OPS H-3 |
| a **bonus or extra points** when every member contributes, or when a teacher-set participation criterion is met | [Future], **HOLD** (K-1, resolved) | not implemented before a separate governance amendment; B-5 / H-3 recognition without points applies |
| teacher-controlled team competition | [Approved] as allowed and configurable; formats (4v4, school vs school) stay deferred | PKG G-4, E.3; OPS H-5 |
| team combo (consecutive team solves; never shows who caused it) | [Approved] (design level); wording provisional | DV 3.1 |

**Team items.**

| Candidate | Label | Note |
|---|---|---|
| 초성 hint | [Current] as a hint inside the shared team budget, not as an item | PKG D-3 |
| one-letter reveal (UI: "알려주기") | [Current] as a hint inside the team budget | PKG D-3 |
| 한 글자 지우기 | [Future], **HOLD** (K-1) | - |
| remove wrong candidates | [Future], **HOLD** (K-1) | - |
| extra time | [Future], **HOLD** (K-1) | also depends on timed activities, which do not exist |
| help request | [Current] as a separate interaction type, **not an item** | PKG H-8; OPS G |
| teacher-granted bonus | [Future], **HOLD** with K-1 | points must not become grading (PKG E.2; OPS H-4) |

**K-1 (resolved, PM 2026-11-15).** The collaborative game direction stays. The current governance rule "recognition is
possible, but no points" (PKG B-5; OPS H-3) takes precedence. Point-based bonuses and team items are **not implemented
before a separate governance amendment**; until then they are [Future] / HOLD. The 초성 hint and "알려주기" above are
hints inside the team budget, not items. The advanced avatar economy stays deferred (PKG E.3).

---

## 6. Structured signals and teacher intervention

- **[Approved]** No free text from students anywhere (PKG H-1).
  - Open chat, private messages, direct student-to-student messages and unrestricted social chat are rejected for the
    MVP.
  - Teacher-enabled limited free-text team chat is deferred (PKG H.6, I-7).
  - Free chat is therefore not a "secondary" way to collaborate. It does not exist.
- **[Approved]** Structured signals come first. They are instructional tools, not chat (PKG H.1).
  - They are anonymous (H-7) and stored only at team level (H-11), never as a personal metric or badge basis.
  - They are rate limited (H-12).
  - Teachers choose sets only from predefined approved lists (H-9).
- **[Approved]** The teacher help request is a **separate interaction type** (H-8). It is team-level, anonymous, one open
  request per team, with a 60 s cooldown after resolution (OPS G).
- **[Current] (local):** the team help request ("도움 요청") with a single fixed button, and resolution from the teacher's
  in-class view. **Structured signals are not built** ([Near-term], PKG F priority 2; excluded from the first Gate 3,
  H-15).
- **[Approved]** Minimal social exposure: students never see who sent a signal or who asked for help (PKG C-5, H-7).

**Approved signal examples, not built [Near-term]:** Help needed · Check this clue · I can help here · Please look at
this word · Clue shared · Hint requested · Good idea · Let's check the intersection (PKG H.2; categories in TPS 6.1).
Korean wording is set in the signals feature package. These are **team / member coordination signals** between
teammates. "Help needed" here is a teammate-to-teammate signal; it is **not** the teacher help request ("도움 요청"),
which is a separate interaction type (H-8).

**Signal candidates from the PM brief (2026-11-12)**

| Candidate | Label | Note |
|---|---|---|
| 문제를 이해하지 못했어요 | [Future], **HOLD** (K-5) | unapproved candidate wording for a future structured-signals package; not in the approved H.2 list; needs a separate design and a student-protection review |
| 팀 의견이 나뉘었어요 | [Future], **HOLD** (K-5) | same |
| 입력이 제대로 되지 않아요 | [Future], **HOLD** (K-5) | **not a member signal and not a social collaboration signal**: a candidate for an operational / technical-fault help request, designed separately together with operational fault logging (PKG I-6; OX-1). Never used to judge participation attitude, collaborative contribution, growth or mastery |
| 선생님 도움이 필요해요 | [Current] (local) as the single help request ("도움 요청") | not a signal (H-8) |
| 팀원이 참여하기 어려워요 | [Future], **HOLD** (K-5) | unapproved candidate wording; needs a separate design and a student-protection review; it points at a teammate, so it must stay anonymous and must not expose a student (C-5; CON rule 1) |

The [Near-term] item is Structured Collaboration Signals as approved in PKG H (priority 2), with the approved H.2
examples above. The PM-brief candidates in this table are **not** part of that approval: they are [Future] / HOLD
candidate wording, and only the single teacher help request is approved and implemented today.

**K-5 (resolved, PM 2026-11-15).** The current approved model is the **single help request** (one fixed button,
OPS G-1). The teacher sees its time and state today; a request type does not exist. Additional signal or request types
are [Future] / HOLD: they are **not implemented before their own design and a student-protection review**. The
technical-fault candidate ("입력이 제대로 되지 않아요") is [Future] / HOLD on the operational side, not a signal.

---

## 7. Student identity and growth continuity

- **[Approved]** Growth records belong to a **persistent internal student identity**. They do not belong to a Course
  Room, team, device, browser, nickname, session, attempt or assignment (constitution "Student identity"; PKG I-12;
  [TPS](../governance/teacher-package-specification-v1.md) 2.2).
- **[Approved]** QR codes and join links are ways in, not the student's identity.
- **[Approved]** Attribution remains tied to the persistent student identity across activities and across Course Room
  membership changes (CON "Student identity"; GM 8).
- **Not approved by the identity principle:** cross-Course-Room access, successor-teacher access, transfer between
  school years or schools, retention duration, portability, long-term storage and disclosure, and student or guardian
  access. Each still needs an explicit data-governance decision (constitution; GM 8 R-1 to R-5).
- **[Approved]** The purpose is teacher interpretation and support of the student's growth, never public comparison (CON
  rules 2, 4, 5; GM 9).
- **Today:** no growth record exists, so nothing here is [Current]. The approved model is **Encountered → Recall → Retained** (GM 2.2), and
  every record it describes is [Future] (GM status line).

**K-2 (resolved, PM 2026-11-15).** The official growth and mastery record holds only personal recall and learning
change. Participation and help requests are **not** part of it. They are candidates for the teacher's lesson-operation
observation: [Future] **operational insight, not mastery**. The two tables below are never merged.

**A. Official growth and mastery record (GM)**

| Indicator | Label | Note |
|---|---|---|
| learning accuracy (personal recall) | [Approved] direction as **personal recall** (GM 3); record [Future] | not team accuracy |
| change compared to the student's previous activities | [Approved] direction (CON rule 3; OPS H-1); record [Future] | measured through recall, review, spaced repetition |

**B. Lesson-operation observation for the teacher: [Future] operational insight, not mastery**

| Candidate | Label | Boundary |
|---|---|---|
| persistence of participation | [Future] operational insight | not a growth or mastery measure; must not become an activity-volume measure (DV 3.3 forbids volume badges) |
| collaborative contribution | [Future] operational insight. Today per-student word credits are stored as data only; no screen shows contribution figures (OPS F-6; TPS 7) | not a growth indicator; never grading (OPS H-2, H-4) |
| help requests and their resolution | [Future] operational insight | team-level and anonymous (OPS G-2); never attributed to a student; signals are never a personal metric (H-11) |

**Three layers, kept apart.**

| Layer | State |
|---|---|
| 1. Stored data | [Current]: per-student word credits and the last writer of each cell are stored for teacher diagnosis (PKG C-3; `supabase/migrations/20261101000002_crossword_collab_tables.sql`); help requests store the team, never the student (OPS G-2) |
| 2. Interpretation and display for teachers | [Future] operational insight (table B). Per-student contribution counts and balance indicators are excluded from the MVP and are not built (OPS F-6); no automated domination, follower or leadership metrics (OPS F-12) |
| 3. Prohibited use | **Operational observations are never summed into a mastery score or a permanent growth score, and are never used to evaluate, grade or discipline a student** (OPS H-2, H-4, F-10; PKG C-7) |

---

## 8. Information boundaries and student protection

- **[Approved] [Non-goal]** Individual rankings are **prohibited**, not minimised (K-3, resolved). **No student,
  projected or teacher screen ranks, orders or directly compares individual students** (CON rules 4, 5 and their
  interpretation; OX-5; OPS F-8). Teacher-configured team comparison is allowed, only between teams, under projection
  safety (OX-5, OX-12).
- **[Approved]** A teacher's view of an individual student's state exists for support and intervention. It is not a
  ranking (CON rule 2; PKG C-7).
  - **Ordering.** Teacher lists use roster order or name only. They are never sorted by contribution, correct answers,
    speed, progress, participation volume, help or time (OPS F-8; TPS 7).
  - **Allowed diagnostic means during class (limited to the level-2 scope: OX-4, OX-10; TPS 7; PKG I-10, I-11):**
    - student state: not started, in progress, completed, missing (TPS 7; OX-4). **Missing** means an actively
      enrolled student with no first input in this class session. EduQuest does not know whether the student is
      physically present; the teacher does (OX-4);
    - the **team-level, anonymous** help request (OPS G-1, G-2);
    - a blocked team: a team that cannot play for an operational reason, with the team-level last-progress timestamp
      only (OX-4; PKG I-2; OPS F-9). It is a team-level state and is not extended into per-student technical-fault
      monitoring;
    - the existing teacher-only filled / total progress, non-ranked, only as TPS 7 allows it: in roster or name order,
      never used to rank, sort or compare students by contribution, speed or correct answers (TPS 7; OPS F-8).
  - **Not shown during class:** per-student detail beyond the items above (PKG I-10), per-student contribution counts,
    balance indicators, domination / follower / leadership metrics and individual comparison sorting (TPS 7; OPS F-6,
    F-12). Progress counts, tool use and other analysis are post-session (OPS F; OX-4).
  - **After class: the individual progress view** (TPS 7 "Individual progress view (TV-1)", post-session use; [Current]
    as built, TPS 7). It is for support and post-session interpretation only (OPS F-10, I-1):
    - it shows only the fields level 2 allows: name, student number, state, filled / total, last activity and
      completion time (OPS F-1), and tool-use and wrong-submit counts in neutral wording (OPS F-2);
    - it never shows the letters a student typed, answers or the student's grid (OPS F-7);
    - per-student contribution counts and balance indicators are excluded from the MVP (OPS F-6); no contribution
      display exists today;
    - roster or name order only; no rank number, no highest or lowest highlight, no student comparison chart; never
      sorted or filtered by contribution, correct answers, speed, progress, participation volume, help or time
      (OPS F-8; TPS 7);
    - never summed into a mastery or permanent growth score (section 7), and never used for grading, ranking or
      discipline (OPS F-10; PKG C-7).
  - **Last activity vs presence.** "Last activity" (UI "마지막 활동", OPS F-1) is the time the student's learning data
    was last saved: the last save, or the completion time when finished. It is a save timestamp, not presence or
    last-seen data. It does not say whether the student is online, is looking at the tab, is physically present or is
    paying attention.
  - A help request belongs to a team. It is never attributed to a student and never becomes a per-student filter
    (OPS G-2).
  - **Not an approved diagnostic means, and not a current feature:** attendance detection, connection presence,
    heartbeat or last-seen data, tab activity, focus or blur monitoring, attention inference and continuous presence
    surveillance (PKG C-6, I-2; OPS F-9; OX-13). Any presence or connection-state feature is [Future] / HOLD: it needs
    the separate Live Collaboration Presence Package (PKG H-15) and a level-2 governance amendment (OX-13), it never
    tracks focus, tabs or attention, and it is never used to rank or compare students.
  - **Technical faults.** A confirmed technical input or synchronization fault is not an allowed diagnostic means
    today. It exists only as the operational / technical-fault help-request candidate of section 6 (K-5): [Future] /
    HOLD, designed separately together with operational fault logging, not a member signal and not a social
    collaboration signal, and never used to judge participation, collaboration, growth or mastery, or for grading or
    discipline.
  - **Teacher diagnostic figures vs direct comparison.** A non-ranked value next to a student's name in a teacher-only
    view is not, by itself, a direct comparison **only when all of these hold**: it is one of the currently approved
    fields above (the in-class items or the post-session individual progress view); the view uses roster or name
    order; it shows no rank number, no highest or lowest highlight and no comparison chart; it is never sorted or
    filtered by that value or by contribution, score, correct answers, speed, progress, participation volume, help or
    time; it serves support and intervention only; and it is never used for mastery, growth, grading or discipline
    (section 7; OPS F-8, F-10). Any other teacher-only figure from PKG C-2, such as contribution counts or balance
    indicators, is excluded from the MVP (OPS F-6) and needs its own package and approval. No contribution display
    exists today: per-student credits are stored data only, and their display policy is [Future].
- **[Approved]** Per-student detail is teacher-only (PKG C-2, C-3), and not used for grading, ranking or discipline
  (C-7).
  - Students see team-level state only.
  - Students see participation only after completion and in positive wording (C-4).
- **[Approved]** No unnecessary display of student names or individual actions. Teams are shown as teams ("1팀 · 3명"),
  not as lists of names (DV P-7).
- **[Approved]** Team-level or anonymous feedback first.
- **[Approved]** Balance between teacher needs and student protection.
  - In class: what is needed to run the lesson (PKG I-10).
  - Analysis: after the lesson.
  - Minimum data (OX-13).
- **[Approved]** Test accounts and test data are separate from real users.
  - Test data uses neutral names and test-only accounts.
  - It has a deletion deadline and an approved clean-up ([M3 readiness record](../m3/stage1-gate3-hosted-readiness-proposal.md)
    section A, TD-1 to TD-9, section B).
- **[Approved]** Retention and deletion are decided by the data-governance
  documents, not by this document. Their tracked state: the
  [D-6 policy](../pilot/12-d6-data-governance-policy.md) is final text awaiting
  signature and not in force, and it does not cover student crossword play; the
  [crossword attempts governance draft](../pilot/14-crossword-attempts-governance-draft.md)
  has PM review GO but is a draft, not in force, and covers individual play only.
  Team and shared-attempt data has no data-governance entry yet.

Wording rule: do not claim "EduQuest records no student data". The product stores accounts, enrolments, attempts, cell
writers and credits for teacher diagnosis. The attempt also holds counters (checks, reveals, 초성, wrong submits) and a
server-capped active-time total ([Current]: `supabase/migrations/20261019000002_crossword_attempts.sql`; the save
function caps each save at 30 s and at the wall-clock time since the previous save; its governance entry is the
[crossword attempts governance draft](../pilot/14-crossword-attempts-governance-draft.md) section 1, PM review GO,
not yet in force). Active time is a limited total of time with recent input while the play screen is visible. It is
not focus, presence, attention or attendance tracking, it is not a recording of behaviour, and it is never used to
compare or rank students, for grading or discipline, or for mastery or permanent growth; it is never presented as a
comparison screen or a surveillance feature. The accurate claim is minimum, purpose-bound, teacher-scoped data.

---

## 9. Visual and interaction design

The visual direction below is **provisional until student validation** (DV section 4). Design Vision is not a UI
specification (no colours, layouts or components), and its provisional state is unchanged.

**K-7 (resolved, PM 2026-11-15).** The classic / retro direction is **not an official UI system**. It is a [Future]
exploration in which readability and accessibility come first.

| Direction | Label |
|---|---|
| classic / retro game feeling | [Future] exploration (K-7); not an official UI system; to be compared with middle- and high-school students (DV 4) |
| learning readability first | [Approved] (CE-11; DV P-4, P-10) |
| clear cell borders; clear current cell and word direction | [Approved] |
| limited colour palette | [Future] exploration, provisional (DV 4) |
| short, clear success feedback; no constant celebration | [Approved] (DV P-3) |
| sufficient touch targets | [Approved] |
| state never shown by colour alone | [Approved] (accessibility; [TalkBack plan](../m2/20-talkback-validation-plan.md)) |
| clue, board and input keep their priority on small screens | [Approved] |

**[Non-goal]** heavy neon and moving backgrounds; animations that cover input; small text; decoration that pushes clues
aside; UI that makes the input focus unclear (CE-11; PKG H-5; DV P-10).

---

## 10. Korean input, synchronization and accessibility

Product quality criteria. Evidence lives in the cited documents and is not repeated here.

| Criterion | Label | Evidence |
|---|---|---|
| Windows Korean IME composition is protected | [Approved]; [Current] (local) | M3 F.16 (IME-1 to IME-3); [M2-2.4 play plan](../m2/07-m2-2-4-student-play-plan.md); [M2-2.4a foundation](../m2/08-m2-2-4a-student-play-foundation-plan.md) |
| blur and composition end are handled | [Approved]; [Current] (local) | M3 F.15, F.16 |
| polling and remote updates never overwrite an active composition | [Approved]; [Current] (local) | M3 F.15, F.16 |
| one Hangul syllable per cell in Hangul puzzles, validated on the server | [Approved]; [Current] (local; Migration 34 also applied to Acceptance). Hosted PLAY-E5-1 **FAIL / BLOCKER** stands | M3 F.13, F.15, F.17 |
| state kept after reload | [Approved]; [Current] (local) | section 4: `src/features/crossword/play/service.ts` (`startOrResume`); `supabase/tests/00018_crossword_team_play.test.sql` ("starting again resumes"); hosted C-4 "survives reload" failed (M3 F.13) |
| convergence on slow networks | [Approved]; hosted C-4 **FAIL / BLOCKER** stands; the fix has local evidence only | M3 F.13, F.15 |
| mobile input (Android tablets and phones) | [Approved] requirement; validation planned | [device validation](../m2/09-g5-device-validation.md); [Galaxy Tab plan](../m2/21-hosted-acceptance-and-galaxy-tab-validation-plan.md) |
| accessible focus, state and error presentation | [Approved] requirement | [TalkBack plan](../m2/20-talkback-validation-plan.md) |

Broader real-user IME validation is deferred to the pilot (M3 F.16).

---

## 11. Service differentiation

The comparisons below are by **product type**, not by company. Each type has real strengths, and EduQuest does not
claim that others lack them.

### 11.1 AI worksheet and problem generators

- **Typical flow:** AI generates → the student solves alone → accuracy.
- **EduQuest:** content is generated → the teacher reviews and places it → the team solves together → the teacher runs
  and intervenes → a personal growth record follows.
- Today, content comes from teacher CSV word sets and a deterministic generator, not AI ([Current]). AI content
  generation is [Future] (K-8) and the growth record is [Future].

### 11.2 Live quiz games

- **Typical strengths:** instant response, speed and competition, short sessions.
- **EduQuest's difference:**
  - team problem solving;
  - participation spread across the team;
  - a visible collaboration process;
  - a persistent student identity;
  - lesson operation and growth (growth [Future]).
- Speed-based individual competition is not a goal (constitution rules 4, 5).

### 11.3 Crossword tools

- **Typical features:** individual completion, static puzzles.
- **EduQuest's difference:**
  - a shared team board;
  - synchronized play;
  - Korean IME safety;
  - teacher assignment;
  - team help requests;
  - a link to the growth record ([Future]).

### 11.4 General collaborative editors

- **Typical strength:** free shared editing.
- **EduQuest's difference:**
  - an answer and clue structure;
  - character and save validation;
  - team participation conditions;
  - teacher observation and intervention;
  - activity closing and result interpretation;
  - information boundaries that protect students.

---

## 12. Defensible product advantages

Simple AI problem generation is **not** claimed as an advantage.

| # | Strategic axis | State |
|---|---|---|
| 1 | a data model built for classroom operation (Course Room, roster, assignment, team, shared attempt, help request) | [Current] (team parts local) |
| 2 | a collaboration-state and synchronization model (revision checks, locked cells, convergence) | [Current] (local); hosted C-4 FAIL / BLOCKER stands |
| 3 | stable Korean classroom input (IME composition, Hangul validation) | [Current] (local); hosted PLAY-E5-1 FAIL / BLOCKER stands |
| 4 | information boundaries that protect students (team-level student view, teacher-only detail, no rankings) | [Approved]; [Current] for the implemented screens: the team screens have local implementation evidence only, their feature flags remain OFF, and hosted Gate 3 has not passed |
| 5 | a persistent student identity and growth record | identity [Approved]; growth record [Future] |
| 6 | an AI content flow that reduces teacher workload, with teacher review before use | AI generation [Future] (K-8); the teacher review and publish step for generated crosswords exists ([Current]) |

---

## 13. Expansion beyond the crossword

The crossword is the **first activity type**, not the limit of the product. **[Approved]**

Expansion candidates, all **[Future]** and none promised or scheduled:
- concept-linking puzzles;
- sentence reordering;
- classification;
- event sequencing;
- science process ordering;
- vocabulary-definition matching;
- team reasoning;
- staged-hint missions;
- information-gap activities.

Each candidate passes section 14 and the collaboration governance before design.

| Shared platform base | State |
|---|---|
| Course Room | [Current] (stored as a classroom) |
| Assignment | [Current] |
| Team | [Current] (local) |
| Shared Attempt | [Current] (local), crossword-specific today |
| Structured Signals | [Near-term] (not built) |
| Teacher Operations (launch, in-class view, close) | [Current] in part |
| Growth Record | [Future] |

---

## 14. Product decision test

Before design, every proposal follows the governance rule:
1. cite the collaboration governance package;
2. list its conflicts first;
3. explain its alignment with the constitution.

Then it answers these questions:

1. Does it reduce the teacher's preparation and operating load in a real lesson?
2. Does it increase meaningful team participation rather than one student's monopoly?
3. Does it avoid any individual ranking or direct comparison of students (prohibited), and any unnecessary exposure of
   a student?
4. Does it keep growth attribution tied to the persistent student identity across Course Room membership changes,
   teams and sessions, without assuming cross-Course-Room access, retention duration, transfer or portability that
   has no explicit data-governance decision (section 7)?
5. Is it safe with Korean input, on mobile and on slow networks?
6. Does the game layer keep learning content readable and the learning goal intact?
7. Can the teacher understand the situation and intervene?
8. Are data retention, deletion and permission boundaries clear?
9. Does any external positioning avoid presenting [Future] capabilities as current, and follow the visible-qualifier
   and quotation rules in section 15? This covers every external use of the AI content creation sentence, long-term
   growth records, the teacher positioning sentence and the student / parent positioning sentence.

| Verdict | Meaning |
|---|---|
| **ALIGN** | passes all questions and has no governance conflict |
| **ALIGN WITH CONDITIONS** | passes once named conditions are met; the conditions go into its package |
| **HOLD** | has a conflict with an approved document, or an unanswered question; stops for a PM decision |
| **REJECT** | contradicts a non-negotiable rule or a rejected item (PKG E.2) that the PM has not amended |

These verdict words are new in this document. They do not replace the approval words of the gates (PASS, STOP,
GO / NO-GO).

---

## 15. Approved positioning language

The sentences below are **positioning language and product direction**. They do not guarantee that every element is
implemented today (section 0.1).

| Audience | Korean (approved) | English rendering |
|---|---|---|
| default | "AI 콘텐츠 생성, 실시간 협력, 교사 운영, 장기 성장 기록을 하나의 수업 흐름으로 연결하는 플랫폼" | a platform that connects AI content creation, live collaboration, teacher operation and long-term growth records in one lesson flow |
| teachers | "AI로 만든 학습 콘텐츠를 실제 교실에서 팀 활동으로 운영할 수 있게 하는 협력형 학습 플랫폼" | a collaborative learning platform that lets teachers run AI-made learning content as team activities in real classrooms |
| students and parents | "혼자 정답을 맞히는 퀴즈가 아니라, 팀이 함께 생각하고 하나의 답을 완성하는 학습 게임" | not a quiz you answer alone, but a learning game where a team thinks together and completes one answer |

Usage conditions:
- **AI content creation is [Future] (K-8)**, and so are long-term growth records. AI may appear in product direction
  and positioning, but never as a description of the current release.
- **"실시간 협력" (K-4)** means an experience: the team's state converges within a reasonable time from the user's point
  of view. It is not a transport commitment. It does not promise push, WebSocket or Supabase Realtime. Today's
  synchronization is polling (section 4).
- **External use (R-7).**
  - Any external sentence that mentions AI content creation or long-term growth records carries a **visible
    qualifier** that these are planned capabilities (for example "향후 제공 예정" / "planned").
  - The teacher sentence is **never quoted alone** as a description of the current product.
  - External material shows current features and future direction together and tells them apart (section 0.1).

---

## 16. Current boundaries and non-goals

**[Non-goal]** EduQuest is not, and does not become:

- a service with individual rankings or direct individual comparison on any student, projected or teacher screen,
  including teacher lists sorted by contribution, correct answers, speed, progress, participation volume, help or time
  (**[Approved] non-goal**, prohibited, not minimised: CON rules 4, 5; OX-5; OPS F-8; K-3);
- a social service built around chat (free text is rejected or deferred: PKG H.6, I-7);
- a service where AI runs lessons without teacher review (the teacher reviews and publishes; OX-6, OX-7);
- a product permanently limited to the crossword (section 13);
- a product that adds features at the cost of lesson-operation complexity (OX-1, OX-2);
- a game whose decoration outranks learning readability (CE-11);
- a product that treats a QR code, nickname, device or session as the student's permanent identity (constitution
  "Student identity");
- an independent student app outside school, an open student community, or a B2C pivot
  ([Long-Term Product Direction](../governance/long-term-product-direction-v1.md) section 11).

---

## 17. Conflict decisions K-1 to K-8 (resolved by the PM, 2026-11-15)

All eight conflicts between the PM brief of 2026-11-12 and the approved governance documents are **resolved**. Every
decision keeps the approved document in force; none of them amends a level-1 or level-2 document.

**Identifiers.** K-1 to K-8 here are product conflict-decision identifiers. They are unrelated to the conflict rules
K-1 to K-10 of the [Gate 3 package](../m3/stage1-gate3-integrated-implementation-package.md) appendix B and to the
`K-*` IME / conflict identifiers in code comments.

| # | Topic | Approved document kept | PM decision (2026-11-15) | Classification | Status |
|---|---|---|---|---|---|
| K-1 | participation bonus, extra points, team items, teacher-granted bonus | PKG B-5; OPS H-3 ("모두 참여 달성" is recognition only: no points, badges, items or ranking effect); PKG E.2 | keep the collaborative game direction; "recognition is possible, but no points" takes precedence; point-based bonuses and items are not implemented before a separate governance amendment | [Future] / HOLD | **resolved** |
| K-2 | collaborative contribution, help requests, persistence of participation as growth | CON rule 3; GM; OPS H-2, G-2; PKG H-11 | not part of the official growth and mastery record, which stays personal recall and learning change; participation and help requests are candidates for the teacher's lesson-operation observation | [Future] operational insight, not mastery | **resolved** |
| K-3 | the brief's wording "minimise individual public rankings" | CON rules 4, 5 and their interpretation | prohibited, not minimised; no student, projected or teacher screen ranks, orders or directly compares individual students; teacher lists use roster order or name, never contribution, correct answers, speed, progress, participation volume, help or time; a teacher's view of a student's state is for support and intervention and is not a ranking (section 8) | [Approved] non-goal | **resolved** |
| K-4 | "실시간 협력" | PKG I-11 (Realtime excluded from the first Gate 3) | an experience in which team state converges within a reasonable time for the user; no commitment to push, WebSocket or Supabase Realtime; the current implementation is polling | [Approved] experience goal / [Current] polling | **resolved** |
| K-5 | additional signal or request types, incl. "팀원이 참여하기 어려워요"; a request type for teachers | OPS G-1 (single help request); PKG C-5, H-8 | the current approved model is the single help request; additional types are not implemented before their own design and a student-protection review; "입력이 제대로 되지 않아요" is a technical-fault help-request candidate, not a member or social signal, and never used to judge participation, contribution, growth or mastery | [Future] / HOLD (unapproved candidate wording; label corrected from "[Near-term] / HOLD" by R3 N-1, decision unchanged); the technical-fault candidate [Future] / HOLD | **resolved** |
| K-6 | the brief's term mapping that rendered a member signal as "도움 요청" | PKG H-8 (help requests and member signals are separate types) | the help request and a member signal are separate concepts; the mapping example is removed (section 3.1) | terminology | **resolved** |
| K-7 | classic / retro visual direction | DV 4 (visual expression provisional until student validation) | not an official UI system; a readability- and accessibility-first exploration; DV keeps its provisional state | [Future] exploration | **resolved** |
| K-8 | AI content generation as a differentiator | M2-2 design (deterministic generator chosen; AI-assisted words or clues not chosen) | may appear in product direction and positioning; never described as current implementation | [Future] | **resolved** |

**Older documents that are partly outdated (not edited by this document).**
- [Student learning profile](01-student-learning-profile.md) (vision note, 2026-10-17):
  - its growth measures and achievement examples are superseded where they differ (GM header, C-3);
  - "Other students see nicknames only" predates the identity principle (constitution 2026-11-03).
- [M2-3 competition framework](../m2/06-m2-3-competition-framework.md) (planning note): its leaderboard planning
  predates constitution rules 4, 5 and PKG E.2. Where they differ, the governance documents apply.

---

## Related governance and evidence

Only existing documents are listed. The texts of Collaboration Vision v3.0, Teacher / Student Information Boundary
v1.0 and Student Behavior Model v1.0 are recorded in the collaboration package. Their full source text is still marked
"pending" there.

| Topic | Document | Role |
|---|---|---|
| value order, non-negotiable rules, student identity | [PROJECT_CONSTITUTION](../../PROJECT_CONSTITUTION.md) | Governing principle |
| governance hierarchy and review levels | [Governance README](../governance/README.md) | Governing principle |
| collaboration vision (B), teacher / student boundary (C), behaviour model (D), communication policy and structured signals (H), supersessions (I) | [Collaboration Governance Package v1](../governance/eduquest-collaboration-governance-package-v1.md) | Governing principle |
| classroom operation, help requests, scoring | [Teacher Dashboard and Classroom Operations v1](../governance/teacher-dashboard-and-classroom-operations-v1.md) | Detailed policy |
| teacher workflows, identity direction | [Teacher Package Specification v1](../governance/teacher-package-specification-v1.md) | Detailed policy |
| operational UX principles OX-1 to OX-13 | [Operational UX Principles v1.0](../governance/operational-ux-principles-v1.md) | Governing principle |
| design vision | [Design Vision v1](../governance/design-vision-v1.md) | Governing principle (visual expression provisional) |
| growth model | [Growth Model and Mastery v1](../governance/growth-model-and-mastery-v1.md) | Governing principle |
| long-term product direction | [Long-Term Product Direction v1](../governance/long-term-product-direction-v1.md) | Governing principle (conditionally approved) |
| data governance, retention, deletion | [D-6 data governance policy](../pilot/12-d6-data-governance-policy.md) · [crossword attempts governance draft](../pilot/14-crossword-attempts-governance-draft.md) | Data governance, not in force (D-6: final text, awaiting signature; 14: draft, PM review GO) |
| first activity type: content and generator | [M2-1 CSV content pipeline](../m2/01-csv-content-pipeline.md) · [M2-2 puzzle generation design](../m2/19-m2-2-puzzle-generation-design.md) | Implementation evidence |
| individual play and Korean IME design | [M2-2.4 student play plan](../m2/07-m2-2-4-student-play-plan.md) · [M2-2.4a foundation plan](../m2/08-m2-2-4a-student-play-foundation-plan.md) | Implementation evidence |
| device and accessibility validation | [G.5 device validation](../m2/09-g5-device-validation.md) · [TalkBack plan](../m2/20-talkback-validation-plan.md) · [Galaxy Tab plan](../m2/21-hosted-acceptance-and-galaxy-tab-validation-plan.md) | Implementation evidence |
| team play and shared board (first Gate 3) | [Gate 3 integrated implementation package](../m3/stage1-gate3-integrated-implementation-package.md) | Implementation evidence |
| shared-board and IME evidence, hosted Gate 3 record | [Gate 3 hosted readiness record](../m3/stage1-gate3-hosted-readiness-proposal.md) (F.13 to F.17) | Implementation evidence |
| early learning-profile vision | [Student learning profile](01-student-learning-profile.md) | Historical decision |
| early competition planning; competition safety rule CE-11 | [M2-3 competition framework](../m2/06-m2-3-competition-framework.md) | Historical decision (sections 0 to 10); the PM addendum 2 (CE-1 to CE-12, cited here for CE-11) is an approved PM decision |

---

## Changes

| Date | Change |
|---|---|
| 2026-11-12 | First text: PM-approved product definition and differentiation principle; synthesis of the governance documents; conflicts K-1 to K-8 recorded for PM decision (R1) |
| 2026-11-15 | Verification against the source documents and the code (R1): source abbreviations added (0.1); current UI label "학급" for the Course Room (3.1); approved signal examples listed as [Near-term] (6); growth citation corrected to CON rule 3 / OPS H-1 (7); CE-11 source noted (related documents). No principle changed |
| 2026-11-15 | PM decisions on K-1 to K-8 recorded; all resolved, each keeping the approved governance documents in force (section 17). Reflected in sections 3.1 (K-6), 4 (K-3, K-4), 5 (K-1), 6 (K-5), 7 (K-2), 8 (K-3), 9 (K-7), 11, 12 and 15 (K-4, K-8), 16 (K-3). Gate 3 evidence restricted to M3 sections committed before this text (F.13 to F.17); no later M3 section is used as evidence (R1) |
| 2026-11-15 | R2 Same-Session Red Team Review: **HOLD**. Corrections R-1 to R-7 applied: hierarchy below level 2 and above level 3, amendment only through the governing document's process (0.2); ranking prohibition on every screen, teacher ordering and allowed diagnostics (8, 14, 16, 17); stored data vs interpretation vs prohibited use (1, 7); PKG F priority order (4); polling interval not a service level (4); technical-fault candidate (6, 17); external AI qualifier (15). Editorial E-1 to E-7 applied (status, 0.1, 4, 6, 7, 17). Independent R3 pending |
| 2026-11-15 | Independent R3 Review: **HOLD** (blockers B-1, B-2; notes N-1 to N-7). B-1: attendance / connection state removed from the allowed teacher diagnostics; "missing" defined as no first input in this class session (OX-4); presence, focus, tab and attention tracking recorded as not approved, any presence feature [Future] / HOLD (8). B-2: technical faults removed from the allowed diagnostics and kept only as the [Future] / HOLD technical-fault candidate (8, 6). N-1 signal candidates relabelled [Future] / HOLD (6, 17); N-2 decision-test question 9 on external positioning (14); N-3 identity attribution vs data-governance decisions (7, 14); N-4 teacher diagnostic figures vs direct comparison (8); N-5 "shipped" replaced (12); N-6 governance README review state; N-7 reload evidence (10). Independent R3 re-review pending; not final |
| 2026-11-15 | Independent R3 re-review: **HOLD** (B-1, B-2 resolved; blocker B-3; notes W-1, W-2). B-3: the item "the detail of a student the teacher explicitly selects" removed from the allowed diagnostics; in-class means fixed to student state, the team help request, the blocked team and the teacher-only filled / total progress (TPS 7; PKG I-10); per-student detail limited to the post-session individual progress view with its field and ordering limits; "last activity" defined as a save timestamp, not presence (8). W-1: attempt counters and the server-capped active-time total added to the stored-data wording rule, with their limits (8). W-2: "missing" limited to actively enrolled students (8). N-4 sentence narrowed to hold only under all its conditions (8). Final independent re-review pending; not final, not approved for staging |
| 2026-11-15 | Final independent R3 review: **PASS WITH CONDITIONS** (no blocker; one condition on data-governance authority labels). D-6 / pilot-14 authority correction applied (8; related-documents table): D-6 is final text, awaiting signature, not in force, and excludes student crossword play; pilot/14 is a draft with PM review GO, not in force, covering individual play only; team and shared-attempt data has no data-governance entry. Expression-only confirmation pending; not staged; final PM staging decision pending. Then: expression-only confirmation **PASS**; PM staging decision **approved** for exactly this document and the governance README; not yet staged at the time of this edit; commit and push are separate decisions |
