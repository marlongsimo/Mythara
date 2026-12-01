-- NUR FÜR LOKALE TESTS – NIEMALS IN SUPABASE AUSFÜHREN. Prüft Migration 054 (Update-Plan). Voraussetzung: 001–053 sind eingespielt.
\set ON_ERROR_STOP on
create function pg_temp.ok(b boolean, t text) returns void language plpgsql as $$ begin if coalesce(b, false) then raise notice '✓ %', t; else raise exception '✗ %', t; end if; end $$;
create function pg_temp.fehler(sql text, muster text, t text) returns void language plpgsql as $$
begin begin execute sql; exception when others then if sqlerrm ~ muster then raise notice '✓ % (%)', t, sqlerrm; return; end if; raise exception '✗ %: unerwartete Meldung „%“', t, sqlerrm; end;
  raise exception '✗ %: kein Fehler', t; end $$;
grant execute on all functions in schema pg_temp to authenticated, service_role, anon;
\ir ../054_rpg_update.sql
\ir ../054_rpg_update.sql
set role service_role;
select pg_temp.ok(public.rpg_update_setzen('2026-12-01 19:00+01', 'Nias Salon'), 'Spielserver setzt den Plan');
select pg_temp.ok((select um = '2026-12-01 18:00+00' and text = 'Nias Salon' from public.rpg_update where id = 1), 'Plan gespeichert (19:00 Berliner Zeit)');
select pg_temp.ok(public.rpg_update_setzen(null, null), 'Plan absagen');
select pg_temp.ok((select count(*) = 1 and bool_and(um is null) from public.rpg_update), 'eine Zeile, ohne Zeitpunkt');
select pg_temp.fehler('select public.rpg_update_setzen(now(), repeat(''x'', 201))', 'zu lang', 'Text höchstens 200 Zeichen');
reset role;
set role authenticated;
select pg_temp.fehler('select * from public.rpg_update', 'permission denied', 'Spieler lesen den Plan nicht direkt');
select pg_temp.fehler('select public.rpg_update_setzen(now(), null)', 'permission denied', 'Spieler setzen keinen Plan');
reset role;
set role anon;
select pg_temp.fehler('select public.rpg_update_setzen(now(), null)', 'permission denied', 'Gäste auch nicht');
reset role;
\ir ../054_rpg_update_rueckbau.sql
select pg_temp.ok((select count(*) = 0 from pg_class where relname = 'rpg_update'), 'Rückbau: Tabelle weg');
\echo 054: alles in Ordnung
