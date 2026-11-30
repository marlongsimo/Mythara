-- MYTHARA · RPG · Migration 054: Update-Ablauf (#209) – der geplante Live-Gang (Zeitpunkt und Text) überdauert einen Neustart des Spielservers.
-- Eine Zeile (id = 1). Lesen und schreiben nur der Spielserver (service_role); gesetzt wird der Zeitpunkt über POST /update des Spielservers.
begin;
create table if not exists public.rpg_update (
  id integer primary key default 1 check (id = 1),
  um timestamptz,
  text text check (text is null or length(text) <= 200),
  geaendert timestamptz not null default now()
);
alter table public.rpg_update enable row level security;
revoke all on public.rpg_update from public, anon, authenticated;
grant select on public.rpg_update to service_role;
create or replace function public.rpg_update_setzen(p_um timestamptz, p_text text)
returns boolean language plpgsql volatile security definer set search_path = public as $$
begin
  if p_text is not null and length(p_text) > 200 then raise exception 'Text zu lang.'; end if;
  insert into public.rpg_update (id, um, text, geaendert) values (1, p_um, p_text, now())
    on conflict (id) do update set um = excluded.um, text = excluded.text, geaendert = now();
  return true;
end;
$$;
revoke all on function public.rpg_update_setzen(timestamptz, text) from public, anon, authenticated;
grant execute on function public.rpg_update_setzen(timestamptz, text) to service_role;
commit;
