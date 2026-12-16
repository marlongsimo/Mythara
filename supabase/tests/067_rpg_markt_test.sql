-- NUR FÜR LOKALE TESTS – NIEMALS IN SUPABASE AUSFÜHREN. Prüft Migration 067 (Handelskontor). Voraussetzung: 001–066 sind eingespielt.
\set ON_ERROR_STOP on
create function pg_temp.ok(b boolean, t text) returns void language plpgsql as $$ begin if coalesce(b, false) then raise notice '✓ %', t; else raise exception '✗ %', t; end if; end $$;
create function pg_temp.kann(r text, f text) returns boolean language sql as $$ select has_function_privilege(r, f, 'execute') $$;
\ir ../067_rpg_markt.sql
\ir ../067_rpg_markt.sql
select pg_temp.ok(not pg_temp.kann('authenticated', 'public.rpg_markt_einstellen(uuid,text,text,text,integer,integer)') and not pg_temp.kann('anon', 'public.rpg_markt_stand(uuid,text)')
  and not has_table_privilege('authenticated', 'public.rpg_markt_auftraege', 'select') and not has_table_privilege('anon', 'public.rpg_markt_ablage', 'select'), 'Spieler haben keinen Zugriff (nur der Server)');
select pg_temp.ok(pg_temp.kann('service_role', 'public.rpg_markt_einstellen(uuid,text,text,text,integer,integer)') and has_table_privilege('service_role', 'public.rpg_markt_ablage', 'select'), 'der Server darf');

-- A verkauft 10 Erz zu 5, B kauft 4 zu 7 → Handel zum älteren Preis 5; B bekommt 4 Erz und 4×2 Splitter zurück, A bekommt 20 Splitter
create temp table t (k text primary key, v jsonb);
insert into t select 'a1', public.rpg_markt_einstellen('00000000-0000-0000-0000-00000000000a', 'r1', 'verkauf', 'erz_eisen', 10, 5);
select pg_temp.ok((select (v->>'ok')::boolean and (v->>'rest')::int = 10 and jsonb_array_length(v->'gehandelt') = 0 from t where k = 'a1'), 'Verkauf eingestellt, noch kein Gegenüber');
insert into t select 'b1', public.rpg_markt_einstellen('00000000-0000-0000-0000-00000000000b', 'r1', 'kauf', 'erz_eisen', 4, 7);
select pg_temp.ok((select (v->>'rest')::int = 0 and (v->'gehandelt'->0->>'preis')::int = 5 and (v->'gehandelt'->0->>'menge')::int = 4 and jsonb_array_length(v->'beteiligt') = 2 from t where k = 'b1'), 'Kauf 4 zu 7 trifft Verkauf zu 5: gehandelt 4 zum Preis des älteren Auftrags');
select pg_temp.ok((select n from public.rpg_markt_ablage where user_id = '00000000-0000-0000-0000-00000000000b' and g = 'erz_eisen') = 4
  and (select n from public.rpg_markt_ablage where user_id = '00000000-0000-0000-0000-00000000000b' and g = 'splitter') = 8
  and (select n from public.rpg_markt_ablage where user_id = '00000000-0000-0000-0000-00000000000a' and g = 'splitter') = 20, 'Ablage: Käufer 4 Erz + 8 Splitter zurück, Verkäufer 20 Splitter');
