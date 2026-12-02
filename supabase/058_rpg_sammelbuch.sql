-- MYTHARA · RPG · Migration 058: Sammelbuch (Entscheidungen des Nutzers 02.12.: Drops zählen ab dem Fall, leere Plätze wie im OSRS-Collection-Log,
-- Altbestand zählt ohne Datum, nur das eigene Buch).
--  rpg_sammlung  je Konto Drops (besondere Beute, selten und besser) und Pets: erster Fund (null = schon vor dem Sammelbuch besessen) und Anzahl.
--                Bosse und Quests liegen schon vor (rpg_held_bosse aus 050: Siege, Bestzeit, erster Sieg; rpg_held.quests aus 045: Abschluss mit Zeit).
--  rpg_sammlung_buchen(p)  NUR der Spielserver (service_role), gebündelt: [{user_id, art, schluessel, anzahl, zeit}] – zeit null: Altbestand (ohne Datum).
--  rpg_sammelbuch()        der angemeldete Spieler liest sein Buch: { drops, pets, bosse, quests } – nur das eigene.
-- Welche Plätze es gibt (auch die leeren), steht im Spiel (shared/sammelbuch.ts); die Datenbank kennt nur das Gesammelte.
begin;
create table if not exists public.rpg_sammlung (
  user_id uuid not null references auth.users (id) on delete cascade,
  art text not null check (art in ('drop', 'pet')), schluessel text not null check (schluessel ~ '^[a-z0-9_]{1,60}$'),
  erst_am timestamptz, anzahl integer not null default 0 check (anzahl >= 0),
  primary key (user_id, art, schluessel)
);
alter table public.rpg_sammlung enable row level security;
revoke all on public.rpg_sammlung from public, anon, authenticated;
grant select, insert, update, delete on public.rpg_sammlung to service_role;

create or replace function public.rpg_sammlung_buchen(p jsonb)
returns integer language plpgsql volatile security definer set search_path = public as $$
declare e jsonb; n integer := 0;
begin
  for e in select * from jsonb_array_elements(coalesce(p, '[]'::jsonb)) loop
    insert into public.rpg_sammlung as s (user_id, art, schluessel, erst_am, anzahl)
      values ((e ->> 'user_id')::uuid, e ->> 'art', e ->> 'schluessel', (e ->> 'zeit')::timestamptz, greatest(0, least(1000000, coalesce((e ->> 'anzahl')::integer, 0))))
      on conflict (user_id, art, schluessel) do update set anzahl = least(2000000000, s.anzahl + excluded.anzahl),
        erst_am = case when s.erst_am is null and s.anzahl = 0 and excluded.erst_am is not null then excluded.erst_am else s.erst_am end;
    n := n + 1;
  end loop;
  return n;
end;
$$;

create or replace function public.rpg_sammelbuch()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare u uuid := auth.uid();
begin
  if u is null or not public.rpg_ist_konto(u) then raise exception 'Das Sammelbuch gibt es mit Konto.'; end if;
  return jsonb_build_object(
    'drops', coalesce((select jsonb_agg(jsonb_build_object('g', schluessel, 'am', erst_am, 'anzahl', anzahl) order by schluessel) from public.rpg_sammlung where user_id = u and art = 'drop'), '[]'::jsonb),
    'pets', coalesce((select jsonb_agg(jsonb_build_object('id', schluessel, 'am', erst_am) order by schluessel) from public.rpg_sammlung where user_id = u and art = 'pet'), '[]'::jsonb),
    'bosse', coalesce((select jsonb_agg(jsonb_build_object('boss', boss, 'siege', siege, 'bestzeit', bestzeit, 'am', erster_sieg) order by boss) from public.rpg_held_bosse where user_id = u and siege > 0), '[]'::jsonb),
    'quests', coalesce((select jsonb_agg(jsonb_build_object('quest', key, 'am', case when (value ->> 'z') ~ '^[0-9]+$' then to_timestamp((value ->> 'z')::bigint) end) order by key)
      from public.rpg_held h, jsonb_each(coalesce(h.quests, '{}'::jsonb)) where h.user_id = u and value ->> 's' = 'fertig'), '[]'::jsonb));
end;
$$;
revoke all on function public.rpg_sammlung_buchen(jsonb), public.rpg_sammelbuch() from public, anon, authenticated;
grant execute on function public.rpg_sammlung_buchen(jsonb) to service_role;
grant execute on function public.rpg_sammelbuch() to authenticated;
commit;
