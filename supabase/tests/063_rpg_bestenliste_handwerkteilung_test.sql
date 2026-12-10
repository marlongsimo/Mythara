-- Test 063: Die Bestenliste führt Holzkunst und Schneiderei statt Handwerk; Rohfunktion bleibt gesperrt.
do $$
begin
  if not ('holzkunst' = any (public.rpg_bestenliste_skills())) then raise exception '063: holzkunst fehlt'; end if;
  if not ('schneiderei' = any (public.rpg_bestenliste_skills())) then raise exception '063: schneiderei fehlt'; end if;
  if 'handwerk' = any (public.rpg_bestenliste_skills()) then raise exception '063: handwerk noch in der Liste'; end if;
  if pg_get_functiondef('public.rpg_bestenliste_xp()'::regprocedure) not like '%holzkunst%' then raise exception '063: Holzkunst fehlt in der XP-Funktion'; end if;
  if pg_get_functiondef('public.rpg_bestenliste_xp()'::regprocedure) not like '%rpg_bestenliste_aus%' then raise exception '063: Ausstieg fehlt'; end if;
  if has_function_privilege('anon', 'public.rpg_bestenliste_xp()', 'execute') then raise exception '063: anon darf Rohdaten lesen'; end if;
  if has_function_privilege('authenticated', 'public.rpg_bestenliste_xp()', 'execute') then raise exception '063: authenticated darf Rohdaten lesen'; end if;
  raise notice '063 ok';
end $$;
