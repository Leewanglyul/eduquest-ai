-- 마이그레이션 35 Acceptance 적용: 2단계 적용
-- DB를 바꿉니다. 별도 승인 뒤에만 실행하세요. 한 문장으로 되어 있어, 중간에 실패하면 전부 취소됩니다.
-- 절차와 승인 조건: docs/m3/stage1-m35-acceptance-runbook.md. 파일 전체를 한 번에 실행하고, 일부만 골라 실행하지 마세요.

DO $apply$
DECLARE
  -- 1단계 50번 줄의 값을 작은따옴표 안에 붙여 넣으세요.
  v_target text := '여기에_대상_확인값';
  v_statements text[] := ARRAY[
    $m35s1$-- H-5 (2027-01-01): a late team save never replaces a teammate's newer letter. Function-only migration: no table, column,
-- constraint or row is added or changed, and fn_crossword_play_save keeps its body, its callers and its grants.
--
-- fn_crossword_team_save(student, attempt, patch, expected, active_ms)
--   p_expected: {"r,c": "사" | null}: for cells of the patch, the letter this browser had last seen there before the
--   student typed. Cells of the patch that are not in p_expected are saved as before.
--   A cell is a CONFLICT, and is left as the server has it, when all of these hold:
--     - the attempt is a team attempt;
--     - the server holds a letter there (writing into a cell a teammate emptied loses nobody's letter);
--     - that letter is neither the one this browser had seen nor the one it sends (a resend after a lost answer);
--     - the last writer is not this same student (their own earlier save whose answer was lost).
--   Given cells (prefill, reveal) are not judged here: they reach fn_crossword_play_save, which refuses them
--   (LOCKED_CELL) as before. Everything else of the patch is saved by fn_crossword_play_save, in this transaction and
--   under the row lock taken by fn_crossword_play_enter.
--   Returns {revision, filled, conflicts}: conflicts is an array of cell keys. Never a letter, never who wrote it.
--
-- Runs as the caller (service role only, like every play function).

CREATE FUNCTION public.fn_crossword_team_save(
  p_student_id uuid, p_attempt_id uuid, p_patch jsonb, p_expected jsonb, p_active_ms integer)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  r public.crossword_attempts;
  v_conflicts text[] := '{}';
BEGIN
  r := public.fn_crossword_play_enter(p_student_id, p_attempt_id, 'save');
  IF p_patch IS NULL OR pg_catalog.jsonb_typeof(p_patch) <> 'object'
     OR p_expected IS NULL OR pg_catalog.jsonb_typeof(p_expected) <> 'object' THEN
    RAISE EXCEPTION 'CROSSWORD_PLAY_BAD_PATCH' USING ERRCODE = 'P0001';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_catalog.jsonb_object_keys(p_expected) k WHERE NOT p_patch ? k) THEN
    RAISE EXCEPTION 'CROSSWORD_PLAY_BAD_PATCH' USING ERRCODE = 'P0001';
  END IF;

  IF public.fn_crossword_play_is_team(r.id) THEN
    v_conflicts := ARRAY(
      SELECT e.key
      FROM pg_catalog.jsonb_each(p_expected) e
      LEFT JOIN public.crossword_attempt_cell_writers w ON w.attempt_id = r.id AND w.cell_key = e.key
      WHERE r.cells ? e.key
        AND NOT (e.key = ANY (r.prefill_keys) OR e.key = ANY (r.revealed_keys))
        AND r.cells -> e.key IS DISTINCT FROM e.value
        AND r.cells -> e.key IS DISTINCT FROM p_patch -> e.key
        AND w.student_id IS DISTINCT FROM p_student_id
      ORDER BY e.key);
  END IF;

  RETURN public.fn_crossword_play_save(p_student_id, p_attempt_id, p_patch - v_conflicts, p_active_ms)
         || pg_catalog.jsonb_build_object('conflicts', pg_catalog.to_jsonb(v_conflicts));
END;
$$$m35s1$,
    $m35s2$REVOKE ALL ON FUNCTION public.fn_crossword_team_save(uuid, uuid, jsonb, jsonb, integer) FROM PUBLIC, anon, authenticated$m35s2$,
    $m35s3$GRANT EXECUTE ON FUNCTION public.fn_crossword_team_save(uuid, uuid, jsonb, jsonb, integer) TO service_role$m35s3$
  ];
  v_sql text;
