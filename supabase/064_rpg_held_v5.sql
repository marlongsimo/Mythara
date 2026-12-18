-- MYTHARA · RPG · Migration 064: Helden v5 (Leitstelle 15.12.) – neue Frisuren und die Farbe des Oberteils.
-- 1. Neue Frisuren zusätzlich erlaubt: Mann halbglatze, kurzhaar; Frau kurzhaar, dreads. Alle bisherigen Kennungen bleiben erlaubt.
-- 2. Neue Spalte rpg_held.oberteil (Farbe des Grund-Oberteils, Palette in realtime/shared/aussehen.ts OBERTEILFARBEN). Standard 'leinen' = die heutige Farbe;
--    bestehende Helden bekommen 'leinen' und sehen aus wie vorher.
-- 3. Eine Haarfarbe für Haare, Bart und Augenbrauen: das ist schon so (eine Spalte haarfarbe) – nichts zu ändern.
-- rpg_held_aussehen_ok, rpg_held_aussehen_setzen (Salon, nur service_role), rpg_held_speichern (Editor) und rpg_held_lesen sonst genau wie in 053 bzw. 048.
-- Rückbau: 064_rpg_held_v5_rueckbau.sql.
begin;
alter table public.rpg_held add column if not exists oberteil text not null default 'leinen';

create or replace function public.rpg_held_oberteil_ok(p_oberteil text)
returns boolean language sql immutable set search_path = public as $$
  select coalesce(p_oberteil, '') in ('leinen', 'himmelblau', 'marine', 'schwarz', 'senf', 'steingrau', 'terrakotta', 'violett', 'waldgruen', 'weinrot');
$$;
revoke all on function public.rpg_held_oberteil_ok(text) from public, anon, authenticated;

create or replace function public.rpg_held_aussehen_ok(p_g text, p_frisur text, p_bart text, p_haar text, p_haut text)
returns text language plpgsql immutable set search_path = public as $$
begin
  if p_g is null or p_g not in ('mann', 'frau') then return 'Geschlecht ungültig.'; end if;
  if p_g = 'mann' and coalesce(p_frisur, '') not in ('glatze', 'undercut', 'knoten', 'stachel', 'langzopf', 'offen', 'halbglatze', 'kurzhaar',
      'militaer', 'undercut_bun', 'zerzaust', 'zopf_eng', 'scheitel') then return 'Frisur ungültig.'; end if;
  if p_g = 'frau' and coalesce(p_frisur, '') not in ('glatze', 'dutt', 'wellen', 'bob', 'seitenzopf', 'pferdeschwanz', 'kurzhaar', 'dreads',
      'dutt_hoch', 'wuschel_hoch', 'pixie', 'zopf_wild', 'seitenbob') then return 'Frisur ungültig.'; end if;
  if coalesce(p_bart, '') not in ('ohne', 'kurz', 'vollbart', 'spitzbart', 'lang', 'zoepfe', 'stoppeln', 'hufeisen', 'schnurrbart', 'wikinger') then return 'Bart ungültig.'; end if;
  if p_g = 'frau' and p_bart <> 'ohne' then return 'Bart ungültig.'; end if;
  if coalesce(p_haar, '') not in ('schwarz', 'dunkelbraun', 'hellbraun', 'grau', 'orange') then return 'Haarfarbe ungültig.'; end if;
  if coalesce(p_haut, '') not in ('hell', 'mittel', 'oliv', 'braun', 'dunkel') then return 'Hautfarbe ungültig.'; end if;
  return null;
end;
$$;
revoke all on function public.rpg_held_aussehen_ok(text, text, text, text, text) from public, anon, authenticated;

create or replace function public.rpg_held_aussehen_setzen(p_user uuid, p_aussehen jsonb)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare
  v_g text := p_aussehen ->> 'g'; v_bart text := case when p_aussehen ->> 'g' = 'frau' then 'ohne' else coalesce(p_aussehen ->> 'bart', 'ohne') end;
  v_oberteil text := coalesce(p_aussehen ->> 'oberteil', 'leinen');
  v_fehler text := public.rpg_held_aussehen_ok(v_g, p_aussehen ->> 'frisur', v_bart, p_aussehen ->> 'haar', p_aussehen ->> 'haut');
