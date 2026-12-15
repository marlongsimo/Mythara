-- NUR FÜR LOKALE TESTS – NIEMALS IN SUPABASE AUSFÜHREN. Prüft Migration 064 (Helden v5: Frisuren, Oberteil). Voraussetzung: 040–063 sind eingespielt.
\set ON_ERROR_STOP on
create function pg_temp.ok(b boolean, t text) returns void language plpgsql as $$ begin if coalesce(b, false) then raise notice '✓ %', t; else raise exception '✗ %', t; end if; end $$;
create function pg_temp.fehler(sql text, muster text, t text) returns void language plpgsql as $$
begin begin execute sql; exception when others then if sqlerrm ~ muster then raise notice '✓ % (%)', t, sqlerrm; return; end if; raise exception '✗ %: unerwartete Meldung „%“', t, sqlerrm; end;
  raise exception '✗ %: kein Fehler', t; end $$;
grant execute on all functions in schema pg_temp to authenticated, service_role;
insert into auth.users (id, is_anonymous) values ('00000000-0000-0000-0000-0000000064a1', false), ('00000000-0000-0000-0000-0000000064b2', false) on conflict do nothing;
insert into public.rpg_held (user_id, geschlecht, frisur, bart, haarfarbe, hautfarbe, waffe, skill_staerke, questpunkte) values
  ('00000000-0000-0000-0000-0000000064a1', 'mann', 'offen', 'kurz', 'grau', 'hell', 'bogen', 1234, 2) on conflict do nothing;
\ir ../064_rpg_held_v5.sql
\ir ../064_rpg_held_v5.sql
select pg_temp.ok((select oberteil = 'leinen' from public.rpg_held where user_id = '00000000-0000-0000-0000-0000000064a1'), 'bestehender Held: Oberteil leinen (wie bisher)');
-- Editor
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000064a1', false);
select pg_temp.ok((public.rpg_held_lesen() -> 'aussehen' ->> 'oberteil') = 'leinen', 'lesen: Oberteil kommt mit');
select pg_temp.ok((public.rpg_held_speichern('{"g":"mann","frisur":"offen","bart":"kurz","haar":"grau","haut":"hell"}', 'bogen') -> 'aussehen' ->> 'frisur') = 'offen', 'Editor: alter Client ohne Oberteil speichert unverändert');
select pg_temp.fehler('select public.rpg_held_speichern(''{"g":"mann","frisur":"offen","bart":"kurz","haar":"grau","haut":"hell","oberteil":"weinrot"}'', ''bogen'')', 'Nias Salon', 'Editor: Oberteil ändern nur im Salon');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000064b2', false);
select pg_temp.ok((public.rpg_held_speichern('{"g":"frau","frisur":"dreads","haar":"schwarz","haut":"dunkel","oberteil":"himmelblau"}', 'stab') -> 'aussehen' ->> 'oberteil') = 'himmelblau', 'Editor: neuer Held mit Dreads und himmelblauem Oberteil');
reset role;
select pg_temp.ok((select frisur = 'dreads' and oberteil = 'himmelblau' from public.rpg_held where user_id = '00000000-0000-0000-0000-0000000064b2'), 'Editor: gespeichert');
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000064b2', false);
select pg_temp.fehler('select public.rpg_held_speichern(''{"g":"frau","frisur":"dreads","haar":"schwarz","haut":"dunkel","oberteil":"pink"}'', ''stab'')', 'Oberteil', 'Editor: unbekannte Oberteilfarbe abgelehnt');
reset role;
-- Salon (Spielserver)
set role service_role;
select pg_temp.ok(public.rpg_held_aussehen_setzen('00000000-0000-0000-0000-0000000064a1', '{"g":"mann","frisur":"halbglatze","bart":"vollbart","haar":"schwarz","haut":"hell","oberteil":"waldgruen"}'), 'Salon: Halbglatze und waldgrünes Oberteil');
select pg_temp.ok(public.rpg_held_aussehen_setzen('00000000-0000-0000-0000-0000000064a1', '{"g":"mann","frisur":"kurzhaar","bart":"vollbart","haar":"schwarz","haut":"hell","oberteil":"waldgruen"}'), 'Salon: Kurzhaar (Mann)');
select pg_temp.fehler('select public.rpg_held_aussehen_setzen(''00000000-0000-0000-0000-0000000064a1'', ''{"g":"mann","frisur":"dreads","bart":"ohne","haar":"grau","haut":"hell"}'')', 'Frisur ungültig', 'Salon: Dreads nur für die Frau');
select pg_temp.fehler('select public.rpg_held_aussehen_setzen(''00000000-0000-0000-0000-0000000064a1'', ''{"g":"mann","frisur":"offen","bart":"ohne","haar":"grau","haut":"hell","oberteil":"gold"}'')', 'Oberteil', 'Salon: unbekannte Oberteilfarbe abgelehnt');
reset role;
select pg_temp.ok((select frisur = 'kurzhaar' and oberteil = 'waldgruen' and waffe = 'bogen' and skill_staerke = 1234 and questpunkte = 2
  from public.rpg_held where user_id = '00000000-0000-0000-0000-0000000064a1'), 'Salon: Aussehen neu, Startwaffe, Werte und Fortschritt unverändert');
set role service_role;
select pg_temp.ok(public.rpg_held_aussehen_setzen('00000000-0000-0000-0000-0000000064a1', '{"g":"mann","frisur":"offen","bart":"kurz","haar":"grau","haut":"hell"}'), 'Salon: ohne Oberteil-Angabe → leinen');
reset role;
select pg_temp.ok((select oberteil = 'leinen' from public.rpg_held where user_id = '00000000-0000-0000-0000-0000000064a1'), 'Salon: Oberteil leinen');
\ir ../064_rpg_held_v5_rueckbau.sql
select pg_temp.ok((select count(*) = 0 from information_schema.columns where table_name = 'rpg_held' and column_name = 'oberteil'), 'Rückbau: Spalte oberteil entfernt');
select pg_temp.ok((select count(*) = 0 from pg_proc where proname = 'rpg_held_oberteil_ok'), 'Rückbau: Prüffunktion entfernt');
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000064a1', false);
select pg_temp.ok((public.rpg_held_lesen() -> 'aussehen' ->> 'frisur') = 'offen', 'Rückbau: lesen wie vorher');
select pg_temp.fehler('select public.rpg_held_speichern(''{"g":"frau","frisur":"kurzhaar","haar":"grau","haut":"hell"}'', ''bogen'')', 'Frisur ungültig|Nias Salon', 'Rückbau: v5-Frisur nicht mehr erlaubt');
reset role;
\ir ../064_rpg_held_v5.sql
select pg_temp.ok((select oberteil = 'leinen' from public.rpg_held where user_id = '00000000-0000-0000-0000-0000000064b2'), 'nach Rückbau wieder einspielbar');
\echo 064: alles in Ordnung
