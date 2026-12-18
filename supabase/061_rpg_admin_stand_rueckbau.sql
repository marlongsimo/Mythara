-- Rückbau 061: Spielstand der Admin-Welt entfernen (die Admin-Welt hat dann wieder keinen eigenen Stand; der Spielserver sperrt sie ohne Tabelle).
begin;
drop trigger if exists rpg_admin_stand_pruefen on public.rpg_admin_stand;
drop table if exists public.rpg_admin_stand;
drop function if exists public.rpg_admin_stand_pruefen();
commit;
