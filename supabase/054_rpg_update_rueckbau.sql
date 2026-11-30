-- MYTHARA · RPG · Rückbau Migration 054: Tabelle und Funktion des Update-Plans entfernen (der Spielserver hält den Plan dann nur im Speicher).
begin;
drop function if exists public.rpg_update_setzen(timestamptz, text);
drop table if exists public.rpg_update;
commit;
