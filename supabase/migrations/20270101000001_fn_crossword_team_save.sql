-- H-5 (2027-01-01): a late team save never replaces a teammate's newer letter. Function-only migration: no table, column,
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
$$;

REVOKE ALL ON FUNCTION public.fn_crossword_team_save(uuid, uuid, jsonb, jsonb, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_crossword_team_save(uuid, uuid, jsonb, jsonb, integer) TO service_role;
