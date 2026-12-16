-- Migration 065 – Zustimmung bei der Registrierung (Auftrag des Nutzers 16.12.2026)
-- Je Konto speichert die Datenbank, WANN und welche FASSUNG der Nutzungsbedingungen und der Datenschutzerklärung akzeptiert wurde,
-- dazu die Bestätigung des Mindestalters (16). Ohne Zustimmung legt rpg_set_profile kein neues Profil (Benutzername) für ein Spielerkonto an.
-- Ist die gespeicherte Fassung älter als die aktuelle, meldet rpg_my_profile agb_ok = false; die App fragt einmal neu (rpg_agb_akzeptieren).
-- Gäste (anonyme Anmeldung) sind kein Spielerkonto und bleiben wie bisher.
-- Grundlage: die LIVE-Fassungen von rpg_set_profile und rpg_my_profile (Stand 16.12.2026; weichen von 002 ab), der Rückbau stellt genau diese wieder her.
-- Idempotent. Rückbau: 065_rpg_zustimmung_rueckbau.sql. Test: tests/065_rpg_zustimmung_test.sql.

alter table public.rpg_profiles add column if not exists agb_fassung text;
alter table public.rpg_profiles add column if not exists agb_am timestamptz;
alter table public.rpg_profiles add column if not exists alter16_am timestamptz;
comment on column public.rpg_profiles.agb_fassung is 'Fassung der Nutzungsbedingungen und Datenschutzerklärung, der das Konto zugestimmt hat (JJJJ-MM-TT); null = nie';
comment on column public.rpg_profiles.agb_am is 'Zeitpunkt der Zustimmung zu agb_fassung';
comment on column public.rpg_profiles.alter16_am is 'Zeitpunkt, an dem das Konto bestätigt hat, mindestens 16 Jahre alt zu sein';

-- Die aktuell gültige Fassung. Neue Fassung = diese Funktion in einer neuen Migration ändern; danach fragt die App alle Konten einmal neu.
create or replace function public.rpg_agb_aktuell()
returns text language sql immutable set search_path = pg_catalog as $$ select '2026-12-16'::text $$;
revoke all on function public.rpg_agb_aktuell() from public;
grant execute on function public.rpg_agb_aktuell() to anon, authenticated, service_role;

-- Gemeinsamer Kern von rpg_set_profile (Live-Fassung) plus Zustimmung. Nicht direkt aufrufbar.
create or replace function public.rpg_profil_setzen(p_handle text, p_avatar_key text, p_agb text, p_alter16 boolean)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_frei text; v_p public.rpg_profiles%rowtype; v_uid uuid := (select auth.uid()); v_zust boolean;
begin
  if v_uid is null then raise exception 'Bitte zuerst anmelden.'; end if;
  if p_avatar_key is not null and p_avatar_key !~ '^[a-z0-9_-]{1,40}$' then raise exception 'Ungültiger Avatar-Schlüssel.'; end if;
  v_zust := p_agb is not null or p_alter16 is not null;
  if v_zust and p_agb is distinct from public.rpg_agb_aktuell() then raise exception 'Bitte den aktuellen Nutzungsbedingungen zustimmen (Fassung %).', public.rpg_agb_aktuell(); end if;
  if v_zust and p_alter16 is not true then raise exception 'Riftmere ist ab 16 Jahren. Bitte das Alter bestätigen.'; end if;
  -- neues Profil eines Spielerkontos nur mit Zustimmung (Gäste wie bisher)
  if not v_zust and public.rpg_ist_konto(v_uid) and not exists (select 1 from public.rpg_profiles where user_id = v_uid) then
    raise exception 'Bitte den Nutzungsbedingungen und der Datenschutzerklärung zustimmen und das Alter bestätigen (App aktualisieren).';
  end if;
  v_frei := public.rpg_handle_frei(p_handle);
  if v_frei = 'ungueltig' then raise exception 'Der Benutzername braucht 3–20 Zeichen: Buchstaben, Ziffern oder _.'; end if;
  if v_frei = 'gesperrt' then raise exception 'Dieser Benutzername ist nicht erlaubt.'; end if;
  if v_frei = 'vergeben' then raise exception 'Dieser Benutzername ist schon vergeben.'; end if;
  delete from public.rpg_profiles where lower(handle) = lower(p_handle) and user_id <> v_uid;
  begin
    insert into public.rpg_profiles(user_id, handle, avatar_key, agb_fassung, agb_am, alter16_am)
      values (v_uid, p_handle, p_avatar_key, case when v_zust then p_agb end, case when v_zust then now() end, case when v_zust then now() end)
      on conflict (user_id) do update set handle = excluded.handle, avatar_key = coalesce(excluded.avatar_key, public.rpg_profiles.avatar_key), updated_at = now(),
        agb_fassung = coalesce(excluded.agb_fassung, public.rpg_profiles.agb_fassung), agb_am = coalesce(excluded.agb_am, public.rpg_profiles.agb_am),
        alter16_am = coalesce(excluded.alter16_am, public.rpg_profiles.alter16_am)
      returning * into v_p;
  exception when unique_violation then raise exception 'Dieser Benutzername ist schon vergeben.'; end;
  update public.rpg_campaign_members set display_name = left(p_handle, 24) where user_id = v_uid;
  return jsonb_build_object('handle', v_p.handle, 'avatar_key', v_p.avatar_key, 'konto', public.rpg_ist_konto(v_uid), 'anmeldung', public.rpg_anmelde_adresse(v_uid),
    'agb_fassung', v_p.agb_fassung, 'agb_aktuell', public.rpg_agb_aktuell());