begin
  if p_user is null then raise exception 'Spieler fehlt.'; end if;
  if v_fehler is not null then raise exception '%', v_fehler; end if;
  if not public.rpg_held_oberteil_ok(v_oberteil) then raise exception 'Farbe des Oberteils ungültig.'; end if;
  update public.rpg_held set geschlecht = v_g, frisur = p_aussehen ->> 'frisur', bart = v_bart, haarfarbe = p_aussehen ->> 'haar', hautfarbe = p_aussehen ->> 'haut',
    oberteil = v_oberteil, updated_at = now()
    where user_id = p_user;
  if not found then raise exception 'Kein Held.'; end if;
  return true;
end;
$$;
revoke all on function public.rpg_held_aussehen_setzen(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.rpg_held_aussehen_setzen(uuid, jsonb) to service_role;

create or replace function public.rpg_held_speichern(p_aussehen jsonb, p_waffe text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_g text := p_aussehen ->> 'g'; v_frisur text := p_aussehen ->> 'frisur';
  v_bart text := case when p_aussehen ->> 'g' = 'frau' then 'ohne' else coalesce(p_aussehen ->> 'bart', 'ohne') end;
  v_haar text := p_aussehen ->> 'haar'; v_haut text := p_aussehen ->> 'haut';
  v_oberteil text := coalesce(p_aussehen ->> 'oberteil', 'leinen');
  v_fehler text := public.rpg_held_aussehen_ok(v_g, v_frisur, v_bart, v_haar, v_haut);
  v_alt public.rpg_held%rowtype;
begin
  if v_user is null or not public.rpg_ist_konto(v_user) then raise exception 'Nur mit Spielerkonto.'; end if;
  if v_fehler is not null then raise exception '%', v_fehler; end if;
  if not public.rpg_held_oberteil_ok(v_oberteil) then raise exception 'Farbe des Oberteils ungültig.'; end if;
  if coalesce(p_waffe, '') not in ('schwert', 'bogen', 'stab') then raise exception 'Startwaffe ungültig.'; end if;
  select * into v_alt from public.rpg_held where user_id = v_user;
  if found then
    /* ein älterer Client schickt kein oberteil: dann zählt das gespeicherte */
    if p_aussehen ->> 'oberteil' is null then v_oberteil := v_alt.oberteil; end if;
    if (v_alt.geschlecht, v_alt.frisur, v_alt.bart, v_alt.haarfarbe, v_alt.hautfarbe, v_alt.oberteil, v_alt.waffe) is distinct from (v_g, v_frisur, v_bart, v_haar, v_haut, v_oberteil, p_waffe) then
      raise exception 'Dein Held steht schon. Sein Aussehen änderst du in Nias Salon in der Waldmark.'; end if;
    return public.rpg_held_lesen();
  end if;
  insert into public.rpg_held (user_id, geschlecht, frisur, bart, haarfarbe, hautfarbe, oberteil, waffe) values (v_user, v_g, v_frisur, v_bart, v_haar, v_haut, v_oberteil, p_waffe);
  return public.rpg_held_lesen();
end;
$$;
revoke all on function public.rpg_held_speichern(jsonb, text) from public, anon;
grant execute on function public.rpg_held_speichern(jsonb, text) to authenticated;

create or replace function public.rpg_held_lesen()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('aussehen', jsonb_build_object('g', geschlecht, 'frisur', frisur, 'bart', bart, 'haar', haarfarbe, 'haut', hautfarbe, 'oberteil', oberteil), 'waffe', waffe,
                            'xp', jsonb_build_object('staerke', xp_staerke, 'geschick', xp_geschick, 'magie', xp_magie),
                            'skills', jsonb_build_object('geschick', skill_geschick, 'staerke', skill_staerke, 'fernkampf', skill_fernkampf, 'magie', skill_magie,
                                                         'lp', skill_lp, 'defense', skill_defense),
                            'inventar', inventar, 'quests', quests, 'questpunkte', questpunkte)
  from public.rpg_held where user_id = auth.uid();
$$;
revoke all on function public.rpg_held_lesen() from public, anon;
grant execute on function public.rpg_held_lesen() to authenticated;
commit;
