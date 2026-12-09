-- Rückbau 062: Kontaktformular entfernen (gespeicherte Nachrichten gehen dabei verloren – vorher im Dashboard sichern).
begin;
drop trigger if exists rpg_kontakt_pruefen on public.rpg_kontakt;
drop table if exists public.rpg_kontakt;
drop function if exists public.rpg_kontakt_pruefen();
drop function if exists public.rpg_kontakt_aufraeumen();
commit;