BEGIN
  PERFORM pg_catalog.set_config('lock_timeout', '5s', true);
  PERFORM pg_catalog.set_config('statement_timeout', '30s', true);
  IF v_target <> pg_catalog.left(pg_catalog.md5((SELECT system_identifier::text FROM pg_catalog.pg_control_system()) || ':' || pg_catalog.current_database()), 12) THEN
    RAISE EXCEPTION 'M35_GUARD_TARGET: 대상 확인값이 1단계와 다릅니다. 아무것도 바뀌지 않았습니다.';
  END IF;
  LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE;
  IF NOT COALESCE(current_user = 'postgres', false) THEN RAISE EXCEPTION 'M35_GUARD_ROLE'; END IF;
  IF NOT COALESCE((SELECT pg_catalog.count(*) = 34 AND pg_catalog.md5(pg_catalog.string_agg(version, ',' ORDER BY version)) = 'f839acd0a1025a0229cf3cc5101d5898' FROM supabase_migrations.schema_migrations), false) THEN RAISE EXCEPTION 'M35_GUARD_HISTORY'; END IF;
  IF NOT COALESCE(NOT EXISTS (SELECT 1 FROM pg_catalog.pg_proc WHERE pronamespace = 'public'::regnamespace AND proname = 'fn_crossword_team_save'), false) THEN RAISE EXCEPTION 'M35_GUARD_EXISTS'; END IF;
  IF NOT COALESCE((SELECT pg_catalog.md5(pg_catalog.replace(prosrc, E'\r', '')) FROM pg_catalog.pg_proc WHERE oid = pg_catalog.to_regprocedure('public.fn_crossword_play_enter(uuid,uuid,text)')) = 'd1ff8ebd5ed6b2075a9a5a421bbf0ac8', false) THEN RAISE EXCEPTION 'M35_GUARD_DEPENDENCY: public.fn_crossword_play_enter(uuid,uuid,text)'; END IF;
  IF NOT COALESCE((SELECT pg_catalog.md5(pg_catalog.replace(prosrc, E'\r', '')) FROM pg_catalog.pg_proc WHERE oid = pg_catalog.to_regprocedure('public.fn_crossword_play_save(uuid,uuid,jsonb,integer)')) = 'b2eccd4aa0ec9540fc3647554d94a43b', false) THEN RAISE EXCEPTION 'M35_GUARD_DEPENDENCY: public.fn_crossword_play_save(uuid,uuid,jsonb,integer)'; END IF;
  IF NOT COALESCE((SELECT pg_catalog.md5(pg_catalog.replace(prosrc, E'\r', '')) FROM pg_catalog.pg_proc WHERE oid = pg_catalog.to_regprocedure('public.fn_crossword_play_is_team(uuid)')) = '18e7aaae95291cde0aa36745aa69c319', false) THEN RAISE EXCEPTION 'M35_GUARD_DEPENDENCY: public.fn_crossword_play_is_team(uuid)'; END IF;

  -- 붙여 넣을 때 섞일 수 있는 CR 글자를 없앤 뒤, 실행과 기록에 같은 글을 씁니다(34번 첫 적용 실패의 추정 원인).
  SELECT pg_catalog.array_agg(pg_catalog.replace(s, E'\r', '') ORDER BY i) INTO v_statements
  FROM pg_catalog.unnest(v_statements) WITH ORDINALITY u(s, i);
  IF pg_catalog.md5(pg_catalog.array_to_string(v_statements, E'\n--\n')) <> '7ff1a9d1290fc53f0a104512d7ddd3af' THEN
    RAISE EXCEPTION 'M35_GUARD_TEXT: 붙여 넣은 글이 원본과 다릅니다. 아무것도 바뀌지 않았습니다.';
  END IF;
  FOREACH v_sql IN ARRAY v_statements LOOP EXECUTE v_sql; END LOOP;
  INSERT INTO supabase_migrations.schema_migrations (version, name, statements)
  VALUES ('20270101000001', 'fn_crossword_team_save', v_statements);

  IF NOT COALESCE(EXISTS (SELECT 1 FROM pg_catalog.pg_proc p WHERE p.oid = pg_catalog.to_regprocedure('public.fn_crossword_team_save(uuid,uuid,jsonb,jsonb,integer)')
      AND NOT p.prosecdef AND p.proconfig = ARRAY['search_path=pg_catalog, public'] AND p.proowner = 'postgres'::regrole
      AND p.prorettype = 'jsonb'::regtype AND pg_catalog.md5(pg_catalog.replace(p.prosrc, E'\r', '')) = '2dbc8fac241f39e4fb96a13a0531f682'
      AND pg_catalog.has_function_privilege('service_role', p.oid, 'EXECUTE')
      AND NOT pg_catalog.has_function_privilege('anon', p.oid, 'EXECUTE')
      AND NOT pg_catalog.has_function_privilege('authenticated', p.oid, 'EXECUTE')
      AND NOT EXISTS (SELECT 1 FROM pg_catalog.aclexplode(p.proacl) a WHERE a.grantee = 0)), false) THEN RAISE EXCEPTION 'M35_POST_FUNCTION'; END IF;
  IF NOT COALESCE((SELECT pg_catalog.count(*) = 35 AND pg_catalog.max(version) = '20270101000001' FROM supabase_migrations.schema_migrations), false) THEN RAISE EXCEPTION 'M35_POST_HISTORY'; END IF;
  IF NOT COALESCE((SELECT pg_catalog.md5(pg_catalog.replace(prosrc, E'\r', '')) FROM pg_catalog.pg_proc WHERE oid = pg_catalog.to_regprocedure('public.fn_crossword_play_enter(uuid,uuid,text)')) = 'd1ff8ebd5ed6b2075a9a5a421bbf0ac8', false) THEN RAISE EXCEPTION 'M35_POST_DEPENDENCY: public.fn_crossword_play_enter(uuid,uuid,text)'; END IF;
  IF NOT COALESCE((SELECT pg_catalog.md5(pg_catalog.replace(prosrc, E'\r', '')) FROM pg_catalog.pg_proc WHERE oid = pg_catalog.to_regprocedure('public.fn_crossword_play_save(uuid,uuid,jsonb,integer)')) = 'b2eccd4aa0ec9540fc3647554d94a43b', false) THEN RAISE EXCEPTION 'M35_POST_DEPENDENCY: public.fn_crossword_play_save(uuid,uuid,jsonb,integer)'; END IF;
  IF NOT COALESCE((SELECT pg_catalog.md5(pg_catalog.replace(prosrc, E'\r', '')) FROM pg_catalog.pg_proc WHERE oid = pg_catalog.to_regprocedure('public.fn_crossword_play_is_team(uuid)')) = '18e7aaae95291cde0aa36745aa69c319', false) THEN RAISE EXCEPTION 'M35_POST_DEPENDENCY: public.fn_crossword_play_is_team(uuid)'; END IF;
  PERFORM pg_catalog.pg_notify('pgrst', 'reload schema');
END
$apply$;
SELECT 'M35 APPLY 완료' AS result, count(*) AS history_total, max(version) AS history_latest FROM supabase_migrations.schema_migrations;
