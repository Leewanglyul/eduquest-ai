BEGIN;
SELECT plan(27);

-- H-5, migration 20270101000001: fn_crossword_team_save keeps a teammate's newer letter when a late save arrives.
-- Fixtures as in 00018 (rolled back): t.a1 is a team assignment (1팀 = c1 c2 c3, 2팀 = c4), t.a2 is individual (c7).

INSERT INTO auth.users (id, instance_id, aud, role, email)
SELECT v.id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', v.email
FROM (VALUES
  ('00000000-0000-4000-8000-0000000000b1', 's1@t.invalid'), ('00000000-0000-4000-8000-0000000000b2', 's2@t.invalid'),
  ('00000000-0000-4000-8000-0000000000b3', 's3@t.invalid'), ('00000000-0000-4000-8000-0000000000b4', 's4@t.invalid'),
  ('00000000-0000-4000-8000-0000000000b5', 's5@t.invalid'), ('00000000-0000-4000-8000-0000000000b6', 's6@t.invalid'),
  ('00000000-0000-4000-8000-0000000000b7', 's7@t.invalid'),
  ('00000000-0000-4000-8000-0000000000d7', 'co@t.invalid'), ('00000000-0000-4000-8000-0000000000d8', 'other@t.invalid'),
  ('00000000-0000-4000-8000-0000000000d9', 'admin@t.invalid'), ('00000000-0000-4000-8000-0000000000da', 'foreign@t.invalid'),
  ('00000000-0000-4000-8000-0000000000db', 'susp@t.invalid')
) AS v(id, email);
INSERT INTO public.profiles (id, school_id, role, display_name, status) VALUES
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000000000a1', 'student', 'S1', 'active'),
  ('00000000-0000-4000-8000-0000000000b2', '00000000-0000-4000-8000-0000000000a1', 'student', 'S2', 'active'),
  ('00000000-0000-4000-8000-0000000000b3', '00000000-0000-4000-8000-0000000000a1', 'student', 'S3', 'active'),
  ('00000000-0000-4000-8000-0000000000b4', '00000000-0000-4000-8000-0000000000a1', 'student', 'S4', 'active'),
  ('00000000-0000-4000-8000-0000000000b5', '00000000-0000-4000-8000-0000000000a1', 'student', 'S5', 'active'),
  ('00000000-0000-4000-8000-0000000000b6', '00000000-0000-4000-8000-0000000000a1', 'student', 'S6', 'active'),
  ('00000000-0000-4000-8000-0000000000b7', '00000000-0000-4000-8000-0000000000a1', 'student', 'S7', 'active'),
  ('00000000-0000-4000-8000-0000000000d7', '00000000-0000-4000-8000-0000000000a1', 'teacher', 'CoTeacher', 'active'),
  ('00000000-0000-4000-8000-0000000000d8', '00000000-0000-4000-8000-0000000000a1', 'teacher', 'OtherTeacher', 'active'),
  ('00000000-0000-4000-8000-0000000000d9', '00000000-0000-4000-8000-0000000000a1', 'admin', 'Admin', 'active'),
  ('00000000-0000-4000-8000-0000000000da', '00000000-0000-4000-8000-0000000000a2', 'teacher', 'ForeignTeacher', 'active'),
  ('00000000-0000-4000-8000-0000000000db', '00000000-0000-4000-8000-0000000000a1', 'teacher', 'Suspended', 'suspended');
INSERT INTO public.students (id, school_id, profile_id, student_no, grade)
SELECT ('00000000-0000-4000-8000-0000000000c' || n)::uuid, '00000000-0000-4000-8000-0000000000a1',
       ('00000000-0000-4000-8000-0000000000b' || n)::uuid, n::text, '1'
