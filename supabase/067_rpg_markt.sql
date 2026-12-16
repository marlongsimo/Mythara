-- Migration 067 – Handelskontor (Großmarkt): Kauf- und Verkaufsaufträge zwischen Spielern (Konzept doku/konzepte/handelskontor.md, Entscheidungen des Nutzers 30.11. und 16.12.2026)
-- Ein Markt für alle Kontore (Sandwaage in den Glutsanden, südlich von Steinhag …); je Welt getrennt (Riftmere 1 / Admin-Welt: Spalte welt).
-- Regeln: keine Gebühr; 6 offene Aufträge je Spieler und Welt; Ware bzw. Splitter hält der Server beim Einstellen zurück (aus dem Inventar, das er selbst führt);
-- Abgleich zum Preis des älteren Auftrags, Teilerfüllung möglich; was jemand bekommt (Ware, Erlös, Rückgabe), liegt in seiner Ablage, bis er es im Kontor abholt;
-- Meldungen für die Beteiligten (sofort im Chat, wer nicht da ist, beim nächsten Login); anonym (das Buch zeigt nur Preise und Mengen).
-- Nur der Server (service_role) liest und schreibt; Spieler haben keinen Zugriff (RLS an, keine Policies, keine Rechte).
-- Idempotent. Rückbau: 067_rpg_markt_rueckbau.sql. Test: tests/067_rpg_markt_test.sql.

create table if not exists public.rpg_markt_auftraege (
  id bigserial primary key,
  user_id uuid not null,
  welt text not null default 'r1',
  art text not null check (art in ('kauf', 'verkauf')),
  g text not null check (length(g) between 1 and 80),
  menge integer not null check (menge > 0),
  rest integer not null check (rest >= 0),
  preis integer not null check (preis > 0),
  status text not null default 'offen' check (status in ('offen', 'fertig', 'zurueck')),
  erstellt timestamptz not null default now()
);
create index if not exists rpg_markt_auftraege_buch on public.rpg_markt_auftraege (welt, g, art, preis) where status = 'offen';
create index if not exists rpg_markt_auftraege_user on public.rpg_markt_auftraege (user_id, welt) where status = 'offen';

create table if not exists public.rpg_markt_ablage (
  user_id uuid not null,
  welt text not null default 'r1',
  g text not null,
  n bigint not null check (n >= 0),
  primary key (user_id, welt, g)
);

create table if not exists public.rpg_markt_verlauf (
  id bigserial primary key,
  welt text not null,
  g text not null,
  preis integer not null,
  menge integer not null,
  zeit timestamptz not null default now()
);
create index if not exists rpg_markt_verlauf_g on public.rpg_markt_verlauf (welt, g, zeit desc);

create table if not exists public.rpg_markt_meldungen (
  id bigserial primary key,
  user_id uuid not null,
  welt text not null,
  art text not null,
  g text not null,
  menge integer not null,
  preis integer not null,
  zeit timestamptz not null default now()
);
create index if not exists rpg_markt_meldungen_user on public.rpg_markt_meldungen (user_id, welt);

alter table public.rpg_markt_auftraege enable row level security;
alter table public.rpg_markt_ablage enable row level security;
alter table public.rpg_markt_verlauf enable row level security;
alter table public.rpg_markt_meldungen enable row level security;
revoke all on public.rpg_markt_auftraege, public.rpg_markt_ablage, public.rpg_markt_verlauf, public.rpg_markt_meldungen from public, anon, authenticated;
grant select, insert, update, delete on public.rpg_markt_auftraege, public.rpg_markt_ablage, public.rpg_markt_verlauf, public.rpg_markt_meldungen to service_role;
grant usage on sequence public.rpg_markt_auftraege_id_seq, public.rpg_markt_verlauf_id_seq, public.rpg_markt_meldungen_id_seq to service_role;

create or replace function public.rpg_markt_plaetze() returns integer language sql immutable set search_path = pg_catalog, public as $$ select 6 $$;

-- Ablage: n Stück von g dazulegen (intern)
create or replace function public.rpg_markt_ablegen(p_user uuid, p_welt text, p_g text, p_n bigint) returns void language sql set search_path = pg_catalog, public as $$
  insert into public.rpg_markt_ablage (user_id, welt, g, n) select p_user, p_welt, p_g, p_n where p_n > 0
  on conflict (user_id, welt, g) do update set n = public.rpg_markt_ablage.n + excluded.n;
$$;

