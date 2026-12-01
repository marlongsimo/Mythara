-- MYTHARA · RPG · Migration 055: Spielerstatistik fürs Balancing (#217, kleine erste Fassung, Entscheidung des Nutzers 01.12.).
-- Nur Spieldaten, keine Namen, E-Mails, Chats oder IP-Adressen.
--  rpg_stat_tag         gebündelte Zähler je Tag (art, schluessel: z. B. 'sieg'/'bandit3d', 'quest'/'die_gesperrte_strasse', 'xp'/'holz', 'aktiv'/'konto').
--                       Kein Personenbezug, bleibt dauerhaft.
--  rpg_stat_spieler_tag je Tag und Pseudonym (SHA-256 aus Konto-Kennung und einem geheimen Salz, das nur der Spielserver kennt) Spielzeit und XP –
--                       für aktive Spieler, Median und XP je Stunde. Wird nach 30 Tagen gelöscht (rpg_stat_aufraeumen). Gäste nur gebündelt, ohne Pseudonym.
--  rpg_stat_ladezeit    je Einstieg Gerät und Zeiten in ms (Verbindung, Figur, Welt bereit), ohne Kennung. Wird nach 30 Tagen gelöscht.
-- Schreiben nur der Spielserver (service_role, rpg_stat_buchen, gebündelt alle paar Minuten). Lesen nur Admins (rpg_stat_auswertung, JSON für die Wache).
begin;
create table if not exists public.rpg_stat_tag (
  tag date not null, art text not null check (art ~ '^[a-z_]{1,30}$'), schluessel text not null default '' check (length(schluessel) <= 80),
  anzahl bigint not null default 0, summe double precision not null default 0,
  primary key (tag, art, schluessel)
);
create table if not exists public.rpg_stat_spieler_tag (
  tag date not null, pseudo text not null check (pseudo ~ '^[0-9a-f]{64}$'),
  sekunden integer not null default 0, xp jsonb not null default '{}'::jsonb, geraet text check (geraet is null or geraet in ('handy', 'rechner')),
  primary key (tag, pseudo)
);
create table if not exists public.rpg_stat_ladezeit (
  id bigserial primary key, tag date not null, geraet text not null check (geraet in ('handy', 'rechner')),
  verbindung integer check (verbindung between 0 and 600000), figur integer check (figur between 0 and 600000), bereit integer check (bereit between 0 and 600000)
);
create index if not exists rpg_stat_ladezeit_tag on public.rpg_stat_ladezeit (tag);
alter table public.rpg_stat_tag enable row level security;
alter table public.rpg_stat_spieler_tag enable row level security;
alter table public.rpg_stat_ladezeit enable row level security;
revoke all on public.rpg_stat_tag, public.rpg_stat_spieler_tag, public.rpg_stat_ladezeit from public, anon, authenticated;
grant select, insert, update, delete on public.rpg_stat_tag, public.rpg_stat_spieler_tag, public.rpg_stat_ladezeit to service_role;
grant usage on sequence public.rpg_stat_ladezeit_id_seq to service_role;

-- Der Spielserver bucht gebündelt: { tag: [{tag, art, schluessel, anzahl, summe}], spieler: [{tag, pseudo, sekunden, xp: {beruf: n}, geraet}], ladezeit: [{tag, geraet, verbindung, figur, bereit}] }
create or replace function public.rpg_stat_buchen(p jsonb)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare e jsonb;
begin
  for e in select * from jsonb_array_elements(coalesce(p -> 'tag', '[]'::jsonb)) loop
    insert into public.rpg_stat_tag (tag, art, schluessel, anzahl, summe)
      values ((e ->> 'tag')::date, e ->> 'art', coalesce(e ->> 'schluessel', ''), coalesce((e ->> 'anzahl')::bigint, 0), coalesce((e ->> 'summe')::double precision, 0))
      on conflict (tag, art, schluessel) do update set anzahl = rpg_stat_tag.anzahl + excluded.anzahl, summe = rpg_stat_tag.summe + excluded.summe;
  end loop;
  for e in select * from jsonb_array_elements(coalesce(p -> 'spieler', '[]'::jsonb)) loop
    insert into public.rpg_stat_spieler_tag as s (tag, pseudo, sekunden, xp, geraet)
      values ((e ->> 'tag')::date, e ->> 'pseudo', coalesce((e ->> 'sekunden')::integer, 0), coalesce(e -> 'xp', '{}'::jsonb), e ->> 'geraet')
      on conflict (tag, pseudo) do update set sekunden = s.sekunden + excluded.sekunden, geraet = coalesce(excluded.geraet, s.geraet),
        xp = (select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) from (select k, sum(v::numeric) as v from (
          select key as k, value::text as v from jsonb_each(s.xp) union all select key, value::text from jsonb_each(excluded.xp)) a group by k) b);
  end loop;
  insert into public.rpg_stat_ladezeit (tag, geraet, verbindung, figur, bereit)
    select (x ->> 'tag')::date, x ->> 'geraet', (x ->> 'verbindung')::integer, (x ->> 'figur')::integer, (x ->> 'bereit')::integer
    from jsonb_array_elements(coalesce(p -> 'ladezeit', '[]'::jsonb)) x;
  return true;
