-- 마이그레이션 35 Acceptance 적용: 되돌리기(필요할 때만)
-- DB를 바꿉니다. 별도 승인이 필요하며, 새 앱을 먼저 되돌린 뒤에만 실행하세요. 학생 자료는 건드리지 않습니다.
-- 절차와 승인 조건: docs/m3/stage1-m35-acceptance-runbook.md. 파일 전체를 한 번에 실행하고, 일부만 골라 실행하지 마세요.

DO $rollback$
DECLARE
  -- 1단계 50번 줄의 값을 작은따옴표 안에 붙여 넣으세요.
  v_target text := '여기에_대상_확인값';
BEGIN
  PERFORM pg_catalog.set_config('lock_timeout', '5s', true);
  IF v_target <> pg_catalog.left(pg_catalog.md5((SELECT system_identifier::text FROM pg_catalog.pg_control_system()) || ':' || pg_catalog.current_database()), 12) THEN
    RAISE EXCEPTION 'M35_GUARD_TARGET: 대상 확인값이 1단계와 다릅니다. 아무것도 바뀌지 않았습니다.';
  END IF;
  LOCK TABLE supabase_migrations.schema_migrations IN SHARE ROW EXCLUSIVE MODE;
  IF NOT COALESCE((SELECT pg_catalog.count(*) = 35 AND pg_catalog.max(version) = '20270101000001' FROM supabase_migrations.schema_migrations), false) THEN RAISE EXCEPTION 'M35_RB_GUARD_HISTORY'; END IF;
  IF NOT COALESCE((SELECT pg_catalog.md5(pg_catalog.replace(prosrc, E'\r', '')) FROM pg_catalog.pg_proc WHERE oid = pg_catalog.to_regprocedure('public.fn_crossword_team_save(uuid,uuid,jsonb,jsonb,integer)')) = '2dbc8fac241f39e4fb96a13a0531f682', false) THEN RAISE EXCEPTION 'M35_RB_GUARD_FUNCTION'; END IF;
  DROP FUNCTION public.fn_crossword_team_save(uuid,uuid,jsonb,jsonb,integer);
  DELETE FROM supabase_migrations.schema_migrations WHERE version = '20270101000001';
  IF NOT COALESCE((SELECT pg_catalog.count(*) = 34 AND pg_catalog.md5(pg_catalog.string_agg(version, ',' ORDER BY version)) = 'f839acd0a1025a0229cf3cc5101d5898' FROM supabase_migrations.schema_migrations), false) THEN RAISE EXCEPTION 'M35_RB_POST_HISTORY'; END IF;
  IF NOT COALESCE((SELECT pg_catalog.md5(pg_catalog.replace(prosrc, E'\r', '')) FROM pg_catalog.pg_proc WHERE oid = pg_catalog.to_regprocedure('public.fn_crossword_play_enter(uuid,uuid,text)')) = 'd1ff8ebd5ed6b2075a9a5a421bbf0ac8', false) THEN RAISE EXCEPTION 'M35_RB_POST_DEPENDENCY: public.fn_crossword_play_enter(uuid,uuid,text)'; END IF;
  IF NOT COALESCE((SELECT pg_catalog.md5(pg_catalog.replace(prosrc, E'\r', '')) FROM pg_catalog.pg_proc WHERE oid = pg_catalog.to_regprocedure('public.fn_crossword_play_save(uuid,uuid,jsonb,integer)')) = 'b2eccd4aa0ec9540fc3647554d94a43b', false) THEN RAISE EXCEPTION 'M35_RB_POST_DEPENDENCY: public.fn_crossword_play_save(uuid,uuid,jsonb,integer)'; END IF;
  IF NOT COALESCE((SELECT pg_catalog.md5(pg_catalog.replace(prosrc, E'\r', '')) FROM pg_catalog.pg_proc WHERE oid = pg_catalog.to_regprocedure('public.fn_crossword_play_is_team(uuid)')) = '18e7aaae95291cde0aa36745aa69c319', false) THEN RAISE EXCEPTION 'M35_RB_POST_DEPENDENCY: public.fn_crossword_play_is_team(uuid)'; END IF;
  PERFORM pg_catalog.pg_notify('pgrst', 'reload schema');
END
$rollback$;
SELECT 'M35 ROLLBACK 완료' AS result, count(*) AS history_total, max(version) AS history_latest FROM supabase_migrations.schema_migrations;
