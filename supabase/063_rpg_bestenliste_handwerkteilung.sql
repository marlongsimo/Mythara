-- MYTHARA · RPG · Migration 063: Handwerk ist in zwei Berufe geteilt (Holzkunst, Schneiderei) – Bestenliste mit zwei Einträgen (Entscheidung des Nutzers 09.12.).
-- Ändert nur rpg_bestenliste_skills() und rpg_bestenliste_xp() (Stand 059) und leert den Zwischenspeicher.
-- Held, die das Spiel noch nicht neu geöffnet haben, haben nur „handwerk“ im Inventar: Beide neuen Berufe fallen dann auf dessen XP zurück
-- (wie die Umstellung im Spiel, shared/berufe.ts UMSTELLUNG_HANDWERKSTEILUNG). Einspielen ist Sache des Nutzers.
begin;
create or replace function public.rpg_bestenliste_skills()
returns text[] language sql immutable set search_path = public as $$
  select array['geschick', 'staerke', 'fernkampf', 'magie', 'lp', 'defense',
               'holzfaellerei', 'bergbau', 'schmieden', 'holzkunst', 'schneiderei', 'splitterbinden', 'fischen', 'kochen', 'kraeuterkunde'];
$$;
create or replace function public.rpg_bestenliste_xp()
returns table (name text, skill text, xp bigint) language sql stable security definer set search_path = public, auth as $$
  with dabei as (
    select h.user_id, p.handle, h.skill_geschick, h.skill_staerke, h.skill_fernkampf, h.skill_magie, h.skill_lp, h.skill_defense, coalesce(h.inventar -> 'berufe', '{}'::jsonb) as berufe
    from public.rpg_held h join public.rpg_profiles p on p.user_id = h.user_id join auth.users u on u.id = h.user_id
    where coalesce(u.is_anonymous, false) = false
      and not exists (select 1 from public.rpg_bestenliste_aus x where x.user_id = h.user_id))
  select d.handle, s.skill, s.xp from dabei d, lateral (values
    ('geschick', d.skill_geschick), ('staerke', d.skill_staerke), ('fernkampf', d.skill_fernkampf), ('magie', d.skill_magie),
    ('lp', d.skill_lp + 981), ('defense', d.skill_defense),
    ('holzfaellerei', coalesce((d.berufe ->> 'holzfaellerei')::bigint, 0)), ('bergbau', coalesce((d.berufe ->> 'bergbau')::bigint, 0)),
    ('schmieden', coalesce((d.berufe ->> 'schmieden')::bigint, 0)),
    ('holzkunst', coalesce((d.berufe ->> 'holzkunst')::bigint, (d.berufe ->> 'handwerk')::bigint, 0)),
    ('schneiderei', coalesce((d.berufe ->> 'schneiderei')::bigint, (d.berufe ->> 'handwerk')::bigint, 0)),
    ('splitterbinden', coalesce((d.berufe ->> 'splitterbinden')::bigint, 0)), ('fischen', coalesce((d.berufe ->> 'fischen')::bigint, 0)),
    ('kochen', coalesce((d.berufe ->> 'kochen')::bigint, 0)), ('kraeuterkunde', coalesce((d.berufe ->> 'kraeuterkunde')::bigint, 0))) s(skill, xp);
$$;
revoke all on function public.rpg_bestenliste_xp() from public, anon, authenticated;
delete from public.rpg_bestenliste_speicher;
commit;
