-- Rückbau von Migration 065 (Zustimmung bei der Registrierung): stellt rpg_set_profile und rpg_my_profile in der Live-Fassung vom 16.12.2026 wieder her
-- und entfernt Zustimmungs-Funktionen und -Spalten. ACHTUNG: Die gespeicherten Zustimmungen (Fassung, Zeitpunkt, Altersbestätigung) gehen dabei verloren –
-- wenn sie aufbewahrt werden müssen, vorher sichern. Idempotent.

drop function if exists public.rpg_agb_akzeptieren(text, boolean);
drop function if exists public.rpg_set_profile(text, text, text, boolean);

create or replace function public.rpg_set_profile(p_handle text, p_avatar_key text default null)
returns jsonb language plpgsql security definer set search_path to 'pg_catalog', 'public' as $function$ declare v_frei text; v_p public.rpg_profiles%rowtype; begin if (select auth.uid()) is null then raise exception 'Bitte zuerst anmelden.'; end if; if p_avatar_key is not null and p_avatar_key !~ '^[a-z0-9_-]{1,40}$' then raise exception 'Ungültiger Avatar-Schlüssel.'; end if; v_frei:=public.rpg_handle_frei(p_handle); if v_frei='ungueltig' then raise exception 'Der Benutzername braucht 3–20 Zeichen: Buchstaben, Ziffern oder _.'; end if; if v_frei='gesperrt' then raise exception 'Dieser Benutzername ist nicht erlaubt.'; end if; if v_frei='vergeben' then raise exception 'Dieser Benutzername ist schon vergeben.'; end if; delete from public.rpg_profiles where lower(handle)=lower(p_handle) and user_id<>(select auth.uid()); begin insert into public.rpg_profiles(user_id,handle,avatar_key) values((select auth.uid()),p_handle,p_avatar_key) on conflict(user_id) do update set handle=excluded.handle, avatar_key=coalesce(excluded.avatar_key,public.rpg_profiles.avatar_key),updated_at=now() returning * into v_p; exception when unique_violation then raise exception 'Dieser Benutzername ist schon vergeben.'; end; update public.rpg_campaign_members set display_name=left(p_handle,24) where user_id=(select auth.uid()); return jsonb_build_object('handle',v_p.handle,'avatar_key',v_p.avatar_key,'konto',public.rpg_ist_konto((select auth.uid())), 'anmeldung',public.rpg_anmelde_adresse((select auth.uid()))); end; $function$;
revoke all on function public.rpg_set_profile(text, text) from public, anon;
grant execute on function public.rpg_set_profile(text, text) to authenticated;

create or replace function public.rpg_my_profile()
returns jsonb language sql stable security definer set search_path to 'pg_catalog', 'public' as $function$ select case when p.user_id is null then null else jsonb_build_object('handle',p.handle,'avatar_key',p.avatar_key,'created_at',p.created_at,'konto',public.rpg_ist_konto((select auth.uid()))) end from (select 1) x left join public.rpg_profiles p on p.user_id=(select auth.uid()); $function$;
revoke all on function public.rpg_my_profile() from public, anon;
grant execute on function public.rpg_my_profile() to authenticated;

drop function if exists public.rpg_profil_setzen(text, text, text, boolean);
drop function if exists public.rpg_agb_aktuell();
alter table public.rpg_profiles drop column if exists agb_fassung;
alter table public.rpg_profiles drop column if exists agb_am;
alter table public.rpg_profiles drop column if exists alter16_am;
