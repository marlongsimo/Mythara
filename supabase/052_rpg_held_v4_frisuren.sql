-- MYTHARA · RPG · Migration 052: Helden v4 (#204) – neue Frisuren und Bärte beim Speichern erlauben.
-- Die alten Kennungen bleiben erlaubt: gespeicherte Helden werden NICHT verändert (Vorgabe des Nutzers), der Client übersetzt sie beim Laden
-- (realtime/shared/aussehen.ts FRISUR_ALT, BART_ALT). Die Funktion ist sonst genau wie in Migration 040.
begin;
create or replace function public.rpg_held_speichern(p_aussehen jsonb, p_waffe text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_g text := p_aussehen ->> 'g'; v_frisur text := p_aussehen ->> 'frisur'; v_bart text := coalesce(p_aussehen ->> 'bart', 'ohne');
  v_haar text := p_aussehen ->> 'haar'; v_haut text := p_aussehen ->> 'haut';
begin
  if v_user is null or not public.rpg_ist_konto(v_user) then raise exception 'Nur mit Spielerkonto.'; end if;
  if v_g is null or v_g not in ('mann', 'frau') then raise exception 'Geschlecht ungültig.'; end if;
  if v_g = 'mann' and coalesce(v_frisur, '') not in ('glatze', 'undercut', 'knoten', 'stachel', 'langzopf', 'offen',
      'militaer', 'undercut_bun', 'zerzaust', 'zopf_eng', 'scheitel') then raise exception 'Frisur ungültig.'; end if;
  if v_g = 'frau' and coalesce(v_frisur, '') not in ('glatze', 'dutt', 'wellen', 'bob', 'seitenzopf', 'pferdeschwanz',
      'dutt_hoch', 'wuschel_hoch', 'pixie', 'zopf_wild', 'seitenbob') then raise exception 'Frisur ungültig.'; end if;
  if v_g = 'frau' then v_bart := 'ohne'; end if;
  if v_bart not in ('ohne', 'kurz', 'vollbart', 'spitzbart', 'lang', 'zoepfe',
      'stoppeln', 'hufeisen', 'schnurrbart', 'wikinger') then raise exception 'Bart ungültig.'; end if;
  if coalesce(v_haar, '') not in ('schwarz', 'dunkelbraun', 'hellbraun', 'grau', 'orange') then raise exception 'Haarfarbe ungültig.'; end if;
  if coalesce(v_haut, '') not in ('hell', 'mittel', 'oliv', 'braun', 'dunkel') then raise exception 'Hautfarbe ungültig.'; end if;
  if coalesce(p_waffe, '') not in ('schwert', 'bogen', 'stab') then raise exception 'Startwaffe ungültig.'; end if;
  insert into public.rpg_held (user_id, geschlecht, frisur, bart, haarfarbe, hautfarbe, waffe) values (v_user, v_g, v_frisur, v_bart, v_haar, v_haut, p_waffe)
    on conflict (user_id) do update set geschlecht = excluded.geschlecht, frisur = excluded.frisur, bart = excluded.bart,
      haarfarbe = excluded.haarfarbe, hautfarbe = excluded.hautfarbe, waffe = excluded.waffe, updated_at = now();
  return public.rpg_held_lesen();
end;
$$;
revoke all on function public.rpg_held_speichern(jsonb, text) from public, anon;
grant execute on function public.rpg_held_speichern(jsonb, text) to authenticated;
commit;
