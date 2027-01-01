-- 마이그레이션 35 Acceptance 적용: 3단계 적용 후 확인
-- 읽기 전용. 새 연결(새 탭)에서 실행합니다.
-- 절차와 승인 조건: docs/m3/stage1-m35-acceptance-runbook.md. 파일 전체를 한 번에 실행하고, 일부만 골라 실행하지 마세요.

-- 한 문장입니다. 먼저 이 트랜잭션을 읽기 전용으로 바꾸고, 그 설정이 켜진 때만 값을 읽습니다(ro).
WITH ro AS MATERIALIZED (
  SELECT pg_catalog.set_config('transaction_read_only', 'on', true) AS v
), c(no, item, expected, actual) AS (
SELECT 1, '읽기 전용'::text, 'on'::text, (current_setting('transaction_read_only'))::text FROM ro WHERE ro.v = 'on'
  UNION ALL SELECT 2, '적용된 마이그레이션 수'::text, '35'::text, (SELECT count(*) FROM supabase_migrations.schema_migrations)::text FROM ro WHERE ro.v = 'on'
  UNION ALL SELECT 3, '마지막 마이그레이션'::text, '20270101000001'::text, (SELECT max(version) FROM supabase_migrations.schema_migrations)::text FROM ro WHERE ro.v = 'on'
  UNION ALL SELECT 4, '앞선 34개 목록 지문'::text, 'f839acd0a1025a0229cf3cc5101d5898'::text, (SELECT md5(string_agg(version, ',' ORDER BY version)) FROM supabase_migrations.schema_migrations WHERE version < '20270101000001')::text FROM ro WHERE ro.v = 'on'
  UNION ALL SELECT 5, '35번 기록의 내용'::text, 'fn_crossword_team_save 7ff1a9d1290fc53f0a104512d7ddd3af'::text, (SELECT name || ' ' || md5(array_to_string(statements, E'\n--\n')) FROM supabase_migrations.schema_migrations WHERE version = '20270101000001')::text FROM ro WHERE ro.v = 'on'
  UNION ALL SELECT 6, '새 함수의 내용·권한·소유자'::text, '1'::text, (SELECT count(*) FROM pg_catalog.pg_proc p WHERE p.oid = pg_catalog.to_regprocedure('public.fn_crossword_team_save(uuid,uuid,jsonb,jsonb,integer)')
      AND NOT p.prosecdef AND p.proconfig = ARRAY['search_path=pg_catalog, public'] AND p.proowner = 'postgres'::regrole
      AND p.prorettype = 'jsonb'::regtype AND pg_catalog.md5(pg_catalog.replace(p.prosrc, E'\r', '')) = '2dbc8fac241f39e4fb96a13a0531f682'
      AND pg_catalog.has_function_privilege('service_role', p.oid, 'EXECUTE')
      AND NOT pg_catalog.has_function_privilege('anon', p.oid, 'EXECUTE')
      AND NOT pg_catalog.has_function_privilege('authenticated', p.oid, 'EXECUTE')
      AND NOT EXISTS (SELECT 1 FROM pg_catalog.aclexplode(p.proacl) a WHERE a.grantee = 0))::text FROM ro WHERE ro.v = 'on'
  UNION ALL SELECT 7, '같은 이름의 함수는 하나'::text, '1'::text, (SELECT count(*) FROM pg_proc WHERE pronamespace = 'public'::regnamespace AND proname = 'fn_crossword_team_save')::text FROM ro WHERE ro.v = 'on'
  UNION ALL SELECT 8, '입장 확인 함수 그대로'::text, 'd1ff8ebd5ed6b2075a9a5a421bbf0ac8'::text, (SELECT pg_catalog.md5(pg_catalog.replace(prosrc, E'\r', '')) FROM pg_catalog.pg_proc WHERE oid = pg_catalog.to_regprocedure('public.fn_crossword_play_enter(uuid,uuid,text)'))::text FROM ro WHERE ro.v = 'on'
  UNION ALL SELECT 9, '기존 저장 함수 그대로'::text, 'b2eccd4aa0ec9540fc3647554d94a43b'::text, (SELECT pg_catalog.md5(pg_catalog.replace(prosrc, E'\r', '')) FROM pg_catalog.pg_proc WHERE oid = pg_catalog.to_regprocedure('public.fn_crossword_play_save(uuid,uuid,jsonb,integer)'))::text FROM ro WHERE ro.v = 'on'
  UNION ALL SELECT 10, '팀 여부 함수 그대로'::text, '18e7aaae95291cde0aa36745aa69c319'::text, (SELECT pg_catalog.md5(pg_catalog.replace(prosrc, E'\r', '')) FROM pg_catalog.pg_proc WHERE oid = pg_catalog.to_regprocedure('public.fn_crossword_play_is_team(uuid)'))::text FROM ro WHERE ro.v = 'on'
), r(no, item, value) AS (
  SELECT 50, '대상 확인값(2단계에 붙여 넣음)'::text, (pg_catalog.left(pg_catalog.md5((SELECT system_identifier::text FROM pg_catalog.pg_control_system()) || ':' || pg_catalog.current_database()), 12))::text FROM ro WHERE ro.v = 'on'
UNION ALL SELECT 51, '팀 과제 수'::text, (SELECT count(*) FROM public.crossword_assignments WHERE play_mode = 'team')::text FROM ro WHERE ro.v = 'on'
UNION ALL SELECT 52, '풀이 수'::text, (SELECT count(*) FROM public.crossword_attempts)::text FROM ro WHERE ro.v = 'on'
UNION ALL SELECT 53, '풀이 저장 번호 합계'::text, (SELECT COALESCE(sum(revision),0) FROM public.crossword_attempts)::text FROM ro WHERE ro.v = 'on'
UNION ALL SELECT 54, '작성자 기록 수'::text, (SELECT count(*) FROM public.crossword_attempt_cell_writers)::text FROM ro WHERE ro.v = 'on'
)
SELECT no, item, expected, actual, CASE WHEN actual IS NOT DISTINCT FROM expected THEN 'ok' ELSE 'HOLD' END AS result FROM c
UNION ALL SELECT no, item, '(기록용)', value, '-' FROM r
UNION ALL SELECT 99, '적용 후 확인 종합', '10/10',
  count(*) FILTER (WHERE actual IS NOT DISTINCT FROM expected) || '/' || count(*),
  CASE WHEN count(*) = 10 AND bool_and(actual IS NOT DISTINCT FROM expected) THEN 'PASS' ELSE 'HOLD' END FROM c
ORDER BY no;
