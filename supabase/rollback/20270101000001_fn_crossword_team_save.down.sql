-- Undo of 20270101000001. Function only: no data is touched. Roll the application back first: a browser that sends
-- `expected` needs this function.
DROP FUNCTION IF EXISTS public.fn_crossword_team_save(uuid, uuid, jsonb, jsonb, integer);