end $$;
revoke all on function public.rpg_profil_setzen(text, text, text, boolean) from public, anon, authenticated;

-- Wie bisher (Namen ändern), aber ein neues Profil eines Spielerkontos nur noch über die Fassung mit Zustimmung
create or replace function public.rpg_set_profile(p_handle text, p_avatar_key text default null)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
begin return public.rpg_profil_setzen(p_handle, p_avatar_key, null, null); end $$;
revoke all on function public.rpg_set_profile(text, text) from public, anon;
grant execute on function public.rpg_set_profile(text, text) to authenticated;

-- Registrierung mit Zustimmung (App: nach auth signup)
create or replace function public.rpg_set_profile(p_handle text, p_avatar_key text, p_agb text, p_alter16 boolean)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  if p_agb is null or p_alter16 is null then raise exception 'Bitte den Nutzungsbedingungen zustimmen und das Alter bestätigen.'; end if;
  return public.rpg_profil_setzen(p_handle, p_avatar_key, p_agb, p_alter16);
end $$;
revoke all on function public.rpg_set_profile(text, text, text, boolean) from public, anon;
grant execute on function public.rpg_set_profile(text, text, text, boolean) to authenticated;

-- Bestehende Konten: Zustimmung nachholen (beim nächsten Anmelden einmal)
create or replace function public.rpg_agb_akzeptieren(p_fassung text, p_alter16 boolean)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_uid uuid := (select auth.uid()); v_p public.rpg_profiles%rowtype;
begin
  if v_uid is null or not public.rpg_ist_konto(v_uid) then raise exception 'Nur mit Spielerkonto.'; end if;
  if p_fassung is distinct from public.rpg_agb_aktuell() then raise exception 'Bitte den aktuellen Nutzungsbedingungen zustimmen (Fassung %).', public.rpg_agb_aktuell(); end if;
  if p_alter16 is not true then raise exception 'Riftmere ist ab 16 Jahren. Bitte das Alter bestätigen.'; end if;
  update public.rpg_profiles set agb_fassung = p_fassung, agb_am = now(), alter16_am = coalesce(alter16_am, now()), updated_at = now()
    where user_id = v_uid returning * into v_p;
  if not found then raise exception 'Zu diesem Konto gibt es noch kein Profil.'; end if;
  return jsonb_build_object('ok', true, 'agb_fassung', v_p.agb_fassung, 'agb_aktuell', public.rpg_agb_aktuell());
end $$;
revoke all on function public.rpg_agb_akzeptieren(text, boolean) from public, anon;
grant execute on function public.rpg_agb_akzeptieren(text, boolean) to authenticated;

-- Profil (Live-Fassung) plus Zustimmung
create or replace function public.rpg_my_profile()
returns jsonb language sql stable security definer set search_path = pg_catalog, public as $$
  select case when p.user_id is null then null else jsonb_build_object('handle', p.handle, 'avatar_key', p.avatar_key, 'created_at', p.created_at,
    'konto', public.rpg_ist_konto((select auth.uid())),
    'agb_fassung', p.agb_fassung, 'agb_aktuell', public.rpg_agb_aktuell(),
    'agb_ok', coalesce(p.agb_fassung = public.rpg_agb_aktuell() and p.alter16_am is not null, false)) end
  from (select 1) x left join public.rpg_profiles p on p.user_id = (select auth.uid());
$$;
revoke all on function public.rpg_my_profile() from public, anon;
grant execute on function public.rpg_my_profile() to authenticated;
