-- NUR FÜR LOKALE TESTS – NIEMALS IN SUPABASE AUSFÜHREN. Prüft Migration 066. Voraussetzung: 001–065 sind eingespielt.
\set ON_ERROR_STOP on
create function pg_temp.ok(b boolean, t text) returns void language plpgsql as $$ begin if coalesce(b, false) then raise notice '✓ %', t; else raise exception '✗ %', t; end if; end $$;
create function pg_temp.kann(r text, f text) returns boolean language sql as $$ select has_function_privilege(r, f, 'execute') $$;
create function pg_temp.pfad(f text) returns text language sql as $$ select coalesce(array_to_string(proconfig, ','), '') from pg_proc where oid = f::regprocedure $$;
select pg_temp.ok(pg_temp.kann('authenticated', 'public.rpg_arena_report(uuid,integer,text,jsonb,integer)'), 'vorher: Arena-Ergebnis für Spieler aufrufbar');
\ir ../066_rpg_alte_modi_sperren.sql
\ir ../066_rpg_alte_modi_sperren.sql
select pg_temp.ok(not pg_temp.kann('authenticated', 'public.rpg_arena_report(uuid,integer,text,jsonb,integer)') and not pg_temp.kann('authenticated', 'public.rpg_award_xp(uuid)')
  and not pg_temp.kann('authenticated', 'public.rpg_claim_ending(uuid)') and not pg_temp.kann('anon', 'public.rpg_award_xp(uuid)'), 'nachher: Arena-Ergebnis, Kampagnen-XP und -Ende für Spieler gesperrt');
select pg_temp.ok(pg_temp.kann('service_role', 'public.rpg_award_xp(uuid)'), 'der Server darf weiter');
select pg_temp.ok(pg_temp.pfad('public.rpg_shop_preis()') = 'search_path=pg_catalog, public' and pg_temp.pfad('public.rpg_referral_frist()') = 'search_path=pg_catalog, public', 'feste Suchpfade gesetzt');
select pg_temp.ok(public.rpg_shop_preis() is not null, 'Rechenfunktion läuft weiter');
\ir ../066_rpg_alte_modi_sperren_rueckbau.sql
\ir ../066_rpg_alte_modi_sperren_rueckbau.sql
select pg_temp.ok(pg_temp.kann('authenticated', 'public.rpg_award_xp(uuid)') and pg_temp.pfad('public.rpg_shop_preis()') = '', 'Rückbau: wie vorher');
