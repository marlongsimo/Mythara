-- NUR FÜR LOKALE TESTS – NIEMALS IN SUPABASE AUSFÜHREN. Prüft Migration 053 (Nias Salon). Voraussetzung: 040–052 sind eingespielt.
\set ON_ERROR_STOP on
create function pg_temp.ok(b boolean, t text) returns void language plpgsql as $$ begin if coalesce(b, false) then raise notice '✓ %', t; else raise exception '✗ %', t; end if; end $$;
create function pg_temp.fehler(sql text, muster text, t text) returns void language plpgsql as $$
begin begin execute sql; exception when others then if sqlerrm ~ muster then raise notice '✓ % (%)', t, sqlerrm; return; end if; raise exception '✗ %: unerwartete Meldung „%“', t, sqlerrm; end;
  raise exception '✗ %: kein Fehler', t; end $$;
grant execute on all functions in schema pg_temp to authenticated, service_role;
insert into auth.users (id, is_anonymous) values ('00000000-0000-0000-0000-0000000053a1', false), ('00000000-0000-0000-0000-0000000053b2', false), ('00000000-0000-0000-0000-0000000053c3', false) on conflict do nothing;
insert into public.rpg_held (user_id, geschlecht, frisur, bart, haarfarbe, hautfarbe, waffe, skill_staerke, questpunkte) values
  ('00000000-0000-0000-0000-0000000053a1', 'mann', 'zopf_eng', 'wikinger', 'grau', 'hell', 'bogen', 4321, 3) on conflict do nothing;
\ir ../053_rpg_held_salon.sql
\ir ../053_rpg_held_salon.sql
-- Heldeneditor: bestehender Held darf nicht ändern, unverändert speichern geht; neuer Held wird angelegt
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000053a1', false);
select pg_temp.fehler('select public.rpg_held_speichern(''{"g":"frau","frisur":"bob","haar":"grau","haut":"hell"}'', ''bogen'')', 'Nias Salon', 'Editor: bestehender Held kann sein Aussehen nicht mehr frei ändern');
select pg_temp.fehler('select public.rpg_held_speichern(''{"g":"mann","frisur":"zopf_eng","bart":"wikinger","haar":"grau","haut":"hell"}'', ''stab'')', 'Nias Salon', 'Editor: auch die Startwaffe nicht');
select pg_temp.ok((public.rpg_held_speichern('{"g":"mann","frisur":"zopf_eng","bart":"wikinger","haar":"grau","haut":"hell"}', 'bogen') -> 'aussehen' ->> 'frisur') = 'zopf_eng', 'Editor: unverändert speichern geht');
select pg_temp.fehler('select public.rpg_held_aussehen_setzen(''00000000-0000-0000-0000-0000000053a1'', ''{"g":"frau","frisur":"bob","haar":"grau","haut":"hell"}'')', 'permission denied', 'Spieler rufen den Salon nicht selbst auf');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000053b2', false);
select pg_temp.ok((public.rpg_held_speichern('{"g":"frau","frisur":"pferdeschwanz","haar":"orange","haut":"dunkel"}', 'schwert') -> 'aussehen' ->> 'frisur') = 'pferdeschwanz', 'Editor: neuer Held wird angelegt');
select pg_temp.fehler('select public.rpg_held_speichern(''{"g":"frau","frisur":"knoten","haar":"grau","haut":"hell"}'', ''schwert'')', 'Frisur ungültig', 'Editor: ungültige Frisur weiter abgelehnt');
reset role;
-- Salon (Spielserver)
set role service_role;
select pg_temp.ok(public.rpg_held_aussehen_setzen('00000000-0000-0000-0000-0000000053a1', '{"g":"frau","frisur":"wellen","bart":"lang","haar":"orange","haut":"dunkel"}'), 'Salon: Geschlechtswechsel gespeichert');
select pg_temp.fehler('select public.rpg_held_aussehen_setzen(''00000000-0000-0000-0000-0000000053a1'', ''{"g":"mann","frisur":"bob","bart":"ohne","haar":"grau","haut":"hell"}'')', 'Frisur ungültig', 'Salon: ungültiges Aussehen abgelehnt');
select pg_temp.fehler('select public.rpg_held_aussehen_setzen(''00000000-0000-0000-0000-0000000053c3'', ''{"g":"mann","frisur":"offen","bart":"ohne","haar":"grau","haut":"hell"}'')', 'Kein Held', 'Salon: ohne Held abgelehnt');
reset role;
select pg_temp.ok((select geschlecht = 'frau' and frisur = 'wellen' and bart = 'ohne' and haarfarbe = 'orange' and hautfarbe = 'dunkel' and waffe = 'bogen' and skill_staerke = 4321 and questpunkte = 3
  from public.rpg_held where user_id = '00000000-0000-0000-0000-0000000053a1'), 'Salon: Aussehen neu (Frau ohne Bart), Startwaffe, Werte und Fortschritt unverändert');
\ir ../053_rpg_held_salon_rueckbau.sql
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000053a1', false);
select pg_temp.ok((public.rpg_held_speichern('{"g":"mann","frisur":"offen","bart":"kurz","haar":"grau","haut":"hell"}', 'bogen') -> 'aussehen' ->> 'frisur') = 'offen', 'Rückbau: der Editor darf wieder ändern');
reset role;
select pg_temp.ok((select count(*) = 0 from pg_proc where proname in ('rpg_held_aussehen_setzen', 'rpg_held_aussehen_ok')), 'Rückbau: Salon-Funktionen entfernt');
\echo 053: alles in Ordnung
