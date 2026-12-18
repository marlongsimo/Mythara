-- NUR FÜR LOKALE TESTS – NIEMALS IN SUPABASE AUSFÜHREN. Prüft Migration 058 (Sammelbuch). Voraussetzung: 001–057 sind eingespielt.
\set ON_ERROR_STOP on
create function pg_temp.ok(b boolean, t text) returns void language plpgsql as $$ begin if coalesce(b, false) then raise notice '✓ %', t; else raise exception '✗ %', t; end if; end $$;
create function pg_temp.fehler(sql text, muster text, t text) returns void language plpgsql as $$
begin begin execute sql; exception when others then if sqlerrm ~ muster then raise notice '✓ % (%)', t, sqlerrm; return; end if; raise exception '✗ %: unerwartete Meldung „%“', t, sqlerrm; end;
  raise exception '✗ %: kein Fehler', t; end $$;
grant execute on all functions in schema pg_temp to authenticated, service_role, anon;
-- Anna (Konto), Ben (Konto, anderes Buch), Gast (anonym)
insert into auth.users (id, is_anonymous) values ('00000000-0000-0000-0000-0000000058a1', false), ('00000000-0000-0000-0000-0000000058b2', false), ('00000000-0000-0000-0000-0000000058e5', true) on conflict do nothing;
insert into public.rpg_profiles (user_id, handle) values ('00000000-0000-0000-0000-0000000058a1', 'Anna'), ('00000000-0000-0000-0000-0000000058b2', 'Ben'), ('00000000-0000-0000-0000-0000000058e5', 'Gast2') on conflict do nothing;
insert into public.rpg_held (user_id, geschlecht, frisur, haarfarbe, hautfarbe, waffe, quests) values
  ('00000000-0000-0000-0000-0000000058a1', 'frau', 'dutt', 'schwarz', 'hell', 'schwert', '{"erste_schritte": {"s": "fertig", "z": 1764670000}, "die_gesperrte_strasse": {"s": "wachen"}}'),
  ('00000000-0000-0000-0000-0000000058b2', 'mann', 'glatze', 'grau', 'mittel', 'bogen', '{}'),
  ('00000000-0000-0000-0000-0000000058e5', 'mann', 'glatze', 'grau', 'hell', 'schwert', '{}') on conflict do nothing;
