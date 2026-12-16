-- Migration 066 – alte Spielmodi: Ergebnisse vom Client nicht mehr annehmen; feste Suchpfade (Sicherheitsprüfung 16.12.2026, Freigabe des Nutzers)
-- 1. Arena und Kampagnen (alter Web-Modus, nicht die Riftmere-Welt): Sieger und Abschlüsse meldete der Client selbst – damit ließen sich mit zwei Konten
--    unbegrenzt Erfahrung, Seelensplitter und Heldenangebote erspielen. Die drei Funktionen sind für Spieler nicht mehr aufrufbar
--    (der Server kann sie weiter nutzen). Folge: Arena-Ergebnisse und Kampagnen-Belohnungen im alten Web-Modus werden nicht mehr gebucht.
-- 2. Elf kleine Rechenfunktionen bekommen einen festen Suchpfad (Hinweis des Supabase-Prüfers „function_search_path_mutable“).
-- Ändert keine Tabelle und keine Daten. Idempotent. Rückbau: 066_rpg_alte_modi_sperren_rueckbau.sql. Test: tests/066_rpg_alte_modi_sperren_test.sql.

revoke execute on function public.rpg_arena_report(uuid, integer, text, jsonb, integer) from public, anon, authenticated;
revoke execute on function public.rpg_award_xp(uuid) from public, anon, authenticated;
revoke execute on function public.rpg_claim_ending(uuid) from public, anon, authenticated;
grant execute on function public.rpg_arena_report(uuid, integer, text, jsonb, integer), public.rpg_award_xp(uuid), public.rpg_claim_ending(uuid) to service_role;

alter function public.rpg_shop_preis() set search_path = pg_catalog, public;
alter function public.rpg_ranked_rang(integer) set search_path = pg_catalog, public;
alter function public.rpg_hero_preis() set search_path = pg_catalog, public;
alter function public.rpg_token_preis() set search_path = pg_catalog, public;
alter function public.rpg_woche_preis() set search_path = pg_catalog, public;
alter function public.rpg_ende_heldenchance(boolean) set search_path = pg_catalog, public;
alter function public.rpg_arena_strafdauer() set search_path = pg_catalog, public;
alter function public.rpg_arena_verstoss_fenster() set search_path = pg_catalog, public;
alter function public.rpg_arena_verstoss_max() set search_path = pg_catalog, public;
alter function public.rpg_referral_max() set search_path = pg_catalog, public;
alter function public.rpg_referral_frist() set search_path = pg_catalog, public;
