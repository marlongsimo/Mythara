-- NUR FÜR LOKALE TESTS – NIEMALS IN SUPABASE AUSFÜHREN. Prüft Migration 060 (Anteil der Ruckler je Ort). Voraussetzung: 001–059 sind eingespielt.
\set ON_ERROR_STOP on
create function pg_temp.ok(b boolean, t text) returns void language plpgsql as $$ begin if coalesce(b, false) then raise notice '✓ %', t; else raise exception '✗ %', t; end if; end $$;
create function pg_temp.fehler(sql text, muster text, t text) returns void language plpgsql as $$
begin begin execute sql; exception when others then if sqlerrm ~ muster then raise notice '✓ % (%)', t, sqlerrm; return; end if; raise exception '✗ %: unerwartete Meldung „%“', t, sqlerrm; end;
  raise exception '✗ %: kein Fehler', t; end $$;
grant execute on all functions in schema pg_temp to authenticated, service_role, anon;
insert into auth.users (id, is_anonymous) values ('00000000-0000-0000-0000-0000000060a1', false), ('00000000-0000-0000-0000-0000000060b2', false) on conflict do nothing;
insert into public.rpg_profiles (user_id, handle) values ('00000000-0000-0000-0000-0000000060a1', 'Anteiladmin'), ('00000000-0000-0000-0000-0000000060b2', 'Anteilspieler') on conflict do nothing;
insert into public.rpg_admins (user_id) values ('00000000-0000-0000-0000-0000000060a1') on conflict do nothing;
set role service_role;
-- Osthof: viele Ruckler, aber sehr viele Bilder (2 %); Graufurt: weniger Ruckler, wenige Bilder (25 %); Kielmund: alte Meldung ohne Bilder; Moor: zu wenige Bilder für einen Anteil
select public.rpg_stat_bildzeit_buchen(('[{"tag": "' || current_date || '", "sitzung": "aaaaaaaaaaaaaaa1", "geraet": "handy", "klasse": "iphone", "bilder": 60000, "fps": 50, "p95_ms": 30, "ueber33": 1400, "ueber100": 3, "haenger_ms": 200,
   "orte": [{"ort": "osthof/c1_1", "ruckler": 1000, "bilder": 50000}, {"ort": "graufurt/c2_2", "ruckler": 250, "bilder": 1000}, {"ort": "moor/c3_3", "ruckler": 100, "bilder": 300}]},
  {"tag": "' || current_date || '", "sitzung": "aaaaaaaaaaaaaaa2", "geraet": "rechner", "klasse": "desktop", "bilder": 9000, "fps": 60, "p95_ms": 17, "ueber33": 400, "ueber100": 0, "haenger_ms": 80,
   "orte": [{"ort": "kielmund/c4_4", "ruckler": 400}, {"ort": "osthof/c1_1", "ruckler": 50}]}]')::jsonb);
reset role;
\ir ../060_rpg_stat_bildzeit_anteil.sql
\ir ../060_rpg_stat_bildzeit_anteil.sql
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000060a1', false);
select pg_temp.ok((select (a -> 'orte' -> 0 ->> 'ort') = 'graufurt/c2_2' and (a -> 'orte' -> 0 ->> 'anteil')::numeric = 25.00 from (select public.rpg_stat_bildzeit_auswertung(current_date, current_date) as a) x),
  'nach Anteil sortiert: Graufurt (25 %) vor Osthof, obwohl Osthof mehr Ruckler hat');
select pg_temp.ok((select (o ->> 'ruckler')::int = 1050 and (o ->> 'bilder')::int = 50000 and (o ->> 'anteil')::numeric = 2.00 and (o ->> 'sitzungen')::int = 2
  from (select public.rpg_stat_bildzeit_auswertung(current_date, current_date) as a) x, jsonb_array_elements(a -> 'orte') o where o ->> 'ort' = 'osthof/c1_1'),
  'Osthof: Ruckler gesamt 1050, Anteil nur aus Meldungen mit Bildern (1000 / 50000 = 2 %)');
select pg_temp.ok((select (o ->> 'anteil') is null from (select public.rpg_stat_bildzeit_auswertung(current_date, current_date) as a) x, jsonb_array_elements(a -> 'orte') o where o ->> 'ort' = 'kielmund/c4_4')
  and (select (o ->> 'anteil') is null and (o ->> 'bilder')::int = 300 from (select public.rpg_stat_bildzeit_auswertung(current_date, current_date) as a) x, jsonb_array_elements(a -> 'orte') o where o ->> 'ort' = 'moor/c3_3'),
  'ohne Bilder (alte Meldung) oder unter 600 Bildern: kein Anteil');
select pg_temp.ok((select (a -> 'orte' -> -1 ->> 'anteil') is null and jsonb_array_length(a -> 'geraete') = 2 from (select public.rpg_stat_bildzeit_auswertung(current_date, current_date) as a) x), 'Orte ohne Anteil hinten; Geräte wie in 056');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000060b2', false);
select pg_temp.fehler($$select public.rpg_stat_bildzeit_auswertung(current_date, current_date)$$, 'Nur Admins', 'nur Admins');
reset role;
\ir ../060_rpg_stat_bildzeit_anteil_rueckbau.sql
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000060a1', false);
select pg_temp.ok((select (a -> 'orte' -> 0 ->> 'ort') = 'osthof/c1_1' and not (a -> 'orte' -> 0 ? 'anteil') from (select public.rpg_stat_bildzeit_auswertung(current_date, current_date) as a) x), 'Rückbau: wieder wie 056 (nach Rucklern, ohne Anteil)');
reset role;
\ir ../060_rpg_stat_bildzeit_anteil.sql