insert into public.rpg_held_bosse (user_id, boss, siege, bestzeit, erster_sieg) values ('00000000-0000-0000-0000-0000000058a1', 'grabwaechter', 3, 84.5, '2026-11-20 12:00+00') on conflict do nothing;
\ir ../058_rpg_sammelbuch.sql
\ir ../058_rpg_sammelbuch.sql
-- Der Spielserver bucht
set role service_role;
select pg_temp.ok(public.rpg_sammlung_buchen('[
  {"user_id": "00000000-0000-0000-0000-0000000058a1", "art": "drop", "schluessel": "knochenkrone", "anzahl": 0, "zeit": null},
  {"user_id": "00000000-0000-0000-0000-0000000058a1", "art": "drop", "schluessel": "rabenfeder", "anzahl": 1, "zeit": "2026-12-02T10:00:00Z"},
  {"user_id": "00000000-0000-0000-0000-0000000058a1", "art": "pet", "schluessel": "rabenkueken", "anzahl": 1, "zeit": "2026-12-02T10:05:00Z"},
  {"user_id": "00000000-0000-0000-0000-0000000058b2", "art": "drop", "schluessel": "rabenfeder", "anzahl": 2, "zeit": "2026-12-01T09:00:00Z"}]') = 4, 'gebündelt gebucht (Altbestand ohne Datum, Funde mit Datum)');
select pg_temp.ok(public.rpg_sammlung_buchen('[
  {"user_id": "00000000-0000-0000-0000-0000000058a1", "art": "drop", "schluessel": "rabenfeder", "anzahl": 1, "zeit": "2026-12-02T11:00:00Z"},
  {"user_id": "00000000-0000-0000-0000-0000000058a1", "art": "drop", "schluessel": "knochenkrone", "anzahl": 1, "zeit": "2026-12-02T12:00:00Z"}]') = 2, 'zweite Buchung');
select pg_temp.ok((select anzahl = 2 and erst_am = '2026-12-02T10:00:00Z' from public.rpg_sammlung where user_id = '00000000-0000-0000-0000-0000000058a1' and schluessel = 'rabenfeder'), 'Anzahl zählt hoch, erster Fund bleibt');
select pg_temp.ok((select anzahl = 1 and erst_am = '2026-12-02T12:00:00Z' from public.rpg_sammlung where user_id = '00000000-0000-0000-0000-0000000058a1' and schluessel = 'knochenkrone'), 'Altbestand: der erste echte Fall setzt das Datum');
select pg_temp.fehler($$select public.rpg_sammlung_buchen('[{"user_id": "00000000-0000-0000-0000-0000000058a1", "art": "titel", "schluessel": "x", "anzahl": 1}]')$$, 'check', 'nur Drops und Pets');
select pg_temp.fehler($$select public.rpg_sammlung_buchen('[{"user_id": "00000000-0000-0000-0000-0000000058a1", "art": "drop", "schluessel": "Böse; drop", "anzahl": 1}]')$$, 'check', 'Schlüssel geprüft');
reset role;
-- Anna liest ihr Buch
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000058a1', false);
select pg_temp.ok((select jsonb_array_length(b -> 'drops') = 2 and (b -> 'drops' -> 1 ->> 'g') = 'rabenfeder' and (b -> 'drops' -> 1 ->> 'anzahl')::int = 2
  and (b -> 'pets' -> 0 ->> 'id') = 'rabenkueken' from (select public.rpg_sammelbuch() as b) x), 'Drops und Pets im eigenen Buch');
select pg_temp.ok((select (b -> 'bosse' -> 0 ->> 'boss') = 'grabwaechter' and (b -> 'bosse' -> 0 ->> 'siege')::int = 3 and (b -> 'bosse' -> 0 ->> 'bestzeit')::numeric = 84.5
  from (select public.rpg_sammelbuch() as b) x), 'Bosse aus rpg_held_bosse');
select pg_temp.ok((select jsonb_array_length(b -> 'quests') = 1 and (b -> 'quests' -> 0 ->> 'quest') = 'erste_schritte' and (b -> 'quests' -> 0 ->> 'am') is not null
  from (select public.rpg_sammelbuch() as b) x), 'Quests: nur abgeschlossene, mit Zeit');
select pg_temp.ok((select b::text !~ '58b2' and (b -> 'drops' -> 1 ->> 'anzahl')::int = 2 from (select public.rpg_sammelbuch() as b) x), 'nur das eigene Buch (Bens Funde nicht dabei)');
select pg_temp.fehler($$select count(*) from public.rpg_sammlung$$, 'permission denied', 'Tabelle nicht direkt lesbar');
select pg_temp.fehler($$select public.rpg_sammlung_buchen('[]')$$, 'permission denied', 'Spieler können nicht buchen');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000058b2', false);
select pg_temp.ok((select jsonb_array_length(b -> 'drops') = 1 and jsonb_array_length(b -> 'bosse') = 0 and jsonb_array_length(b -> 'quests') = 0 from (select public.rpg_sammelbuch() as b) x), 'Ben sieht sein Buch, leere Teile als []');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000058e5', false);
select pg_temp.fehler($$select public.rpg_sammelbuch()$$, 'mit Konto', 'Gast: kein Sammelbuch');
reset role;
set role anon;
select pg_temp.fehler($$select public.rpg_sammelbuch()$$, 'permission denied', 'ohne Anmeldung nicht');
reset role;
\ir ../058_rpg_sammelbuch_rueckbau.sql
select pg_temp.ok((select count(*) = 0 from pg_class where relname = 'rpg_sammlung') and (select count(*) = 0 from pg_proc where proname in ('rpg_sammlung_buchen', 'rpg_sammelbuch'))
  and (select count(*) = 1 from public.rpg_held_bosse where user_id = '00000000-0000-0000-0000-0000000058a1'), 'Rückbau: alles weg, Bosse unverändert');
\ir ../058_rpg_sammelbuch.sql
select pg_temp.ok((select count(*) = 1 from pg_class where relname = 'rpg_sammlung'), 'nach dem Rückbau wieder einspielbar');
