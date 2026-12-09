-- MYTHARA · RPG · Migration 062: Kontaktformular (zweiter Kontaktweg im Impressum neben der E-Mail; Auftrag des Nutzers 09.12.).
-- Die Seite echtzeit/kontakt.html schreibt eine Nachricht (anon und angemeldet: nur INSERT, kein Lesen). Lesen nur im Supabase-Dashboard (postgres/service_role).
-- Schutz: Längengrenzen und E-Mail-Form (check), Pflicht-Häkchen (einwilligung), Honeypot „falle“ (gefüllt → still verworfen, kein Fehler für den Bot),
-- Drosselung: höchstens 3 Nachrichten je E-Mail und Stunde und 30 Nachrichten insgesamt je 10 Minuten.
-- Speicherdauer: 6 Monate – jede neue Nachricht löscht ältere als 6 Monate (rpg_kontakt_aufraeumen, auch einzeln aufrufbar). Keine IP-Adresse.
-- Rückbau: 062_rpg_kontakt_rueckbau.sql
begin;
create table if not exists public.rpg_kontakt (
  id           bigint      generated always as identity primary key,
  erstellt     timestamptz not null default now(),
  name         text        check (name is null or length(name) <= 80),
  email        text        not null check (length(email) between 6 and 200 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  betreff      text        not null check (length(btrim(betreff)) between 1 and 150),
  nachricht    text        not null check (length(btrim(nachricht)) between 1 and 5000),
  einwilligung boolean     not null check (einwilligung),
  falle        text        check (falle is null or length(falle) <= 200)
);
alter table public.rpg_kontakt enable row level security;
revoke all on public.rpg_kontakt from public, anon, authenticated;
grant insert (name, email, betreff, nachricht, einwilligung, falle) on public.rpg_kontakt to anon, authenticated;
grant select, delete on public.rpg_kontakt to service_role;
drop policy if exists rpg_kontakt_schreiben on public.rpg_kontakt;
create policy rpg_kontakt_schreiben on public.rpg_kontakt for insert to anon, authenticated with check (einwilligung);

-- Nachrichten älter als 6 Monate löschen
create or replace function public.rpg_kontakt_aufraeumen() returns integer language plpgsql security definer set search_path = public as $$
declare n integer; begin delete from public.rpg_kontakt where erstellt < now() - interval '6 months'; get diagnostics n = row_count; return n; end $$;
revoke all on function public.rpg_kontakt_aufraeumen() from public, anon, authenticated;
grant execute on function public.rpg_kontakt_aufraeumen() to service_role;

-- vor jedem Eintrag: Honeypot, Drosselung, Aufräumen; erstellt setzt immer der Server
create or replace function public.rpg_kontakt_pruefen() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.falle, '') <> '' then return null; end if;   -- Bot: still verwerfen
  new.falle := null; new.erstellt := now(); new.email := lower(btrim(new.email)); new.name := nullif(btrim(new.name), '');
  if (select count(*) from public.rpg_kontakt where email = new.email and erstellt > now() - interval '1 hour') >= 3
     or (select count(*) from public.rpg_kontakt where erstellt > now() - interval '10 minutes') >= 30 then
    raise exception 'rpg_kontakt: zu viele Nachrichten, bitte später noch einmal' using errcode = 'P0001';
  end if;
  perform public.rpg_kontakt_aufraeumen();
  return new;
end $$;
revoke all on function public.rpg_kontakt_pruefen() from public, anon, authenticated;
drop trigger if exists rpg_kontakt_pruefen on public.rpg_kontakt;
create trigger rpg_kontakt_pruefen before insert on public.rpg_kontakt for each row execute function public.rpg_kontakt_pruefen();
commit;
