-- MYTHARA · RPG · Migration 057: Bestenliste (Eilauftrag des Nutzers 02.12., Leitstelle).
-- Je Skill (6 Kampfskills, 8 Berufe) und „gesamt“ die besten 50: Rang, Spielername (Benutzername wie im Spiel), Level, XP.
--  – Öffentlich lesbar NUR über rpg_bestenliste(skill): genau diese Felder, keine Konto-Kennungen, keine E-Mails.
--  – Nicht dabei: Gäste (anonyme Konten, ohne Held oder ohne Benutzernamen), Admins (rpg_admins), wer „In der Bestenliste nicht anzeigen“ gewählt hat.
--  – Zwischenspeicher: je Skill höchstens alle 10 Minuten neu gerechnet (rpg_bestenliste_speicher), sonst der gespeicherte Stand.
--  – Datenschutz: rpg_bestenliste_zeigen(boolean) setzt die Wahl des angemeldeten Kontos, rpg_bestenliste_mein() liest sie. Wer aussteigt, verschwindet sofort
--    (der Zwischenspeicher wird dabei geleert).
-- Level aus XP wie im Spiel (shared/kampfwerte.ts XP_KURVE, Level 1–100; Lebenspunkte starten auf Level 10: + 981 XP). Kampfskills aus rpg_held.skill_*,
-- Berufe aus rpg_held.inventar -> 'berufe'. Bei gleicher XP entscheidet der Name (wann jemand sie erreicht hat, ist nicht gespeichert).
begin;
-- Wer nicht in der Bestenliste stehen will
create table if not exists public.rpg_bestenliste_aus (
  user_id uuid primary key references auth.users(id) on delete cascade, seit timestamptz not null default now()
);
-- Zwischenspeicher je Skill
create table if not exists public.rpg_bestenliste_speicher (
  skill text primary key, stand timestamptz not null, daten jsonb not null
);
alter table public.rpg_bestenliste_aus enable row level security;
alter table public.rpg_bestenliste_speicher enable row level security;
revoke all on public.rpg_bestenliste_aus, public.rpg_bestenliste_speicher from public, anon, authenticated;
grant select, insert, delete on public.rpg_bestenliste_aus to service_role;
grant select, insert, update, delete on public.rpg_bestenliste_speicher to service_role;

-- Level aus XP (Riftmere-Kurve, fest wie im Spiel)
create or replace function public.rpg_level_aus_xp(p_xp bigint)
returns integer language sql immutable set search_path = public as $$
  select coalesce((select max(l) from unnest(array[0, 0, 71, 148, 235, 330, 435, 553, 681, 824,
    981, 1154, 1346, 1558, 1791, 2049, 2334, 2648, 2995, 3377,
    3800, 4265, 4780, 5347, 5974, 6666, 7429, 8271, 9200, 10226,
    11359, 12608, 13988, 15510, 17190, 19045, 21093, 23352, 25847, 28601,
    31640, 34995, 38700, 42788, 47302, 52285, 57786, 63858, 70562, 77963,
    86133, 95153, 105111, 116105, 128241, 141641, 156434, 172766, 190796, 210703,
    232681, 256945, 283733, 313309, 345963, 382014, 421816, 465760, 514277, 567843,
    626983, 692278, 764368, 843961, 931836, 1028858, 1135977, 1254244, 1384820, 1528987,
    1688158, 1863895, 2057924, 2272147, 2508667, 2769805, 3058123, 3376450, 3727910, 4115951,
    4544382, 5017406, 5539665, 6116285, 6752922, 7455824, 8231890, 9088735, 10034765, 11079266,
    12232486]::bigint[]) with ordinality as k(xp, i), lateral (select (i - 1)::integer as l) x where l >= 1 and coalesce(p_xp, 0) >= k.xp), 1);
$$;

-- Die Skills der Bestenliste (Reihenfolge wie im Spiel)
create or replace function public.rpg_bestenliste_skills()
returns text[] language sql immutable set search_path = public as $$
  select array['geschick', 'staerke', 'fernkampf', 'magie', 'lp', 'defense',
               'holzfaellerei', 'bergbau', 'schmieden', 'handwerk', 'splitterbinden', 'fischen', 'kochen', 'kraeuterkunde'];
$$;

