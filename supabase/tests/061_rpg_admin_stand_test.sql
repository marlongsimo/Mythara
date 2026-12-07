-- NUR FÜR LOKALE TESTS – NIEMALS IN SUPABASE AUSFÜHREN. Prüft Migration 061 (Spielstand der Admin-Welt). Voraussetzung: 001–060 sind eingespielt.
\set ON_ERROR_STOP on
create function pg_temp.ok(b boolean, t text) returns void language plpgsql as $$ begin if coalesce(b, false) then raise notice '✓ %', t; else raise exception '✗ %', t; end if; end $$;
create function pg_temp.fehler(sql text, muster text, t text) returns void language plpgsql as $$
begin begin execute sql; exception when others then if sqlerrm ~ muster then raise notice '✓ % (%)', t, sqlerrm; return; end if; raise exception '✗ %: unerwartete Meldung „%“', t, sqlerrm; end;
  raise exception '✗ %: kein Fehler', t; end $$;
grant execute on all functions in schema pg_temp to authenticated, service_role, anon;
insert into auth.users (id, is_anonymous) values ('00000000-0000-0000-0000-0000000061a1', false), ('00000000-0000-0000-0000-0000000061b2', false) on conflict do nothing;
insert into public.rpg_profiles (user_id, handle) values ('00000000-0000-0000-0000-0000000061a1', 'Standadmin'), ('00000000-0000-0000-0000-0000000061b2', 'Standspieler') on conflict do nothing;
insert into public.rpg_admins (user_id) values ('00000000-0000-0000-0000-0000000061a1') on conflict do nothing;
\ir ../061_rpg_admin_stand.sql
\ir ../061_rpg_admin_stand.sql
set role service_role;
insert into public.rpg_admin_stand (user_id, stand) values ('00000000-0000-0000-0000-0000000061a1', '{"v": 1, "held": {"skill_lp": 1154}}');
select pg_temp.ok((select stand -> 'held' ->> 'skill_lp' = '1154' from public.rpg_admin_stand where user_id = '00000000-0000-0000-0000-0000000061a1'), 'Spielserver: Admin-Stand anlegen und lesen');
insert into public.rpg_admin_stand (user_id, stand) values ('00000000-0000-0000-0000-0000000061a1', '{"v": 2}') on conflict (user_id) do update set stand = excluded.stand;
select pg_temp.ok((select stand ->> 'v' = '2' and geaendert is not null from public.rpg_admin_stand where user_id = '00000000-0000-0000-0000-0000000061a1'), 'Spielserver: überschreiben (upsert)');
select pg_temp.fehler($q$insert into public.rpg_admin_stand (user_id, stand) values ('00000000-0000-0000-0000-0000000061b2', '{}')$q$, 'nur für Admins', 'kein Admin: kein Stand');
select pg_temp.fehler($q$update public.rpg_admin_stand set stand = '[1]' where user_id = '00000000-0000-0000-0000-0000000061a1'$q$, 'check', 'Stand muss ein Objekt sein');
select pg_temp.ok((select count(*) = 0 from public.rpg_held where user_id = '00000000-0000-0000-0000-0000000061a1'), 'das echte Konto (rpg_held) bleibt unberührt');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000061a1', false);
select pg_temp.fehler($q$select * from public.rpg_admin_stand$q$, 'permission denied', 'Browser (auch der Admin selbst): nicht lesbar');
select pg_temp.fehler($q$insert into public.rpg_admin_stand (user_id) values ('00000000-0000-0000-0000-0000000061a1')$q$, 'permission denied', 'Browser: nicht schreibbar');
reset role;
set role anon;
select pg_temp.fehler($q$select * from public.rpg_admin_stand$q$, 'permission denied', 'anon: kein Zugriff');
reset role;
delete from public.rpg_admins where user_id = '00000000-0000-0000-0000-0000000061a1';
delete from auth.users where id = '00000000-0000-0000-0000-0000000061a1';
select pg_temp.ok((select count(*) = 0 from public.rpg_admin_stand where user_id = '00000000-0000-0000-0000-0000000061a1'), 'Konto gelöscht: Stand mit gelöscht');
\ir ../061_rpg_admin_stand_rueckbau.sql
select pg_temp.ok((select count(*) = 0 from pg_class where relname = 'rpg_admin_stand') and (select count(*) = 0 from pg_proc where proname = 'rpg_admin_stand_pruefen'), 'Rückbau: Tabelle und Funktion weg');
\ir ../061_rpg_admin_stand.sql
select pg_temp.ok((select count(*) = 1 from pg_class where relname = 'rpg_admin_stand'), 'nach dem Rückbau wieder einspielbar');
