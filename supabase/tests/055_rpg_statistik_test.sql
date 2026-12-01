-- NUR FÜR LOKALE TESTS – NIEMALS IN SUPABASE AUSFÜHREN. Prüft Migration 055 (Spielerstatistik). Voraussetzung: 001–054 sind eingespielt (Admins aus 006).
\set ON_ERROR_STOP on
create function pg_temp.ok(b boolean, t text) returns void language plpgsql as $$ begin if coalesce(b, false) then raise notice '✓ %', t; else raise exception '✗ %', t; end if; end $$;
create function pg_temp.fehler(sql text, muster text, t text) returns void language plpgsql as $$
begin begin execute sql; exception when others then if sqlerrm ~ muster then raise notice '✓ % (%)', t, sqlerrm; return; end if; raise exception '✗ %: unerwartete Meldung „%“', t, sqlerrm; end;
  raise exception '✗ %: kein Fehler', t; end $$;
grant execute on all functions in schema pg_temp to authenticated, service_role, anon;
insert into auth.users (id, is_anonymous) values ('00000000-0000-0000-0000-0000000055a1', false), ('00000000-0000-0000-0000-0000000055b2', false) on conflict do nothing;
insert into public.rpg_profiles (user_id, handle) values ('00000000-0000-0000-0000-0000000055a1', 'Statadmin'), ('00000000-0000-0000-0000-0000000055b2', 'Statspieler') on conflict do nothing;
insert into public.rpg_admins (user_id) values ('00000000-0000-0000-0000-0000000055a1') on conflict do nothing;
\ir ../055_rpg_statistik.sql
\ir ../055_rpg_statistik.sql
set role service_role;
select pg_temp.ok(public.rpg_stat_buchen('{"tag":[{"tag":"2026-12-01","art":"sieg","schluessel":"bandit3d","anzahl":3},{"tag":"2026-12-01","art":"boss_sieg","schluessel":"waldgolem3d","anzahl":1,"summe":95.5},
  {"tag":"2026-12-01","art":"tod","schluessel":"waldgolem3d","anzahl":2},{"tag":"2026-12-01","art":"quest","schluessel":"die_gesperrte_strasse","anzahl":1},
  {"tag":"2026-12-01","art":"xp","schluessel":"holz","anzahl":4,"summe":120},{"tag":"2026-12-01","art":"aktiv","schluessel":"konto","anzahl":2},{"tag":"2026-12-01","art":"aktiv","schluessel":"gast","anzahl":1}],
  "spieler":[{"tag":"2026-12-01","pseudo":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","sekunden":1800,"xp":{"holz":120},"geraet":"handy"},
             {"tag":"2026-12-01","pseudo":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","sekunden":600,"xp":{},"geraet":"rechner"}],
  "ladezeit":[{"tag":"2026-12-01","geraet":"handy","verbindung":1300,"figur":7000,"bereit":10000},{"tag":"2026-12-01","geraet":"handy","verbindung":1500,"figur":9000,"bereit":12000}]}'::jsonb), 'Spielserver bucht gebündelt');
select pg_temp.ok(public.rpg_stat_buchen('{"tag":[{"tag":"2026-12-01","art":"sieg","schluessel":"bandit3d","anzahl":2}],"spieler":[{"tag":"2026-12-01","pseudo":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","sekunden":600,"xp":{"holz":30,"bergbau":10}}]}'::jsonb), 'zweite Buchung');
select pg_temp.ok((select anzahl = 5 from public.rpg_stat_tag where art = 'sieg' and schluessel = 'bandit3d'), 'Zähler addieren sich (3 + 2)');
select pg_temp.ok(public.rpg_stat_buchen('{"namen":[{"art":"gegner","schluessel":"bandit3d","name":"Bandit"},{"art":"gegner","schluessel":"waldgolem3d","name":"Waldgolem","boss":true},{"art":"quest","schluessel":"die_gesperrte_strasse","name":"Die gesperrte Straße"},{"art":"beruf","schluessel":"holz","name":"Holzfällerei"}]}'::jsonb), 'Anzeigenamen eingetragen');
select pg_temp.ok((select sekunden = 2400 and xp = '{"holz": 150, "bergbau": 10}'::jsonb and geraet = 'handy' from public.rpg_stat_spieler_tag where pseudo like 'a%'), 'Spielerzeile: Sekunden und XP je Beruf addiert, Gerät bleibt');
select pg_temp.fehler($$select public.rpg_stat_buchen('{"spieler":[{"tag":"2026-12-01","pseudo":"Anna","sekunden":1}]}'::jsonb)$$, 'check', 'nur Pseudonyme (64 Hex-Zeichen), keine Namen');
select pg_temp.fehler($$select public.rpg_stat_buchen('{"ladezeit":[{"tag":"2026-12-01","geraet":"handy","verbindung":-5}]}'::jsonb)$$, 'check', 'unsinnige Ladezeit abgewiesen');
insert into public.rpg_stat_spieler_tag (tag, pseudo, sekunden) values (current_date - 31, 'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc', 5);
insert into public.rpg_stat_ladezeit (tag, geraet, verbindung) values (current_date - 31, 'rechner', 100);
insert into public.rpg_stat_tag (tag, art, schluessel, anzahl) values (current_date - 31, 'sieg', 'alt', 1);
select pg_temp.ok(public.rpg_stat_aufraeumen() = 2, 'Aufräumen: Rohdaten älter als 30 Tage gelöscht');
select pg_temp.ok((select count(*) = 1 from public.rpg_stat_tag where schluessel = 'alt'), 'gebündelte Zähler bleiben');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000055b2', false);
select pg_temp.fehler($$select public.rpg_stat_auswertung('2026-12-01', '2026-12-01')$$, 'Nur Admins', 'Spieler sehen die Statistik nicht');
select pg_temp.fehler('select * from public.rpg_stat_tag', 'permission denied', 'Spieler lesen die Tabellen nicht');
select pg_temp.fehler($$select public.rpg_stat_buchen('{}'::jsonb)$$, 'permission denied', 'Spieler buchen nichts');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000055a1', false);
select pg_temp.ok((select (a -> 'kampf') @> '[{"gegner":"bandit3d","name":"Bandit","boss":false,"siege":5}]' and (a -> 'kampf') @> '[{"gegner":"waldgolem3d","name":"Waldgolem","boss":true,"boss_siege":1,"boss_dauer_s":95.5,"tode":2}]'
  and (a -> 'quests') @> '[{"quest":"die_gesperrte_strasse","titel":"Die gesperrte Straße","abgeschlossen":1}]' and (a -> 'berufe') @> '[{"beruf":"holz","name":"Holzfällerei","xp":120,"xp_je_stunde":225}]'
  and (a -> 'tage' -> 0 ->> 'konten')::int = 2 and (a -> 'tage' -> 0 ->> 'gaeste')::int = 1 and (a -> 'tage' -> 0 ->> 'spielzeit_median_s')::numeric = 1500
  and (a -> 'ladezeit') @> '[{"geraet":"handy","einstiege":2,"figur":{"p50":8000}}]' from public.rpg_stat_auswertung('2026-12-01', '2026-12-01') a), 'Admin: Auswertung als JSON (Kampf, Quests, Berufe mit XP/h, Tage, Ladezeit)');
select pg_temp.fehler($$select public.rpg_stat_auswertung('2025-01-01', '2026-12-01')$$, '400 Tage', 'Zeitraum begrenzt');
select pg_temp.ok(public.rpg_stat_widerspruch('statspieler'), 'Admin trägt einen Widerspruch ein (Benutzername)');
select pg_temp.ok(not public.rpg_stat_widerspruch('gibtsnicht'), 'unbekannter Name: false');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000055b2', false);
select pg_temp.fehler($$select public.rpg_stat_widerspruch('statadmin')$$, 'Nur Admins', 'Spieler tragen keinen Widerspruch ein');
reset role;
set role service_role;
select pg_temp.ok((select count(*) = 1 and bool_and(not erledigt) from public.rpg_stat_widersprueche() where user_id = '00000000-0000-0000-0000-0000000055b2'), 'Spielserver sieht den offenen Widerspruch');
select pg_temp.ok(public.rpg_stat_buchen('{"loeschen":["bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"],"erledigt":["00000000-0000-0000-0000-0000000055b2"]}'::jsonb), 'Spielserver löscht die Zeilen und hakt ab');
select pg_temp.ok((select count(*) = 0 from public.rpg_stat_spieler_tag where pseudo like 'b%') and (select erledigt from public.rpg_stat_widerspruch where user_id = '00000000-0000-0000-0000-0000000055b2'), 'Spielerzeilen weg, Widerspruch erledigt');
reset role;
set role anon;
select pg_temp.fehler($$select public.rpg_stat_auswertung('2026-12-01', '2026-12-01')$$, 'permission denied', 'Gäste nicht');
reset role;
\ir ../055_rpg_statistik_rueckbau.sql
select pg_temp.ok((select count(*) = 0 from pg_class where relname like 'rpg\_stat\_%'), 'Rückbau: Tabellen weg');
select pg_temp.ok((select count(*) = 0 from pg_proc where proname like 'rpg\_stat\_%'), 'Rückbau: Funktionen weg');
\echo 055: alles in Ordnung
