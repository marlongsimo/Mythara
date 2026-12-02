-- MYTHARA · RPG · Rückbau Migration 056: Bildzeiten (Tabelle samt Daten und Funktionen) entfernen. Die Statistik aus 055 bleibt.
begin;
drop function if exists public.rpg_stat_bildzeit_auswertung(date, date);
drop function if exists public.rpg_stat_bildzeit_buchen(jsonb);
drop table if exists public.rpg_stat_bildzeit;
commit;