end;
$$;

-- Rohdaten älter als 30 Tage löschen (der Spielserver ruft das täglich auf). Zurück: gelöschte Zeilen
create or replace function public.rpg_stat_aufraeumen()
returns integer language plpgsql volatile security definer set search_path = public as $$
declare n integer; m integer;
begin
  delete from public.rpg_stat_spieler_tag where tag < current_date - 30; get diagnostics n = row_count;
  delete from public.rpg_stat_ladezeit where tag < current_date - 30; get diagnostics m = row_count;
  return n + m;
end;
$$;

-- Auswertung für die Wache (nur Admins): Zeitraum p_von bis p_bis (einschließlich)
create or replace function public.rpg_stat_auswertung(p_von date, p_bis date)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_von date := least(p_von, p_bis); v_bis date := greatest(p_von, p_bis);
begin
  if not public.rpg_ist_admin() then raise exception 'Nur Admins sehen die Spielerstatistik.'; end if;
  if v_bis - v_von > 400 then raise exception 'Zeitraum höchstens 400 Tage.'; end if;
  return jsonb_build_object('von', v_von, 'bis', v_bis,
    'tage', coalesce((select jsonb_agg(jsonb_build_object('tag', d,
        'konten', coalesce((select sum(anzahl) from public.rpg_stat_tag where tag = d and art = 'aktiv' and schluessel = 'konto'), 0),
        'gaeste', coalesce((select sum(anzahl) from public.rpg_stat_tag where tag = d and art = 'aktiv' and schluessel = 'gast'), 0),
        'neu', (select count(*) from public.rpg_profiles where created_at >= d and created_at < d + 1),
        'spielzeit_median_s', (select percentile_cont(0.5) within group (order by sekunden) from public.rpg_stat_spieler_tag where tag = d)) order by d)
      from generate_series(v_von, v_bis, interval '1 day') g(d0), lateral (select g.d0::date as d) x), '[]'::jsonb),
    'kampf', coalesce((select jsonb_agg(jsonb_build_object('gegner', schluessel, 'siege', siege, 'boss_siege', bsiege, 'boss_dauer_s', case when bsiege > 0 then round((bsumme / bsiege)::numeric, 1) end, 'tode', tode) order by siege + tode desc)
      from (select schluessel, sum(anzahl) filter (where art = 'sieg') as siege, sum(anzahl) filter (where art = 'boss_sieg') as bsiege, sum(summe) filter (where art = 'boss_sieg') as bsumme, sum(anzahl) filter (where art = 'tod') as tode
        from public.rpg_stat_tag where tag between v_von and v_bis and art in ('sieg', 'boss_sieg', 'tod') group by schluessel) k), '[]'::jsonb),
    'quests', coalesce((select jsonb_agg(jsonb_build_object('quest', schluessel, 'abgeschlossen', n) order by n desc)
      from (select schluessel, sum(anzahl) as n from public.rpg_stat_tag where tag between v_von and v_bis and art = 'quest' group by schluessel) q), '[]'::jsonb),
    'berufe', coalesce((select jsonb_agg(jsonb_build_object('beruf', b.schluessel, 'xp', b.xp,
        'xp_je_stunde', (select case when sum(s.sekunden) > 0 then round(sum((s.xp ->> b.schluessel)::numeric) * 3600 / sum(s.sekunden)) end
          from public.rpg_stat_spieler_tag s where s.tag between v_von and v_bis and (s.xp ->> b.schluessel)::numeric > 0)) order by b.xp desc)
      from (select schluessel, sum(summe) as xp from public.rpg_stat_tag where tag between v_von and v_bis and art = 'xp' group by schluessel) b), '[]'::jsonb),
    'ladezeit', coalesce((select jsonb_agg(z order by z ->> 'geraet') from (select jsonb_build_object('geraet', geraet, 'einstiege', count(*),
        'verbindung', jsonb_build_object('p50', percentile_cont(0.5) within group (order by verbindung), 'p90', percentile_cont(0.9) within group (order by verbindung)),
        'figur', jsonb_build_object('p50', percentile_cont(0.5) within group (order by figur), 'p90', percentile_cont(0.9) within group (order by figur)),
        'bereit', jsonb_build_object('p50', percentile_cont(0.5) within group (order by bereit), 'p90', percentile_cont(0.9) within group (order by bereit))) as z
      from public.rpg_stat_ladezeit where tag between v_von and v_bis group by geraet) l), '[]'::jsonb));
end;
$$;
revoke all on function public.rpg_stat_buchen(jsonb), public.rpg_stat_aufraeumen(), public.rpg_stat_auswertung(date, date) from public, anon, authenticated;
grant execute on function public.rpg_stat_buchen(jsonb), public.rpg_stat_aufraeumen() to service_role;
grant execute on function public.rpg_stat_auswertung(date, date) to authenticated;
commit;
