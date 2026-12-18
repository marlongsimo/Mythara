-- MYTHARA · RPG · Rückbau Migration 057: Bestenliste (Funktionen, Zwischenspeicher, Ausstiegs-Liste) entfernen. Helden und Profile bleiben unverändert.
begin;
drop function if exists public.rpg_bestenliste_mein();
drop function if exists public.rpg_bestenliste_zeigen(boolean);
drop function if exists public.rpg_bestenliste(text);
drop function if exists public.rpg_bestenliste_xp();
drop function if exists public.rpg_bestenliste_skills();
drop function if exists public.rpg_level_aus_xp(bigint);
drop table if exists public.rpg_bestenliste_speicher;
drop table if exists public.rpg_bestenliste_aus;
commit;
