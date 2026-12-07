-- MYTHARA · RPG · Rückbau Migration 058: Sammelbuch (Tabelle rpg_sammlung samt Daten, Funktionen) entfernen. Bosse (050) und Quests (045) bleiben.
begin;
drop function if exists public.rpg_sammelbuch();
drop function if exists public.rpg_sammlung_buchen(jsonb);
drop table if exists public.rpg_sammlung;
commit;