-- Einstellen: der Server hat Ware (verkauf: p_menge Stück) bzw. Splitter (kauf: p_menge × p_preis) schon aus dem Inventar genommen.
-- Zurück: { ok, id, gehandelt: [{ an, art, menge, preis }], beteiligt: [uuid …] } oder { ok:false, fehler }
create or replace function public.rpg_markt_einstellen(p_user uuid, p_welt text, p_art text, p_g text, p_menge integer, p_preis integer) returns jsonb
language plpgsql set search_path = pg_catalog, public as $$
declare a public.rpg_markt_auftraege; o public.rpg_markt_auftraege; k integer; gehandelt jsonb := '[]'::jsonb; beteiligt uuid[] := array[p_user];
begin
  if p_art not in ('kauf', 'verkauf') or p_menge is null or p_menge < 1 or p_preis is null or p_preis < 1 or p_g is null or p_g = '' then
    return jsonb_build_object('ok', false, 'fehler', 'ungueltig'); end if;
  perform pg_advisory_xact_lock(hashtext('rpg_markt:' || p_welt || ':' || p_g)); /* ein Gegenstand je Welt wird nacheinander abgeglichen */
  if (select count(*) from public.rpg_markt_auftraege where user_id = p_user and welt = p_welt and status = 'offen') >= public.rpg_markt_plaetze() then
    return jsonb_build_object('ok', false, 'fehler', 'plaetze'); end if;
  insert into public.rpg_markt_auftraege (user_id, welt, art, g, menge, rest, preis) values (p_user, p_welt, p_art, p_g, p_menge, p_menge, p_preis) returning * into a;
  for o in select * from public.rpg_markt_auftraege
      where welt = p_welt and g = p_g and status = 'offen' and user_id <> p_user
        and art = case when p_art = 'kauf' then 'verkauf' else 'kauf' end
        and case when p_art = 'kauf' then preis <= p_preis else preis >= p_preis end
      order by case when p_art = 'kauf' then preis else -preis end, erstellt, id
      for update loop
    exit when a.rest <= 0;
    k := least(a.rest, o.rest);
    /* Preis des älteren Auftrags (o) */
    if p_art = 'kauf' then
      perform public.rpg_markt_ablegen(p_user, p_welt, p_g, k);                                  /* Käufer: Ware */
      perform public.rpg_markt_ablegen(p_user, p_welt, 'splitter', (p_preis - o.preis)::bigint * k); /* Käufer: zu viel Zurückgehaltenes */
      perform public.rpg_markt_ablegen(o.user_id, p_welt, 'splitter', o.preis::bigint * k);      /* Verkäufer: Erlös */
    else
      perform public.rpg_markt_ablegen(o.user_id, p_welt, p_g, k);                               /* Käufer: Ware (sein Preis ist der Handelspreis) */
      perform public.rpg_markt_ablegen(p_user, p_welt, 'splitter', o.preis::bigint * k);         /* Verkäufer: Erlös */
    end if;
    update public.rpg_markt_auftraege set rest = rest - k, status = case when rest - k = 0 then 'fertig' else status end where id = o.id;
    a.rest := a.rest - k;
    insert into public.rpg_markt_verlauf (welt, g, preis, menge) values (p_welt, p_g, o.preis, k);
    insert into public.rpg_markt_meldungen (user_id, welt, art, g, menge, preis) values
      (p_user, p_welt, p_art, p_g, k, o.preis), (o.user_id, p_welt, o.art, p_g, k, o.preis);
    gehandelt := gehandelt || jsonb_build_object('art', p_art, 'menge', k, 'preis', o.preis);
    if not o.user_id = any(beteiligt) then beteiligt := beteiligt || o.user_id; end if;
  end loop;
  update public.rpg_markt_auftraege set rest = a.rest, status = case when a.rest = 0 then 'fertig' else 'offen' end where id = a.id;
  return jsonb_build_object('ok', true, 'id', a.id, 'rest', a.rest, 'gehandelt', gehandelt, 'beteiligt', to_jsonb(beteiligt));
end $$;

-- Zurückziehen: der Rest geht in die Ablage (Ware bzw. Splitter)
create or replace function public.rpg_markt_zurueckziehen(p_user uuid, p_welt text, p_id bigint) returns jsonb language plpgsql set search_path = pg_catalog, public as $$
declare a public.rpg_markt_auftraege;
begin
  select * into a from public.rpg_markt_auftraege where id = p_id and user_id = p_user and welt = p_welt and status = 'offen' for update;
  if not found then return jsonb_build_object('ok', false, 'fehler', 'unbekannt'); end if;
  perform pg_advisory_xact_lock(hashtext('rpg_markt:' || p_welt || ':' || a.g));
  update public.rpg_markt_auftraege set status = 'zurueck' where id = a.id;
  if a.art = 'verkauf' then perform public.rpg_markt_ablegen(p_user, p_welt, a.g, a.rest);
  else perform public.rpg_markt_ablegen(p_user, p_welt, 'splitter', a.rest::bigint * a.preis); end if;
  return jsonb_build_object('ok', true, 'art', a.art, 'g', a.g, 'rest', a.rest, 'preis', a.preis);
