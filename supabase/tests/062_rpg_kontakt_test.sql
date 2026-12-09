-- NUR FÜR LOKALE TESTS – NIEMALS IN SUPABASE AUSFÜHREN. Prüft Migration 062 (Kontaktformular). Voraussetzung: supabase_nachbildung.sql.
\set ON_ERROR_STOP on
create function pg_temp.ok(b boolean, t text) returns void language plpgsql as $$ begin if coalesce(b, false) then raise notice '✓ %', t; else raise exception '✗ %', t; end if; end $$;
create function pg_temp.fehler(sql text, muster text, t text) returns void language plpgsql as $$
begin begin execute sql; exception when others then if sqlerrm ~ muster then raise notice '✓ % (%)', t, sqlerrm; return; end if; raise exception '✗ %: unerwartete Meldung „%“', t, sqlerrm; end;
  raise exception '✗ %: kein Fehler', t; end $$;
grant execute on all functions in schema pg_temp to authenticated, service_role, anon;
\ir ../062_rpg_kontakt.sql
\ir ../062_rpg_kontakt.sql
set role anon;
insert into public.rpg_kontakt (name, email, betreff, nachricht, einwilligung) values ('Anna', ' Anna@Example.de ', 'Frage', 'Hallo Riftmere!', true);
select pg_temp.fehler($q$select * from public.rpg_kontakt$q$, 'permission denied', 'anon: schreiben ja, lesen nein');
select pg_temp.fehler($q$insert into public.rpg_kontakt (email, betreff, nachricht, einwilligung) values ('a@b.de', 'x', 'y', false)$q$, 'row-level security|check', 'ohne Häkchen: abgewiesen');
select pg_temp.fehler($q$insert into public.rpg_kontakt (email, betreff, nachricht, einwilligung) values ('keine-mail', 'x', 'y', true)$q$, 'check', 'ungültige E-Mail: abgewiesen');
select pg_temp.fehler($q$insert into public.rpg_kontakt (email, betreff, nachricht, einwilligung) values ('a@b.de', 'x', repeat('z', 5001), true)$q$, 'check', 'Nachricht über 5000 Zeichen: abgewiesen');
select pg_temp.fehler($q$insert into public.rpg_kontakt (email, betreff, nachricht, einwilligung) values ('a@b.de', '   ', 'y', true)$q$, 'check', 'leerer Betreff: abgewiesen');
select pg_temp.fehler($q$insert into public.rpg_kontakt (email, betreff, nachricht, einwilligung, erstellt) values ('a@b.de', 'x', 'y', true, now() - interval '1 year')$q$, 'permission denied', 'erstellt kann der Browser nicht setzen');
insert into public.rpg_kontakt (email, betreff, nachricht, einwilligung, falle) values ('bot@spam.de', 'Kauf', 'Spam', true, 'http://spam');
select pg_temp.fehler($q$delete from public.rpg_kontakt$q$, 'permission denied', 'anon: nicht löschen');
reset role;
set role authenticated;
insert into public.rpg_kontakt (email, betreff, nachricht, einwilligung) values ('anna@example.de', 'Noch was', 'Zweite', true);
insert into public.rpg_kontakt (email, betreff, nachricht, einwilligung) values ('ANNA@example.de', 'Und noch', 'Dritte', true);
select pg_temp.fehler($q$insert into public.rpg_kontakt (email, betreff, nachricht, einwilligung) values ('anna@example.de', 'Vierte', 'zu viel', true)$q$, 'zu viele Nachrichten', 'Drosselung: höchstens 3 je E-Mail und Stunde');
select pg_temp.fehler($q$select count(*) from public.rpg_kontakt$q$, 'permission denied', 'angemeldet: auch nicht lesbar');
reset role;
set role service_role;
select pg_temp.ok((select count(*) = 3 and bool_and(email = 'anna@example.de') and bool_and(falle is null) from public.rpg_kontakt), 'Honeypot still verworfen, E-Mail klein und ohne Leerzeichen, 3 Nachrichten da');
select pg_temp.ok((select name = 'Anna' from public.rpg_kontakt order by id limit 1), 'Name gespeichert');
reset role;
-- Speicherdauer: ältere als 6 Monate fallen beim nächsten Eintrag weg
update public.rpg_kontakt set erstellt = now() - interval '7 months' where id = (select min(id) from public.rpg_kontakt);
set role anon;
insert into public.rpg_kontakt (email, betreff, nachricht, einwilligung) values ('bert@example.de', 'Hallo', 'Neu', true);
reset role;
select pg_temp.ok((select count(*) = 3 and min(erstellt) > now() - interval '6 months' from public.rpg_kontakt), 'nach 6 Monaten gelöscht (beim nächsten Eintrag)');
update public.rpg_kontakt set erstellt = now() - interval '8 months';
set role service_role;
select pg_temp.ok((select public.rpg_kontakt_aufraeumen() = 3), 'rpg_kontakt_aufraeumen: einzeln aufrufbar');
reset role;
-- Drosselung insgesamt: 30 je 10 Minuten
insert into public.rpg_kontakt (email, betreff, nachricht, einwilligung) select 'n' || i || '@example.de', 'x', 'y', true from generate_series(1, 30) i;
select pg_temp.fehler($q$insert into public.rpg_kontakt (email, betreff, nachricht, einwilligung) values ('z@example.de', 'x', 'y', true)$q$, 'zu viele Nachrichten', 'Drosselung: 30 insgesamt je 10 Minuten');
\ir ../062_rpg_kontakt_rueckbau.sql
select pg_temp.ok((select count(*) = 0 from pg_class where relname = 'rpg_kontakt') and (select count(*) = 0 from pg_proc where proname like 'rpg_kontakt%'), 'Rückbau: Tabelle und Funktionen weg');
\ir ../062_rpg_kontakt.sql
select pg_temp.ok((select count(*) = 1 from pg_class where relname = 'rpg_kontakt'), 'nach dem Rückbau wieder einspielbar');
