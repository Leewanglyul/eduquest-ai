-- 마이그레이션 35 Acceptance 적용: 1단계 적용 전 점검
-- 읽기 전용. 아무것도 바꾸지 않습니다. 99번 줄이 PASS일 때만 2단계로 갑니다.
-- 절차와 승인 조건: docs/m3/stage1-m35-acceptance-runbook.md. 파일 전체를 한 번에 실행하고, 일부만 골라 실행하지 마세요.

-- 한 문장입니다. 먼저 이 트랜잭션을 읽기 전용으로 바꾸고, 그 설정이 켜진 때만 값을 읽습니다(ro).
WITH ro AS MATERIALIZED (
  SELECT pg_catalog.set_config('transaction_read_only', 'on', true) AS v
), c(no, item, expected, actual) AS (
SELECT 1, '읽기 전용'::text, 'on'::text, (current_setting('transaction_read_only'))::text FROM ro WHERE ro.v = 'on'
  UNION ALL SELECT 2, '실행 역할'::text, 'postgres'::text, (current_user)::text FROM ro WHERE ro.v = 'on'
  UNION ALL SELECT 3, '적용된 마이그레이션 수'::text, '34'::text, (SELECT count(*) FROM supabase_migrations.schema_migrations)::text FROM ro WHERE ro.v = 'on'
  UNION ALL SELECT 4, '마지막 마이그레이션'::text, '20261103000001'::text, (SELECT max(version) FROM supabase_migrations.schema_migrations)::text FROM ro WHERE ro.v = 'on'
  UNION ALL SELECT 5, '34개 목록 지문'::text, 'f839acd0a1025a0229cf3cc5101d5898'::text, (SELECT md5(string_agg(version, ',' ORDER BY version)) FROM supabase_migrations.schema_migrations)::text FROM ro WHERE ro.v = 'on'
  UNION ALL SELECT 6, '새 함수가 아직 없음'::text, '0'::text, (SELECT count(*) FROM pg_proc WHERE pronamespace = 'public'::regnamespace AND proname = 'fn_crossword_team_save')::text FROM ro WHERE ro.v = 'on'
  UNION ALL SELECT 7, '입장 확인 함수'::text, 'd1ff8ebd5ed6b2075a9a5a421bbf0ac8'::text, (SELECT pg_catalog.md5(pg_catalog.replace(prosrc, E'\r', '')) FROM pg_catalog.pg_proc WHERE oid = pg_catalog.to_regprocedure('public.fn_crossword_play_enter(uuid,uuid,text)'))::text FROM ro WHERE ro.v = 'on'
  UNION ALL SELECT 8, '기존 저장 함수'::text, 'b2eccd4aa0ec9540fc3647554d94a43b'::text, (SELECT pg_catalog.md5(pg_catalog.replace(prosrc, E'\r', '')) FROM pg_catalog.pg_proc WHERE oid = pg_catalog.to_regprocedure('public.fn_crossword_play_save(uuid,uuid,jsonb,integer)'))::text FROM ro WHERE ro.v = 'on'
  UNION ALL SELECT 9, '팀 여부 함수'::text, '18e7aaae95291cde0aa36745aa69c319'::text, (SELECT pg_catalog.md5(pg_catalog.replace(prosrc, E'\r', '')) FROM pg_catalog.pg_proc WHERE oid = pg_catalog.to_regprocedure('public.fn_crossword_play_is_team(uuid)'))::text FROM ro WHERE ro.v = 'on'
  UNION ALL SELECT 10, '쓰는 칸(열) 7개'::text, '7'::text, (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public' AND (table_name, column_name) IN
      (('crossword_attempts','id'), ('crossword_attempts','cells'), ('crossword_attempts','prefill_keys'), ('crossword_attempts','revealed_keys'),
       ('crossword_attempt_cell_writers','attempt_id'), ('crossword_attempt_cell_writers','cell_key'), ('crossword_attempt_cell_writers','student_id')))::text FROM ro WHERE ro.v = 'on'
  UNION ALL SELECT 11, '권한 역할 3개'::text, '3'::text, (SELECT count(*) FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role'))::text FROM ro WHERE ro.v = 'on'
  UNION ALL SELECT 12, '기록 표의 열'::text, 'name,statements,version'::text, (SELECT string_agg(column_name, ',' ORDER BY column_name) FROM information_schema.columns WHERE table_schema = 'supabase_migrations' AND table_name = 'schema_migrations' AND column_name IN ('version','name','statements'))::text FROM ro WHERE ro.v = 'on'
), r(no, item, value) AS (
  SELECT 50, '대상 확인값(2단계에 붙여 넣음)'::text, (pg_catalog.left(pg_catalog.md5((SELECT system_identifier::text FROM pg_catalog.pg_control_system()) || ':' || pg_catalog.current_database()), 12))::text FROM ro WHERE ro.v = 'on'
UNION ALL SELECT 51, '팀 과제 수'::text, (SELECT count(*) FROM public.crossword_assignments WHERE play_mode = 'team')::text FROM ro WHERE ro.v = 'on'
UNION ALL SELECT 52, '풀이 수'::text, (SELECT count(*) FROM public.crossword_attempts)::text FROM ro WHERE ro.v = 'on'
UNION ALL SELECT 53, '풀이 저장 번호 합계'::text, (SELECT COALESCE(sum(revision),0) FROM public.crossword_attempts)::text FROM ro WHERE ro.v = 'on'
UNION ALL SELECT 54, '작성자 기록 수'::text, (SELECT count(*) FROM public.crossword_attempt_cell_writers)::text FROM ro WHERE ro.v = 'on'
)
SELECT no, item, expected, actual, CASE WHEN actual IS NOT DISTINCT FROM expected THEN 'ok' ELSE 'HOLD' END AS result FROM c
UNION ALL SELECT no, item, '(기록용)', value, '-' FROM r
UNION ALL SELECT 99, '적용 전 점검 종합', '12/12',
  count(*) FILTER (WHERE actual IS NOT DISTINCT FROM expected) || '/' || count(*),
  CASE WHEN count(*) = 12 AND bool_and(actual IS NOT DISTINCT FROM expected) THEN 'PASS' ELSE 'HOLD' END FROM c
ORDER BY no;
