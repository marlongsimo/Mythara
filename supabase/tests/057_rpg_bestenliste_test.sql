-- NUR FÜR LOKALE TESTS – NIEMALS IN SUPABASE AUSFÜHREN. Prüft Migration 057 (Bestenliste). Voraussetzung: 001–056 sind eingespielt.
\set ON_ERROR_STOP on
create function pg_temp.ok(b boolean, t text) returns void language plpgsql as $$ begin if coalesce(b, false) then raise notice '✓ %', t; else raise exception '✗ %', t; end if; end $$;
create function pg_temp.fehler(sql text, muster text, t text) returns void language plpgsql as $$
begin begin execute sql; exception when others then if sqlerrm ~ muster then raise notice '✓ % (%)', t, sqlerrm; return; end if; raise exception '✗ %: unerwartete Meldung „%“', t, sqlerrm; end;
  raise exception '✗ %: kein Fehler', t; end $$;
grant execute on all functions in schema pg_temp to authenticated, service_role, anon;
-- Anna (stark), Ben (Holzfäller), Cara (gleich viel Geschick wie Anna), Dora (Admin), Gast (anonym), Emil (steigt aus)
insert into auth.users (id, is_anonymous) values ('00000000-0000-0000-0000-0000000057a1', false), ('00000000-0000-0000-0000-0000000057b2', false), ('00000000-0000-0000-0000-0000000057c3', false),
  ('00000000-0000-0000-0000-0000000057d4', false), ('00000000-0000-0000-0000-0000000057e5', true), ('00000000-0000-0000-0000-0000000057f6', false) on conflict do nothing;
insert into public.rpg_profiles (user_id, handle) values ('00000000-0000-0000-0000-0000000057a1', 'Anna'), ('00000000-0000-0000-0000-0000000057b2', 'Ben'), ('00000000-0000-0000-0000-0000000057c3', 'Cara'),
  ('00000000-0000-0000-0000-0000000057d4', 'Dora'), ('00000000-0000-0000-0000-0000000057e5', 'Gast1'), ('00000000-0000-0000-0000-0000000057f6', 'Emil') on conflict do nothing;
insert into public.rpg_admins (user_id) values ('00000000-0000-0000-0000-0000000057d4') on conflict do nothing;
insert into public.rpg_held (user_id, geschlecht, frisur, haarfarbe, hautfarbe, waffe, inventar, skill_geschick, skill_staerke, skill_lp) values
  ('00000000-0000-0000-0000-0000000057a1', 'frau', 'dutt', 'schwarz', 'hell', 'schwert', '{"berufe":{"holzfaellerei":71}}', 11079266, 981, 500),
  ('00000000-0000-0000-0000-0000000057b2', 'mann', 'glatze', 'grau', 'mittel', 'bogen', '{"berufe":{"holzfaellerei":12232486,"fischen":5000}}', 0, 0, 0),
  ('00000000-0000-0000-0000-0000000057c3', 'frau', 'bob', 'orange', 'oliv', 'stab', null, 11079266, 0, 0),
  ('00000000-0000-0000-0000-0000000057d4', 'frau', 'bob', 'grau', 'braun', 'stab', null, 99999999, 0, 0),
  ('00000000-0000-0000-0000-0000000057e5', 'mann', 'glatze', 'grau', 'hell', 'schwert', null, 99999999, 0, 0),
  ('00000000-0000-0000-0000-0000000057f6', 'mann', 'glatze', 'grau', 'hell', 'schwert', null, 5000000, 0, 0) on conflict do nothing;
\ir ../057_rpg_bestenliste.sql
\ir ../057_rpg_bestenliste.sql
select pg_temp.ok(public.rpg_level_aus_xp(0) = 1 and public.rpg_level_aus_xp(70) = 1 and public.rpg_level_aus_xp(71) = 2 and public.rpg_level_aus_xp(981) = 10 and public.rpg_level_aus_xp(11079266) = 99
  and public.rpg_level_aus_xp(12232486) = 100 and public.rpg_level_aus_xp(999999999) = 100, 'Level aus XP wie im Spiel (71 → 2, 981 → 10, 11.079.266 → 99, höchstens 100)');
-- ohne Anmeldung
set role anon;
select pg_temp.ok((select (b -> 'liste' -> 0 ->> 'name') = 'Anna' and (b -> 'liste' -> 1 ->> 'name') = 'Cara' and (b -> 'liste' -> 2 ->> 'name') = 'Emil'
    and jsonb_array_length(b -> 'liste') = 3 and (b -> 'liste' -> 0 ->> 'level')::int = 99 and (b -> 'liste' -> 0 ->> 'rang')::int = 1 and (b -> 'liste' -> 0 ->> 'xp')::bigint = 11079266
  from (select public.rpg_bestenliste('geschick') as b) x), 'Geschick ohne Anmeldung: Anna (99), Cara (gleiche XP, nach Name), Emil – kein Admin, kein Gast');
