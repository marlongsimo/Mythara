-- NUR FÜR LOKALE TESTS – NIEMALS IN SUPABASE AUSFÜHREN. Prüft Migration 052 (Helden v4: neue Frisuren und Bärte). Voraussetzung: 040–051 sind eingespielt.
\set ON_ERROR_STOP on
create function pg_temp.ok(b boolean, t text) returns void language plpgsql as $$ begin if coalesce(b, false) then raise notice '✓ %', t; else raise exception '✗ %', t; end if; end $$;
create function pg_temp.fehler(sql text, muster text, t text) returns void language plpgsql as $$
begin begin execute sql; exception when others then if sqlerrm ~ muster then raise notice '✓ % (%)', t, sqlerrm; return; end if; raise exception '✗ %: unerwartete Meldung „%“', t, sqlerrm; end;
  raise exception '✗ %: kein Fehler', t; end $$;
grant execute on all functions in schema pg_temp to authenticated, service_role;
insert into auth.users (id, is_anonymous) values ('00000000-0000-0000-0000-0000000052a1', false), ('00000000-0000-0000-0000-0000000052b2', false) on conflict do nothing;
insert into public.rpg_held (user_id, geschlecht, frisur, bart, haarfarbe, hautfarbe, waffe) values
  ('00000000-0000-0000-0000-0000000052b2', 'mann', 'zopf_eng', 'wikinger', 'grau', 'hell', 'bogen') on conflict do nothing;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000052a1', false);
select pg_temp.fehler('select public.rpg_held_speichern(''{"g":"mann","frisur":"knoten","bart":"zoepfe","haar":"grau","haut":"hell"}'', ''schwert'')', 'Frisur ungültig', 'Vor 052: neue Frisur abgelehnt');
reset role;
\ir ../052_rpg_held_v4_frisuren.sql
\ir ../052_rpg_held_v4_frisuren.sql
select pg_temp.ok((select frisur = 'zopf_eng' and bart = 'wikinger' from public.rpg_held where user_id = '00000000-0000-0000-0000-0000000052b2'), 'Gespeicherte Helden bleiben unverändert (alte Kennungen)');
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000052a1', false);
select pg_temp.ok((public.rpg_held_speichern('{"g":"mann","frisur":"knoten","bart":"zoepfe","haar":"grau","haut":"hell"}', 'schwert') -> 'aussehen' ->> 'frisur') = 'knoten', 'Neue Frisur und neuer Bart (Mann) gespeichert');
select pg_temp.ok((public.rpg_held_speichern('{"g":"frau","frisur":"pferdeschwanz","haar":"orange","haut":"dunkel"}', 'stab') -> 'aussehen' ->> 'frisur') = 'pferdeschwanz', 'Neue Frisur (Frau) gespeichert');
select pg_temp.ok((public.rpg_held_speichern('{"g":"mann","frisur":"scheitel","bart":"stoppeln","haar":"grau","haut":"hell"}', 'bogen') -> 'aussehen' ->> 'bart') = 'stoppeln', 'Alte Kennungen weiter erlaubt');
select pg_temp.fehler('select public.rpg_held_speichern(''{"g":"frau","frisur":"knoten","haar":"grau","haut":"hell"}'', ''schwert'')', 'Frisur ungültig', 'Männerfrisur bei der Frau abgelehnt');
select pg_temp.fehler('select public.rpg_held_speichern(''{"g":"mann","frisur":"offen","bart":"bart_xyz","haar":"grau","haut":"hell"}'', ''schwert'')', 'Bart ungültig', 'Unbekannter Bart abgelehnt');
reset role;
\ir ../052_rpg_held_v4_frisuren_rueckbau.sql
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000052a1', false);
select pg_temp.fehler('select public.rpg_held_speichern(''{"g":"mann","frisur":"knoten","bart":"ohne","haar":"grau","haut":"hell"}'', ''schwert'')', 'Frisur ungültig', 'Nach dem Rückbau: neue Frisur wieder abgelehnt');
reset role;
\echo 052: alles in Ordnung
