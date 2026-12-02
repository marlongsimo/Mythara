-- Test 059: Die Funktion enthält keinen Admin-Filter mehr, Gäste-Filter und Ausstieg bleiben; Rohfunktion bleibt für anon/authenticated gesperrt.
do $$
begin
  if pg_get_functiondef('public.rpg_bestenliste_xp()'::regprocedure) like '%rpg_admins%' then raise exception '059: Admin-Filter noch vorhanden'; end if;
  if pg_get_functiondef('public.rpg_bestenliste_xp()'::regprocedure) not like '%is_anonymous%' then raise exception '059: Gäste-Filter fehlt'; end if;
  if pg_get_functiondef('public.rpg_bestenliste_xp()'::regprocedure) not like '%rpg_bestenliste_aus%' then raise exception '059: Ausstieg fehlt'; end if;
  if has_function_privilege('anon', 'public.rpg_bestenliste_xp()', 'execute') then raise exception '059: anon darf Rohdaten lesen'; end if;
  if has_function_privilege('authenticated', 'public.rpg_bestenliste_xp()', 'execute') then raise exception '059: authenticated darf Rohdaten lesen'; end if;
  raise notice '059 ok';
end $$;