end $$;

-- Abholen: höchstens p_n Stück von g aus der Ablage nehmen (der Server legt sie in Rucksack oder Bank). Zurück: wie viele genommen wurden
create or replace function public.rpg_markt_abholen(p_user uuid, p_welt text, p_g text, p_n bigint) returns bigint language plpgsql set search_path = pg_catalog, public as $$
declare hat bigint; k bigint;
begin
  select n into hat from public.rpg_markt_ablage where user_id = p_user and welt = p_welt and g = p_g for update;
  if not found or p_n is null or p_n < 1 then return 0; end if;
  k := least(hat, p_n);
  if hat - k <= 0 then delete from public.rpg_markt_ablage where user_id = p_user and welt = p_welt and g = p_g;
  else update public.rpg_markt_ablage set n = n - k where user_id = p_user and welt = p_welt and g = p_g; end if;
  return k;
end $$;

-- Stand eines Spielers: seine offenen Aufträge und seine Ablage
create or replace function public.rpg_markt_stand(p_user uuid, p_welt text) returns jsonb language sql stable set search_path = pg_catalog, public as $$
  select jsonb_build_object(
    'auftraege', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'art', art, 'g', g, 'menge', menge, 'rest', rest, 'preis', preis) order by erstellt, id)
      from public.rpg_markt_auftraege where user_id = p_user and welt = p_welt and status = 'offen'), '[]'::jsonb),
    'ablage', coalesce((select jsonb_agg(jsonb_build_object('g', g, 'n', n) order by g) from public.rpg_markt_ablage where user_id = p_user and welt = p_welt and n > 0), '[]'::jsonb));
$$;

-- Buch eines Gegenstands (anonym): Mengen je Preis, Richtpreis und Verlauf der letzten Verkäufe
create or replace function public.rpg_markt_buch(p_welt text, p_g text) returns jsonb language sql stable set search_path = pg_catalog, public as $$
  select jsonb_build_object(
    'verkauf', coalesce((select jsonb_agg(jsonb_build_object('preis', preis, 'menge', m) order by preis) from (select preis, sum(rest) m from public.rpg_markt_auftraege
      where welt = p_welt and g = p_g and art = 'verkauf' and status = 'offen' group by preis order by preis limit 10) v), '[]'::jsonb),
    'kauf', coalesce((select jsonb_agg(jsonb_build_object('preis', preis, 'menge', m) order by preis desc) from (select preis, sum(rest) m from public.rpg_markt_auftraege
      where welt = p_welt and g = p_g and art = 'kauf' and status = 'offen' group by preis order by preis desc limit 10) k), '[]'::jsonb),
    'richtpreis', (select round(sum(preis::numeric * menge) / nullif(sum(menge), 0)) from (select preis, menge from public.rpg_markt_verlauf where welt = p_welt and g = p_g order by zeit desc, id desc limit 20) r),
    'verlauf', coalesce((select jsonb_agg(jsonb_build_object('preis', preis, 'menge', menge, 'zeit', zeit) order by zeit, id) from (select * from public.rpg_markt_verlauf where welt = p_welt and g = p_g order by zeit desc, id desc limit 30) l), '[]'::jsonb));
$$;

-- Meldungen eines Spielers abholen (und löschen): beim Login und gleich nach einem Handel
create or replace function public.rpg_markt_meldungen_holen(p_user uuid, p_welt text) returns jsonb language sql set search_path = pg_catalog, public as $$
  with weg as (delete from public.rpg_markt_meldungen where user_id = p_user and welt = p_welt returning art, g, menge, preis, zeit, id)
  select coalesce(jsonb_agg(jsonb_build_object('art', art, 'g', g, 'menge', menge, 'preis', preis, 'zeit', zeit) order by zeit, id), '[]'::jsonb) from weg;
$$;

revoke execute on function public.rpg_markt_plaetze(), public.rpg_markt_ablegen(uuid, text, text, bigint), public.rpg_markt_einstellen(uuid, text, text, text, integer, integer),
  public.rpg_markt_zurueckziehen(uuid, text, bigint), public.rpg_markt_abholen(uuid, text, text, bigint), public.rpg_markt_stand(uuid, text),
  public.rpg_markt_buch(text, text), public.rpg_markt_meldungen_holen(uuid, text) from public, anon, authenticated;
grant execute on function public.rpg_markt_plaetze(), public.rpg_markt_ablegen(uuid, text, text, bigint), public.rpg_markt_einstellen(uuid, text, text, text, integer, integer),
  public.rpg_markt_zurueckziehen(uuid, text, bigint), public.rpg_markt_abholen(uuid, text, text, bigint), public.rpg_markt_stand(uuid, text),
  public.rpg_markt_buch(text, text), public.rpg_markt_meldungen_holen(uuid, text) to service_role;
