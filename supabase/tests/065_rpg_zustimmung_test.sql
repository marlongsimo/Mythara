-- NUR FÜR LOKALE TESTS – NIEMALS IN SUPABASE AUSFÜHREN. Prüft Migration 065 (Zustimmung bei der Registrierung). Voraussetzung: 001–064 sind eingespielt.
\set ON_ERROR_STOP on
create function pg_temp.ok(b boolean, t text) returns void language plpgsql as $$ begin if coalesce(b, false) then raise notice '✓ %', t; else raise exception '✗ %', t; end if; end $$;
create function pg_temp.fehler(sql text, muster text, t text) returns void language plpgsql as $$
begin begin execute sql; exception when others then if sqlerrm ~ muster then raise notice '✓ % (%)', t, sqlerrm; return; end if; raise exception '✗ %: unerwartete Meldung „%“', t, sqlerrm; end;
  raise exception '✗ %: kein Fehler', t; end $$;
grant execute on all functions in schema pg_temp to authenticated, service_role;
insert into auth.users (id, is_anonymous) values ('00000000-0000-0000-0000-0000000065a1', false), ('00000000-0000-0000-0000-0000000065b2', false),
  ('00000000-0000-0000-0000-0000000065c3', true) on conflict do nothing;
insert into public.rpg_profiles (user_id, handle) values ('00000000-0000-0000-0000-0000000065a1', 'Altkonto65') on conflict do nothing;
\ir ../065_rpg_zustimmung.sql
\ir ../065_rpg_zustimmung.sql
select pg_temp.ok(public.rpg_agb_aktuell() = '2026-12-16', 'aktuelle Fassung 2026-12-16');
set role authenticated;
-- bestehendes Konto: muss einmal neu zustimmen
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000065a1', false);
select pg_temp.ok((public.rpg_my_profile() ->> 'agb_ok')::boolean = false and public.rpg_my_profile() ->> 'agb_aktuell' = '2026-12-16' and public.rpg_my_profile() ->> 'agb_fassung' is null, 'Altkonto: agb_ok false, Fassung fehlt');
select pg_temp.ok((public.rpg_set_profile('Altkonto65b') ->> 'handle') = 'Altkonto65b', 'Altkonto: Namen ändern geht weiter ohne Zustimmung');
select pg_temp.fehler('select public.rpg_agb_akzeptieren(''2025-01-01'', true)', 'aktuellen Nutzungsbedingungen', 'alte Fassung abgelehnt');
select pg_temp.fehler('select public.rpg_agb_akzeptieren(''2026-12-16'', false)', 'ab 16', 'ohne Altersbestätigung abgelehnt');
select pg_temp.ok((public.rpg_agb_akzeptieren('2026-12-16', true) ->> 'ok')::boolean, 'Altkonto stimmt zu');
select pg_temp.ok((public.rpg_my_profile() ->> 'agb_ok')::boolean and public.rpg_my_profile() ->> 'agb_fassung' = '2026-12-16', 'Altkonto: agb_ok true');
-- neues Konto
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000065b2', false);
select pg_temp.fehler('select public.rpg_set_profile(''Neukonto65'')', 'zustimmen', 'neues Konto ohne Zustimmung: kein Profil');
select pg_temp.fehler('select public.rpg_set_profile(''Neukonto65'', null, ''2026-12-16'', false)', 'ab 16', 'neues Konto ohne Alter: kein Profil');
select pg_temp.fehler('select public.rpg_set_profile(''Neukonto65'', null, ''2026-01-01'', true)', 'aktuellen Nutzungsbedingungen', 'neues Konto mit alter Fassung: kein Profil');
select pg_temp.fehler('select public.rpg_agb_akzeptieren(''2026-12-16'', true)', 'kein Profil', 'Zustimmen ohne Profil: Fehler');
select pg_temp.ok((public.rpg_set_profile('Neukonto65', null, '2026-12-16', true) ->> 'agb_fassung') = '2026-12-16', 'neues Konto mit Zustimmung angelegt');
select pg_temp.ok((public.rpg_my_profile() ->> 'agb_ok')::boolean, 'neues Konto: agb_ok true');
select pg_temp.fehler('select public.rpg_profil_setzen(''X65'', null, null, null)', 'permission denied', 'Kern nicht direkt aufrufbar');
-- Gast (anonyme Anmeldung) wie bisher
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000065c3', false);
select pg_temp.ok((public.rpg_set_profile('Gast65') ->> 'handle') = 'Gast65', 'Gast: Profil wie bisher');
select pg_temp.fehler('select public.rpg_agb_akzeptieren(''2026-12-16'', true)', 'Spielerkonto', 'Gast: kein Zustimmen');
reset role;
select pg_temp.ok((select agb_am is not null and alter16_am is not null from public.rpg_profiles where user_id = '00000000-0000-0000-0000-0000000065b2'), 'Zeitpunkte gespeichert');
set role anon;
select pg_temp.fehler('select public.rpg_my_profile()', 'permission denied', 'anon: kein Profil lesen');
reset role;
-- Rückbau
\ir ../065_rpg_zustimmung_rueckbau.sql
\ir ../065_rpg_zustimmung_rueckbau.sql
select pg_temp.ok((select count(*) from pg_proc where proname in ('rpg_agb_aktuell', 'rpg_agb_akzeptieren', 'rpg_profil_setzen')) = 0
  and (select count(*) from pg_proc where proname = 'rpg_set_profile') = 1
  and not exists (select 1 from information_schema.columns where table_name = 'rpg_profiles' and column_name in ('agb_fassung', 'agb_am', 'alter16_am')), 'Rückbau entfernt alles');
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000065b2', false);
select pg_temp.ok(public.rpg_my_profile() ->> 'handle' = 'Neukonto65' and not (public.rpg_my_profile() ? 'agb_ok'), 'nach Rückbau: Profil wie vorher');
reset role;
delete from public.rpg_profiles where user_id::text like '00000000-0000-0000-0000-000000065%';
delete from auth.users where id::text like '00000000-0000-0000-0000-000000065%';
