-- MYTHARA · RPG · Migration 061: eigener Spielstand der Admin-Welt (Entscheidung des Nutzers 07.12., Weg a; Leitstelle).
-- In „Riftmere Admin“ spielt ein Admin mit einem getrennten Spielstand: Inventar, Bank, Ausrüstung, Merker, Quests, Splitter, Skills.
-- Der Spielserver (service_role) liest und schreibt ihn als ein Dokument je Admin; das echte Konto (rpg_held …) bleibt in der Admin-Welt unberührt.
-- Kein Zugriff aus dem Browser (RLS an, keine Richtlinien, anon/authenticated ohne Rechte). Nur Konten in rpg_admins dürfen einen Stand haben.
-- Rückbau: 061_rpg_admin_stand_rueckbau.sql
begin;
create table if not exists public.rpg_admin_stand (
  user_id   uuid        primary key references auth.users (id) on delete cascade,
  stand     jsonb       not null default '{}'::jsonb check (jsonb_typeof(stand) = 'object' and octet_length(stand::text) <= 2000000),
  geaendert timestamptz not null default now()
);
alter table public.rpg_admin_stand enable row level security;
revoke all on public.rpg_admin_stand from public, anon, authenticated;
grant select, insert, update, delete on public.rpg_admin_stand to service_role;

-- nur Admins: ein Stand ohne Eintrag in rpg_admins wird abgewiesen; geaendert läuft bei jeder Änderung mit
create or replace function public.rpg_admin_stand_pruefen() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.rpg_admins a where a.user_id = new.user_id) then raise exception 'rpg_admin_stand: nur für Admins'; end if;
  new.geaendert := now(); return new;
end $$;
revoke all on function public.rpg_admin_stand_pruefen() from public, anon, authenticated;
drop trigger if exists rpg_admin_stand_pruefen on public.rpg_admin_stand;
create trigger rpg_admin_stand_pruefen before insert or update on public.rpg_admin_stand for each row execute function public.rpg_admin_stand_pruefen();
commit;
