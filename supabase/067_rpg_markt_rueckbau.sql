-- Rückbau von Migration 067 (Handelskontor). ACHTUNG: löscht alle offenen Aufträge, Ablagen, den Preisverlauf und Meldungen.
-- Vorher Ablagen und zurückgehaltene Ware/Splitter auszahlen (Server), sonst ist das Zurückgehaltene verloren. Idempotent.
drop function if exists public.rpg_markt_meldungen_holen(uuid, text);
drop function if exists public.rpg_markt_buch(text, text);
drop function if exists public.rpg_markt_stand(uuid, text);
drop function if exists public.rpg_markt_abholen(uuid, text, text, bigint);
drop function if exists public.rpg_markt_zurueckziehen(uuid, text, bigint);
drop function if exists public.rpg_markt_einstellen(uuid, text, text, text, integer, integer);
drop function if exists public.rpg_markt_ablegen(uuid, text, text, bigint);
drop function if exists public.rpg_markt_plaetze();
drop table if exists public.rpg_markt_meldungen;
drop table if exists public.rpg_markt_verlauf;
drop table if exists public.rpg_markt_ablage;
drop table if exists public.rpg_markt_auftraege;