FROM generate_series(1, 7) n;
INSERT INTO public.classrooms (id, school_id, owner_id, name) VALUES
  ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000001', 'A'),
  ('00000000-0000-4000-8000-0000000000d2', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000001', 'B');
INSERT INTO public.classroom_enrollments (classroom_id, student_id)
SELECT '00000000-0000-4000-8000-0000000000d1', ('00000000-0000-4000-8000-0000000000c' || n)::uuid FROM generate_series(1, 6) n;
INSERT INTO public.classroom_enrollments (classroom_id, student_id) VALUES
  ('00000000-0000-4000-8000-0000000000d2', '00000000-0000-4000-8000-0000000000c7');
INSERT INTO public.classroom_teachers (classroom_id, teacher_id) VALUES
  ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000d7');

INSERT INTO public.content_sets (id, school_id, owner_id, classroom_id, title) VALUES
  ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000d1', 'S1');
INSERT INTO public.content_entries (id, set_id, position, term, definition, answer, script, normalizer_version) VALUES
  ('00000000-0000-4000-8000-00000000f001', '00000000-0000-4000-8000-0000000000e1', 1, '사과', 'c1', '사과', 'hangul', 1),
  ('00000000-0000-4000-8000-00000000f002', '00000000-0000-4000-8000-0000000000e1', 2, '과일', 'c2', '과일', 'hangul', 1),
  ('00000000-0000-4000-8000-00000000f003', '00000000-0000-4000-8000-0000000000e1', 3, '일기', 'c3', '일기', 'hangul', 1),
  ('00000000-0000-4000-8000-00000000f004', '00000000-0000-4000-8000-0000000000e1', 4, '기차', 'c4', '기차', 'hangul', 1),
  ('00000000-0000-4000-8000-00000000f005', '00000000-0000-4000-8000-0000000000e1', 5, '차례', 'c5', '차례', 'hangul', 1);
SELECT set_config('t.words', '[
  {"number":1,"direction":"across","row":0,"col":0,"answer":"사과","clue":"빨간 과일","entryId":"00000000-0000-4000-8000-00000000f001"},
  {"number":2,"direction":"down","row":0,"col":1,"answer":"과일","clue":"먹는 것","entryId":"00000000-0000-4000-8000-00000000f002"},
  {"number":3,"direction":"across","row":1,"col":1,"answer":"일기","clue":"매일 쓰는 글","entryId":"00000000-0000-4000-8000-00000000f003"},
  {"number":4,"direction":"down","row":1,"col":2,"answer":"기차","clue":"레일 위의 탈것","entryId":"00000000-0000-4000-8000-00000000f004"},
  {"number":5,"direction":"across","row":2,"col":2,"answer":"차례","clue":"순서","entryId":"00000000-0000-4000-8000-00000000f005"}
]', true);
SELECT set_config('t.hash', 'ff0717a4eabd6ea0d7d445cb0f38f651ac3043f027f7ee33aba1b56d5bc5a113', true);
INSERT INTO public.crossword_preview_tickets (id, school_id, actor_id, set_id, token_hash, placement_hash, expires_at)
VALUES ('00000000-0000-4000-8000-0000000a0001', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000001',
        '00000000-0000-4000-8000-0000000000e1', 'th', current_setting('t.hash'), now() + interval '15 minutes');
SELECT set_config('t.p', (public.fn_save_crossword('00000000-0000-4000-8000-0000000a0001', '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-0000000000a1', 'th', '00000000-0000-4000-8000-0000000000e1', 'Puzzle 1', 'normal', '{}'::jsonb,
  '{"words":5}'::jsonb, 7::bigint, 1, current_setting('t.hash'), 3, 4, current_setting('t.words')::jsonb, 25, 5, NULL) ->> 'puzzleId'), true);
UPDATE public.crossword_puzzles SET settings = jsonb_build_object('play',
  '{"prefillPercent":0,"revealsPerStudent":2,"checksAllowed":5,"checkMode":"onRequest","chosungAllowed":true}'::jsonb)
WHERE id = current_setting('t.p')::uuid;
SELECT public.fn_publish_crossword(current_setting('t.p')::uuid, '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a1',
  ARRAY['00000000-0000-4000-8000-0000000000d1','00000000-0000-4000-8000-0000000000d2']::uuid[], NULL, NULL);
SELECT set_config('t.a1', (SELECT id::text FROM public.crossword_assignments WHERE puzzle_id = current_setting('t.p')::uuid AND classroom_id = '00000000-0000-4000-8000-0000000000d1'), true);
SELECT set_config('t.a2', (SELECT id::text FROM public.crossword_assignments WHERE puzzle_id = current_setting('t.p')::uuid AND classroom_id = '00000000-0000-4000-8000-0000000000d2'), true);
-- d2 belongs to d8 from here on.
UPDATE public.classrooms SET owner_id = '00000000-0000-4000-8000-0000000000d8' WHERE id = '00000000-0000-4000-8000-0000000000d2';

CREATE FUNCTION pg_temp.s(p_n integer) RETURNS uuid LANGUAGE sql AS $$ SELECT ('00000000-0000-4000-8000-0000000000c' || p_n)::uuid $$;
CREATE FUNCTION pg_temp.u(p_x text) RETURNS uuid LANGUAGE sql AS $$ SELECT ('00000000-0000-4000-8000-0000000000' || p_x)::uuid $$;
CREATE FUNCTION pg_temp.t1() RETURNS uuid LANGUAGE sql AS $$ SELECT '00000000-0000-4000-8000-000000000001'::uuid $$;
CREATE FUNCTION pg_temp.sch() RETURNS uuid LANGUAGE sql AS $$ SELECT '00000000-0000-4000-8000-0000000000a1'::uuid $$;
CREATE FUNCTION pg_temp.a1() RETURNS uuid LANGUAGE sql AS $$ SELECT current_setting('t.a1')::uuid $$;
CREATE FUNCTION pg_temp.a2() RETURNS uuid LANGUAGE sql AS $$ SELECT current_setting('t.a2')::uuid $$;
CREATE FUNCTION pg_temp.size(p_team uuid) RETURNS integer LANGUAGE sql AS $$
  SELECT count(*)::int FROM public.crossword_team_members WHERE team_id = p_team $$;
CREATE FUNCTION pg_temp.x(p_name text) RETURNS uuid LANGUAGE sql AS $$ SELECT current_setting('t.' || p_name)::uuid $$;
CREATE FUNCTION pg_temp.rev(p_attempt uuid) RETURNS bigint LANGUAGE sql AS $$ SELECT revision FROM public.crossword_attempts WHERE id = p_attempt $$;
CREATE FUNCTION pg_temp.writer(p_attempt uuid, p_key text) RETURNS uuid LANGUAGE sql AS $$
  SELECT student_id FROM public.crossword_attempt_cell_writers WHERE attempt_id = p_attempt AND cell_key = p_key $$;
CREATE FUNCTION pg_temp.credits(p_attempt uuid, p_num int, p_dir text) RETURNS text LANGUAGE sql AS $$
  SELECT COALESCE(string_agg('c' || right(student_id::text, 1), ',' ORDER BY student_id), '')
  FROM public.crossword_attempt_word_credits WHERE attempt_id = p_attempt AND number = p_num AND direction = p_dir::public.crossword_direction $$;
CREATE FUNCTION pg_temp.solved(p_attempt uuid) RETURNS text LANGUAGE sql AS $$
  SELECT COALESCE(string_agg(number || left(direction::text, 1), ',' ORDER BY number, direction), '')
  FROM public.crossword_attempt_word_solves WHERE attempt_id = p_attempt $$;

SELECT public.fn_set_crossword_assignment_mode(pg_temp.t1(), pg_temp.sch(), pg_temp.a1(), 'team');
SELECT set_config('t.T1', public.fn_crossword_team_create(pg_temp.t1(), pg_temp.sch(), pg_temp.a1(), '1팀') ->> 'teamId', true);
SELECT set_config('t.T2', public.fn_crossword_team_create(pg_temp.t1(), pg_temp.sch(), pg_temp.a1(), '2팀') ->> 'teamId', true);
SELECT public.fn_crossword_team_assign(pg_temp.t1(), pg_temp.sch(), pg_temp.x('T1'), pg_temp.s(n)) FROM generate_series(1, 3) n;
SELECT public.fn_crossword_team_assign(pg_temp.t1(), pg_temp.sch(), pg_temp.x('T2'), pg_temp.s(4));

CREATE FUNCTION pg_temp.cell(p_attempt uuid, p_key text) RETURNS text LANGUAGE sql AS $$
  SELECT cells ->> p_key FROM public.crossword_attempts WHERE id = p_attempt $$;
CREATE FUNCTION pg_temp.ts(p_n integer, p_attempt text, p_patch jsonb, p_expected jsonb) RETURNS jsonb LANGUAGE sql AS $$
  SELECT public.fn_crossword_team_save(pg_temp.s(p_n), pg_temp.x(p_attempt), p_patch, p_expected, 0) $$;

SELECT set_config('t.x', public.fn_crossword_play_start(pg_temp.s(1), pg_temp.a1(), '{}') ->> 'attemptId', true);
SELECT public.fn_crossword_play_start(pg_temp.s(2), pg_temp.a1(), '{}');

-- ---- Privileges ----
SELECT ok(NOT has_function_privilege('anon', f, 'EXECUTE') AND NOT has_function_privilege('authenticated', f, 'EXECUTE')
          AND has_function_privilege('service_role', f, 'EXECUTE'), 'service_role only')
FROM (VALUES ('public.fn_crossword_team_save(uuid,uuid,jsonb,jsonb,integer)')) v(f);
SELECT ok((SELECT NOT prosecdef AND proconfig @> ARRAY['search_path=pg_catalog, public'] FROM pg_proc
           WHERE oid = 'public.fn_crossword_team_save(uuid,uuid,jsonb,jsonb,integer)'::regprocedure),
          'SECURITY INVOKER with a pinned search_path');

-- ---- No conflict ----
SELECT is(pg_temp.ts(1, 'x', '{"0,0":"사"}', '{"0,0":null}'), '{"revision":1,"filled":1,"conflicts":[]}'::jsonb, 'an empty cell is saved');
SELECT is(pg_temp.writer(pg_temp.x('x'), '0,0'), pg_temp.s(1), 'with its writer');
SELECT is(pg_temp.ts(2, 'x', '{"0,0":"자"}', '{"0,0":"사"}') -> 'conflicts', '[]'::jsonb, 'a teammate who SAW the letter may change it (K-3)');
SELECT is(pg_temp.cell(pg_temp.x('x'), '0,0'), '자', 'and the change is there');

-- ---- The late save ----
SELECT is(pg_temp.ts(1, 'x', '{"0,0":"하","1,1":"일"}', '{"0,0":"사","1,1":null}'), '{"revision":3,"filled":2,"conflicts":["0,0"]}'::jsonb,
          'c1 had seen 사, c2 wrote 자 meanwhile: that cell is a conflict, the other one is saved');
SELECT is(pg_temp.cell(pg_temp.x('x'), '0,0') || pg_temp.cell(pg_temp.x('x'), '1,1'), '자일', 'the teammate''s letter stays');
SELECT is(pg_temp.writer(pg_temp.x('x'), '0,0'), pg_temp.s(2), 'and so does its writer');
SELECT is(pg_temp.ts(1, 'x', '{"0,0":null}', '{"0,0":"사"}') -> 'conflicts', '["0,0"]'::jsonb, 'a late deletion does not remove it either');
SELECT is(pg_temp.rev(pg_temp.x('x')), 3::bigint, 'a save made only of conflicts does not raise the revision');
SELECT ok(NOT (pg_temp.ts(1, 'x', '{"0,0":"하"}', '{"0,0":"사"}')::text ~ '자|0000000000c'), 'the answer carries no letter and no student');

-- ---- A resend after a lost answer is never a conflict with oneself ----
SELECT is(pg_temp.ts(1, 'x', '{"1,1":"일"}', '{"1,1":null}') -> 'conflicts', '[]'::jsonb, 'the same letter again');
SELECT is(pg_temp.ts(1, 'x', '{"1,1":"이"}', '{"1,1":null}') -> 'conflicts', '[]'::jsonb, 'a newer letter over one''s own saved letter');
SELECT is(pg_temp.cell(pg_temp.x('x'), '1,1'), '이', 'is saved');

-- ---- A cell a teammate emptied holds nobody's letter ----
SELECT pg_temp.ts(2, 'x', '{"1,1":null}', '{"1,1":"이"}');
SELECT is(pg_temp.ts(1, 'x', '{"1,1":"일"}', '{"1,1":"이"}') -> 'conflicts', '[]'::jsonb, 'writing into it is not a conflict');

-- ---- A detached writer (erased student) still counts as someone else ----
UPDATE public.crossword_attempt_cell_writers SET student_id = NULL WHERE attempt_id = pg_temp.x('x') AND cell_key = '0,0';
SELECT is(pg_temp.ts(1, 'x', '{"0,0":"하"}', '{"0,0":"사"}') -> 'conflicts', '["0,0"]'::jsonb, 'a letter without a writer is kept');

-- ---- Cells of the patch without an expectation, given cells, refusals ----
SELECT is(pg_temp.ts(1, 'x', '{"0,0":"사"}', '{}') -> 'conflicts', '[]'::jsonb, 'without an expectation the last save wins, as before');
SELECT public.fn_crossword_play_reveal(pg_temp.s(2), pg_temp.x('x'), '1,2', 0);
SELECT throws_ok($$SELECT pg_temp.ts(1, 'x', '{"1,2":"가"}', '{"1,2":null}')$$, 'P0001', 'CROSSWORD_PLAY_LOCKED_CELL', 'a given cell is refused as before (K-5)');
SELECT throws_ok($$SELECT pg_temp.ts(1, 'x', '{"0,0":"A"}', '{"0,0":"사"}')$$, 'P0001', 'CROSSWORD_PLAY_BAD_CHAR', 'the character rule holds');
SELECT throws_ok($$SELECT pg_temp.ts(1, 'x', '{"9,9":"가"}', '{"9,9":null}')$$, 'P0001', 'CROSSWORD_PLAY_BAD_CELL', 'the cell rule holds');
SELECT throws_ok($$SELECT pg_temp.ts(1, 'x', '{"0,0":"가"}', '{"0,1":null}')$$, 'P0001', 'CROSSWORD_PLAY_BAD_PATCH', 'an expectation must belong to the patch');
SELECT throws_ok($$SELECT pg_temp.ts(1, 'x', '{"0,0":"가"}', NULL)$$, 'P0001', 'CROSSWORD_PLAY_BAD_PATCH', 'expected is required');
SELECT throws_ok($$SELECT pg_temp.ts(4, 'x', '{"0,0":"가"}', '{"0,0":"사"}')$$, 'P0001', 'CROSSWORD_PLAY_NOT_FOUND', 'another team cannot save here');

-- ---- Individual attempt: no conflicts, same rules as the plain save ----
SELECT set_config('t.i', public.fn_crossword_play_start(pg_temp.s(7), pg_temp.a2(), '{}') ->> 'attemptId', true);
SELECT public.fn_crossword_play_save(pg_temp.s(7), pg_temp.x('i'), '{"0,0":"가"}', 0);
SELECT is(pg_temp.ts(7, 'i', '{"0,0":"사"}', '{"0,0":null}') -> 'conflicts', '[]'::jsonb, 'an individual attempt has no conflicts');
SELECT is(pg_temp.cell(pg_temp.x('i'), '0,0'), '사', 'the last save wins there');

UPDATE public.crossword_assignments SET status = 'closed', closed_at = now() WHERE id = pg_temp.a1();
SELECT throws_ok($$SELECT pg_temp.ts(1, 'x', '{"0,0":"하"}', '{"0,0":"사"}')$$, 'P0001', 'CROSSWORD_PLAY_READONLY', 'a closed assignment takes no save');

SELECT * FROM finish();
ROLLBACK;