-- Wer darf in die Bestenliste: Konto (nicht anonym), mit Held und Benutzernamen, kein Admin, nicht ausgestiegen. XP je Skill (LP mit dem Startwert).
create or replace function public.rpg_bestenliste_xp()
returns table (name text, skill text, xp bigint) language sql stable security definer set search_path = public, auth as $$
  with dabei as (
    select h.user_id, p.handle, h.skill_geschick, h.skill_staerke, h.skill_fernkampf, h.skill_magie, h.skill_lp, h.skill_defense, coalesce(h.inventar -> 'berufe', '{}'::jsonb) as berufe
    from public.rpg_held h join public.rpg_profiles p on p.user_id = h.user_id join auth.users u on u.id = h.user_id
    where coalesce(u.is_anonymous, false) = false
      and not exists (select 1 from public.rpg_admins a where a.user_id = h.user_id)
      and not exists (select 1 from public.rpg_bestenliste_aus x where x.user_id = h.user_id))
  select d.handle, s.skill, s.xp from dabei d, lateral (values
    ('geschick', d.skill_geschick), ('staerke', d.skill_staerke), ('fernkampf', d.skill_fernkampf), ('magie', d.skill_magie),
    ('lp', d.skill_lp + 981), ('defense', d.skill_defense),
    ('holzfaellerei', coalesce((d.berufe ->> 'holzfaellerei')::bigint, 0)), ('bergbau', coalesce((d.berufe ->> 'bergbau')::bigint, 0)),
    ('schmieden', coalesce((d.berufe ->> 'schmieden')::bigint, 0)), ('handwerk', coalesce((d.berufe ->> 'handwerk')::bigint, 0)),
    ('splitterbinden', coalesce((d.berufe ->> 'splitterbinden')::bigint, 0)), ('fischen', coalesce((d.berufe ->> 'fischen')::bigint, 0)),
    ('kochen', coalesce((d.berufe ->> 'kochen')::bigint, 0)), ('kraeuterkunde', coalesce((d.berufe ->> 'kraeuterkunde')::bigint, 0))) s(skill, xp);
$$;

-- Die Bestenliste eines Skills (oder 'gesamt': Summe der Level, bei Gleichstand Summe der XP). Öffentlich (auch ohne Anmeldung).
-- Zurück: { skill, stand, liste: [{ rang, name, level, xp }] } – höchstens 50, nur wer in diesem Skill schon XP hat (bzw. gesamt: irgendwo).
create or replace function public.rpg_bestenliste(p_skill text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v_skill text := lower(coalesce(p_skill, '')); v jsonb; v_stand timestamptz;
begin
  if v_skill <> 'gesamt' and not (v_skill = any (public.rpg_bestenliste_skills())) then raise exception 'Diesen Skill gibt es nicht.'; end if;
  select daten, stand into v, v_stand from public.rpg_bestenliste_speicher where skill = v_skill;
  if v is not null and v_stand > now() - interval '10 minutes' then return v; end if;
  if v_skill = 'gesamt' then
    select coalesce(jsonb_agg(jsonb_build_object('rang', rang, 'name', name, 'level', level, 'xp', xp) order by rang), '[]'::jsonb) into v from (
      select row_number() over (order by sum(public.rpg_level_aus_xp(b.xp)) desc, sum(b.xp) desc, lower(b.name)) as rang, b.name, sum(public.rpg_level_aus_xp(b.xp))::integer as level, sum(b.xp)::bigint as xp
      from public.rpg_bestenliste_xp() b group by b.name having sum(b.xp) - 981 > 0 order by 1 limit 50) g;
  else
    select coalesce(jsonb_agg(jsonb_build_object('rang', rang, 'name', name, 'level', level, 'xp', xp) order by rang), '[]'::jsonb) into v from (
      select row_number() over (order by b.xp desc, lower(b.name)) as rang, b.name, public.rpg_level_aus_xp(b.xp) as level, b.xp
      from public.rpg_bestenliste_xp() b where b.skill = v_skill and b.xp > case when v_skill = 'lp' then 981 else 0 end order by 1 limit 50) s;
  end if;
  v := jsonb_build_object('skill', v_skill, 'stand', now(), 'liste', v);
  insert into public.rpg_bestenliste_speicher (skill, stand, daten) values (v_skill, now(), v)
    on conflict (skill) do update set stand = excluded.stand, daten = excluded.daten;
  return v;
end;
$$;

-- Datenschutz: In der Bestenliste anzeigen? (angemeldetes Konto; Standard: ja)
create or replace function public.rpg_bestenliste_zeigen(p_zeigen boolean)
returns boolean language plpgsql volatile security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.rpg_ist_konto(auth.uid()) then raise exception 'Nur mit Konto.'; end if;
  if coalesce(p_zeigen, true) then delete from public.rpg_bestenliste_aus where user_id = auth.uid();
  else insert into public.rpg_bestenliste_aus (user_id) values (auth.uid()) on conflict do nothing; end if;
  delete from public.rpg_bestenliste_speicher;   -- sofort wirksam (beim nächsten Abruf neu gerechnet)
  return coalesce(p_zeigen, true);
end;
$$;
create or replace function public.rpg_bestenliste_mein()
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and not exists (select 1 from public.rpg_bestenliste_aus where user_id = auth.uid());
$$;

revoke all on function public.rpg_bestenliste_xp(), public.rpg_bestenliste(text), public.rpg_bestenliste_zeigen(boolean), public.rpg_bestenliste_mein() from public, anon, authenticated;
grant execute on function public.rpg_bestenliste(text) to anon, authenticated;
grant execute on function public.rpg_bestenliste_zeigen(boolean), public.rpg_bestenliste_mein() to authenticated;
grant execute on function public.rpg_level_aus_xp(bigint), public.rpg_bestenliste_skills() to anon, authenticated, service_role;
commit;
