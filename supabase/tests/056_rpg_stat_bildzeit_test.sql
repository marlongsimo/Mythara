-- NUR FÜR LOKALE TESTS – NIEMALS IN SUPABASE AUSFÜHREN. Prüft Migration 056 (Bildzeiten). Voraussetzung: 001–055 sind eingespielt (Admins aus 006).
\set ON_ERROR_STOP on
create function pg_temp.ok(b boolean, t text) returns void language plpgsql as $$ begin if coalesce(b, false) then raise notice '✓ %', t; else raise exception '✗ %', t; end if; end $$;
create function pg_temp.fehler(sql text, muster text, t text) returns void language plpgsql as $$
begin begin execute sql; exception when others then if sqlerrm ~ muster then raise notice '✓ % (%)', t, sqlerrm; return; end if; raise exception '✗ %: unerwartete Meldung „%“', t, sqlerrm; end;
  raise exception '✗ %: kein Fehler', t; end $$;
grant execute on all functions in schema pg_temp to authenticated, service_role, anon;
insert into auth.users (id, is_anonymous) values ('00000000-0000-0000-0000-0000000056a1', false), ('00000000-0000-0000-0000-0000000056b2', false) on conflict do nothing;
insert into public.rpg_profiles (user_id, handle) values ('00000000-0000-0000-0000-0000000056a1', 'Bildadmin'), ('00000000-0000-0000-0000-0000000056b2', 'Bildspieler') on conflict do nothing;
insert into public.rpg_admins (user_id) values ('00000000-0000-0000-0000-0000000056a1') on conflict do nothing;
\ir ../056_rpg_stat_bildzeit.sql
\ir ../056_rpg_stat_bildzeit.sql
set role service_role;
select pg_temp.ok(public.rpg_stat_bildzeit_buchen(('[' ||
  '{"tag":"' || current_date || '","sitzung":"0123456789abcdef","geraet":"handy","klasse":"iphone","gpu":"Apple GPU","breite":390,"hoehe":844,"dpr":3,"bilder":6000,"fps":50,"p95_ms":28,"ueber33":120,"ueber100":6,"haenger_ms":420,"orte":[{"ort":"waldmark/c12_10","ruckler":80},{"ort":"weidenhain/c13_12","ruckler":30}]},' ||
  '{"tag":"' || current_date || '","sitzung":"0123456789abcdef","geraet":"handy","klasse":"iphone","gpu":"Apple GPU","breite":390,"hoehe":844,"dpr":3,"bilder":4000,"fps":40,"p95_ms":40,"ueber33":200,"ueber100":10,"haenger_ms":900,"orte":[{"ort":"waldmark/c12_10","ruckler":50}]},' ||
  '{"tag":"' || current_date || '","sitzung":"fedcba9876543210","geraet":"rechner","klasse":"desktop","gpu":null,"breite":1920,"hoehe":1080,"dpr":1,"bilder":7200,"fps":60,"p95_ms":17,"ueber33":0,"ueber100":0,"haenger_ms":30,"orte":[]}' ||
  ']')::jsonb) = 3, 'Spielserver bucht drei Meldungen (zwei aus einer Sitzung)');
select pg_temp.fehler($$select public.rpg_stat_bildzeit_buchen('[{"tag":"2026-12-02","sitzung":"Anna","geraet":"handy","klasse":"iphone","bilder":1}]'::jsonb)$$, 'check', 'Sitzung nur als zufällige Kennung (16 Hex), keine Namen');
select pg_temp.fehler($$select public.rpg_stat_bildzeit_buchen('[{"tag":"2026-12-02","sitzung":"0123456789abcdef","geraet":"toaster","klasse":"iphone","bilder":1}]'::jsonb)$$, 'check', 'unbekanntes Gerät abgewiesen');
select pg_temp.fehler($$select public.rpg_stat_bildzeit_buchen('[{"tag":"2026-12-02","sitzung":"0123456789abcdef","geraet":"handy","klasse":"iphone","bilder":1,"orte":[{},{},{},{}]}]'::jsonb)$$, 'check', 'höchstens drei Orte');
insert into public.rpg_stat_bildzeit (tag, sitzung, geraet, klasse, bilder) values (current_date - 31, 'aaaaaaaaaaaaaaaa', 'rechner', 'desktop', 1);
select pg_temp.ok(public.rpg_stat_bildzeit_buchen('[]'::jsonb) = 0, 'leere Buchung');
select pg_temp.ok((select count(*) = 3 from public.rpg_stat_bildzeit), 'Buchen löscht Meldungen älter als 30 Tage');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000056b2', false);
select pg_temp.fehler($$select public.rpg_stat_bildzeit_auswertung(current_date, current_date)$$, 'Nur Admins', 'Spieler sehen die Bildzeiten nicht');
select pg_temp.fehler($$select count(*) from public.rpg_stat_bildzeit$$, 'permission denied', 'Spieler lesen die Tabelle nicht');
select pg_temp.fehler($$select public.rpg_stat_bildzeit_buchen('[]'::jsonb)$$, 'permission denied', 'Spieler buchen nicht');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000056a1', false);
select pg_temp.ok((select (a -> 'geraete' -> 0 ->> 'geraet') = 'handy' and (a -> 'geraete' -> 0 ->> 'sitzungen')::int = 1 and (a -> 'geraete' -> 0 ->> 'bilder')::int = 10000
    and (a -> 'geraete' -> 0 ->> 'fps')::numeric = 46.0 and (a -> 'geraete' -> 0 ->> 'anteil_ueber33')::numeric = 3.2 and (a -> 'geraete' -> 0 ->> 'haenger_max_ms')::int = 900
  from (select public.rpg_stat_bildzeit_auswertung(current_date, current_date) as a) x), 'Admin: Handy – 1 Sitzung, 10.000 Bilder, 46 FPS (gewichtet), 3,2 % über 33 ms, längster Hänger 900 ms');
select pg_temp.ok((select (a -> 'orte' -> 0 ->> 'ort') = 'waldmark/c12_10' and (a -> 'orte' -> 0 ->> 'ruckler')::int = 130 and (a -> 'gpu' -> 0 ->> 'gpu') in ('Apple GPU', '(unbekannt)')
  from (select public.rpg_stat_bildzeit_auswertung(current_date, current_date) as a) x), 'Admin: Ort mit den meisten Rucklern zuerst (130), Grafik-Renderer zusammengefasst');
select pg_temp.fehler($$select public.rpg_stat_bildzeit_auswertung(current_date - 500, current_date)$$, 'höchstens 400', 'Zeitraum begrenzt');
reset role;
set role anon;
select pg_temp.fehler($$select public.rpg_stat_bildzeit_auswertung(current_date, current_date)$$, 'permission denied', 'Ohne Anmeldung: keine Auswertung');
reset role;
\ir ../056_rpg_stat_bildzeit_rueckbau.sql
select pg_temp.ok((select count(*) = 0 from pg_class where relname = 'rpg_stat_bildzeit') and (select count(*) = 0 from pg_proc where proname like 'rpg_stat_bildzeit%')
  and (select count(*) = 1 from pg_proc where proname = 'rpg_stat_buchen'), 'Rückbau: Bildzeiten weg, Statistik aus 055 bleibt');
\ir ../056_rpg_stat_bildzeit.sql
select pg_temp.ok((select count(*) = 1 from pg_class where relname = 'rpg_stat_bildzeit'), 'nach dem Rückbau wieder einspielbar');