select pg_temp.ok((select rest from public.rpg_markt_auftraege where id = (select (v->>'id')::bigint from t where k = 'a1')) = 6, 'Teilerfüllung: vom Verkauf bleiben 6');
-- eigener Auftrag wird nicht getroffen
insert into t select 'a2', public.rpg_markt_einstellen('00000000-0000-0000-0000-00000000000a', 'r1', 'kauf', 'erz_eisen', 2, 9);
select pg_temp.ok((select (v->>'rest')::int = 2 from t where k = 'a2'), 'eigener Verkauf wird nicht gekauft');
-- andere Welt getrennt
insert into t select 'c1', public.rpg_markt_einstellen('00000000-0000-0000-0000-00000000000c', 'admin', 'kauf', 'erz_eisen', 3, 50);
select pg_temp.ok((select (v->>'rest')::int = 3 from t where k = 'c1'), 'Admin-Welt handelt nicht mit Riftmere 1');
-- Verkauf trifft den höchsten Kauf zuerst
insert into t select 'c0', public.rpg_markt_einstellen('00000000-0000-0000-0000-00000000000c', 'r1', 'kauf', 'fisch_forelle', 2, 9);
insert into t select 'c2', public.rpg_markt_einstellen('00000000-0000-0000-0000-00000000000c', 'r1', 'kauf', 'fisch_forelle', 1, 8);
insert into t select 'd1', public.rpg_markt_einstellen('00000000-0000-0000-0000-00000000000d', 'r1', 'verkauf', 'fisch_forelle', 3, 6);
select pg_temp.ok((select (v->'gehandelt'->0->>'preis')::int = 9 and (v->'gehandelt'->1->>'preis')::int = 8 and (v->>'rest')::int = 0 from t where k = 'd1'), 'Verkauf 3 zu 6: zuerst Kauf zu 9 (2 Stück), dann zu 8 (1 Stück)');
-- 6 Plätze
do $$ begin for i in 1..5 loop perform public.rpg_markt_einstellen('00000000-0000-0000-0000-0000000000ee', 'r1', 'verkauf', 'holz_' || i, 1, 100); end loop; end $$;
insert into t select 'e6', public.rpg_markt_einstellen('00000000-0000-0000-0000-0000000000ee', 'r1', 'verkauf', 'holz_6', 1, 100);
insert into t select 'e7', public.rpg_markt_einstellen('00000000-0000-0000-0000-0000000000ee', 'r1', 'verkauf', 'holz_7', 1, 100);
select pg_temp.ok((select (v->>'ok')::boolean from t where k = 'e6') and (select v->>'fehler' = 'plaetze' from t where k = 'e7'), '6 Aufträge gehen, der 7. nicht');
select pg_temp.ok((select v->>'fehler' = 'ungueltig' from (select public.rpg_markt_einstellen('00000000-0000-0000-0000-0000000000ee', 'r1', 'verkauf', 'x', 0, 1) v) q), 'Menge 0: abgelehnt');
-- zurückziehen
insert into t select 'z1', public.rpg_markt_zurueckziehen('00000000-0000-0000-0000-00000000000a', 'r1', (select (v->>'id')::bigint from t where k = 'a1'));
select pg_temp.ok((select (v->>'ok')::boolean and (v->>'rest')::int = 6 from t where k = 'z1') and (select n from public.rpg_markt_ablage where user_id = '00000000-0000-0000-0000-00000000000a' and g = 'erz_eisen') = 6, 'Zurückziehen: 6 Erz in die Ablage');
select pg_temp.ok((select v->>'fehler' = 'unbekannt' from (select public.rpg_markt_zurueckziehen('00000000-0000-0000-0000-00000000000b', 'admin', (select (v->>'id')::bigint from t where k = 'c1')) v) q), 'fremden Auftrag zurückziehen: abgelehnt');
-- Splitter-Bilanz: zurückgehalten = ausgezahlt + noch zurückgehalten
select pg_temp.ok((select sum(n) from public.rpg_markt_ablage where welt = 'r1' and g = 'splitter')
  + (select coalesce(sum(rest::bigint * preis), 0) from public.rpg_markt_auftraege where welt = 'r1' and art = 'kauf' and status = 'offen')
  = (select sum(menge::bigint * preis) from public.rpg_markt_auftraege where welt = 'r1' and art = 'kauf'), 'Splitter-Bilanz stimmt (nichts entsteht, nichts geht verloren)');
-- abholen
select pg_temp.ok(public.rpg_markt_abholen('00000000-0000-0000-0000-00000000000a', 'r1', 'erz_eisen', 4) = 4 and public.rpg_markt_abholen('00000000-0000-0000-0000-00000000000a', 'r1', 'erz_eisen', 99) = 2
  and public.rpg_markt_abholen('00000000-0000-0000-0000-00000000000a', 'r1', 'erz_eisen', 1) = 0, 'Abholen: 4, dann der Rest 2, dann nichts mehr');
select pg_temp.ok((select jsonb_array_length(public.rpg_markt_stand('00000000-0000-0000-0000-0000000000ee', 'r1')->'auftraege')) = 6, 'Stand: 6 offene Aufträge');
select pg_temp.ok((select (b->>'richtpreis')::int = 5 and jsonb_array_length(b->'verlauf') = 1 and (b->'kauf'->0->>'preis')::int = 9 and jsonb_array_length(b->'verkauf') = 0 from (select public.rpg_markt_buch('r1', 'erz_eisen') b) q), 'Buch (anonym): Richtpreis 5 aus dem Verkauf, Verlauf 1, offener Kauf zu 9');
select pg_temp.ok((select jsonb_array_length(public.rpg_markt_meldungen_holen('00000000-0000-0000-0000-00000000000a', 'r1'))) = 1
  and (select jsonb_array_length(public.rpg_markt_meldungen_holen('00000000-0000-0000-0000-00000000000a', 'r1'))) = 0, 'Meldungen: einmal abholen, danach leer');
\ir ../067_rpg_markt_rueckbau.sql
\ir ../067_rpg_markt_rueckbau.sql
select pg_temp.ok(to_regclass('public.rpg_markt_auftraege') is null and to_regprocedure('public.rpg_markt_einstellen(uuid,text,text,text,integer,integer)') is null, 'Rückbau: weg');