select pg_temp.ok((select b::text !~ '0000-0000' and b::text !~ 'user_id' and b::text !~ '@' from (select public.rpg_bestenliste('geschick') as b) x), 'keine Konto-Kennungen oder E-Mails');
select pg_temp.ok((select (b -> 'liste' -> 0 ->> 'name') = 'Ben' and (b -> 'liste' -> 0 ->> 'level')::int = 100 and (b -> 'liste' -> 1 ->> 'name') = 'Anna' and (b -> 'liste' -> 1 ->> 'level')::int = 2
  from (select public.rpg_bestenliste('holzfaellerei') as b) x), 'Holzfällerei aus den Berufen im Inventar: Ben (100), Anna (2)');
select pg_temp.ok((select (b -> 'liste' -> 0 ->> 'name') = 'Anna' and (b -> 'liste' -> 0 ->> 'xp')::bigint = 1481 and jsonb_array_length(b -> 'liste') = 1
  from (select public.rpg_bestenliste('lp') as b) x), 'Lebenspunkte mit dem Startwert (500 + 981 XP); nur wer LP-XP hat');
select pg_temp.ok((select (b -> 'liste' -> 0 ->> 'name') = 'Ben' and (b -> 'liste' -> 0 ->> 'level')::int = 143 and (b -> 'liste' -> 1 ->> 'name') = 'Anna' and (b -> 'liste' -> 1 ->> 'level')::int = 133 and jsonb_array_length(b -> 'liste') = 4
  from (select public.rpg_bestenliste('gesamt') as b) x), 'Gesamt: Summe aller 14 Level (Ben 143 vor Anna 133), XP summiert');
select pg_temp.fehler($$select public.rpg_bestenliste('gold')$$, 'gibt es nicht', 'unbekannter Skill');
select pg_temp.fehler($$select count(*) from public.rpg_bestenliste_speicher$$, 'permission denied', 'Zwischenspeicher nicht direkt lesbar');
select pg_temp.fehler($$select * from public.rpg_bestenliste_xp()$$, 'permission denied', 'Rohdaten nicht öffentlich');
select pg_temp.fehler($$select public.rpg_bestenliste_zeigen(false)$$, 'permission denied', 'Ohne Anmeldung kein Ausstieg');
reset role;
-- Zwischenspeicher: neue XP erscheinen erst nach 10 Minuten
update public.rpg_held set skill_geschick = 12232486 where user_id = '00000000-0000-0000-0000-0000000057f6';
set role anon;
select pg_temp.ok((select (b -> 'liste' -> 0 ->> 'name') = 'Anna' from (select public.rpg_bestenliste('geschick') as b) x), 'Zwischenspeicher: noch der alte Stand');
reset role;
update public.rpg_bestenliste_speicher set stand = now() - interval '11 minutes' where skill = 'geschick';
set role anon;
select pg_temp.ok((select (b -> 'liste' -> 0 ->> 'name') = 'Emil' and (b -> 'liste' -> 0 ->> 'level')::int = 100 from (select public.rpg_bestenliste('geschick') as b) x), 'nach 10 Minuten neu gerechnet: Emil vorn');
reset role;
-- Emil steigt aus
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000057f6', false);
select pg_temp.ok(public.rpg_bestenliste_mein() = true, 'Standard: in der Bestenliste');
select pg_temp.ok(public.rpg_bestenliste_zeigen(false) = false, 'Emil: „In der Bestenliste nicht anzeigen“');
select pg_temp.ok(public.rpg_bestenliste_mein() = false, 'Wahl gespeichert');
select pg_temp.ok((select not (b::text ~ 'Emil') and (b -> 'liste' -> 0 ->> 'name') = 'Anna' from (select public.rpg_bestenliste('geschick') as b) x), 'sofort weg (Zwischenspeicher geleert)');
select pg_temp.ok(public.rpg_bestenliste_zeigen(true) = true and (select (b -> 'liste' -> 0 ->> 'name') = 'Emil' from (select public.rpg_bestenliste('geschick') as b) x), 'wieder an: wieder dabei');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000057e5', false);
select pg_temp.fehler($$select public.rpg_bestenliste_zeigen(false)$$, 'Nur mit Konto', 'Gast kann nicht aussteigen (steht ohnehin nicht drin)');
select pg_temp.fehler($$select * from public.rpg_bestenliste_aus$$, 'permission denied', 'Ausstiegs-Liste nicht lesbar');
reset role;
\ir ../057_rpg_bestenliste_rueckbau.sql
select pg_temp.ok((select count(*) = 0 from pg_class where relname like 'rpg_bestenliste%') and (select count(*) = 0 from pg_proc where proname like 'rpg_bestenliste%' or proname = 'rpg_level_aus_xp')
  and (select count(*) = 6 from public.rpg_held where user_id::text like '%57%'), 'Rückbau: alles weg, Helden unverändert');
\ir ../057_rpg_bestenliste.sql
select pg_temp.ok((select count(*) = 1 from pg_class where relname = 'rpg_bestenliste_speicher'), 'nach dem Rückbau wieder einspielbar');
