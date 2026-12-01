-- MYTHARA · RPG · Rückbau Migration 055: Spielerstatistik (#217) entfernen – Tabellen samt Daten und Funktionen.
begin;
drop function if exists public.rpg_stat_auswertung(date, date);
drop function if exists public.rpg_stat_aufraeumen();
drop function if exists public.rpg_stat_buchen(jsonb);
drop function if exists public.rpg_stat_widerspruch(text);
drop function if exists public.rpg_stat_widersprueche();
drop table if exists public.rpg_stat_widerspruch;
drop table if exists public.rpg_stat_name;
drop table if exists public.rpg_stat_ladezeit;
drop table if exists public.rpg_stat_spieler_tag;
drop table if exists public.rpg_stat_tag;
commit;
