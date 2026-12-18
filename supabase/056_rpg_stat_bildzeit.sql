-- MYTHARA · RPG · Migration 056: Bildzeiten messen (Auftrag des Nutzers 02.12., Leitstelle) – zur Spielerstatistik (#217, Migration 055).
-- Je Sitzung (ein Seitenaufruf) meldet der Browser alle 2 Minuten und beim Verlassen, wie flüssig das Spiel lief. Keine Konto-Kennung, kein Pseudonym:
-- die Sitzungskennung würfelt der Browser je Seitenaufruf (16 Hex-Zeichen) – sie verbindet nur die Meldungen derselben Sitzung.
--  rpg_stat_bildzeit  je Meldung: Gerät (handy/tablet/rechner), Geräteklasse (iphone, ipad, android, desktop, andere), Grafik-Renderer (Text der Grafikkarte, falls
--                     der Browser ihn nennt), Bildschirm (CSS-Pixel) und Pixelverhältnis, Anzahl Bilder, mittlere FPS, p95-Bildzeit, Bilder über 33 ms und über 100 ms,
--                     längster Hänger und die drei Orte (Region bzw. Chunk) mit den meisten Rucklern. Wird nach 30 Tagen gelöscht.
-- Schreiben nur der Spielserver (service_role, rpg_stat_bildzeit_buchen). Lesen nur Admins, nur zusammengefasst (rpg_stat_bildzeit_auswertung, JSON für die Wache).
begin;
create table if not exists public.rpg_stat_bildzeit (
  id bigserial primary key, tag date not null, sitzung text not null check (sitzung ~ '^[0-9a-f]{16}$'),
  geraet text not null check (geraet in ('handy', 'tablet', 'rechner')), klasse text not null check (klasse in ('iphone', 'ipad', 'android', 'desktop', 'andere')),
  gpu text check (gpu is null or length(gpu) <= 120), breite integer check (breite between 0 and 20000), hoehe integer check (hoehe between 0 and 20000),
  dpr real check (dpr between 0 and 10), bilder integer not null check (bilder between 0 and 1000000), fps real check (fps between 0 and 1000),
  p95_ms real check (p95_ms between 0 and 600000), ueber33 integer not null default 0 check (ueber33 >= 0), ueber100 integer not null default 0 check (ueber100 >= 0),
  haenger_ms integer check (haenger_ms between 0 and 600000),
  orte jsonb not null default '[]'::jsonb check (jsonb_typeof(orte) = 'array' and jsonb_array_length(orte) <= 3)
);
create index if not exists rpg_stat_bildzeit_tag on public.rpg_stat_bildzeit (tag);
alter table public.rpg_stat_bildzeit enable row level security;
revoke all on public.rpg_stat_bildzeit from public, anon, authenticated;
grant select, insert, delete on public.rpg_stat_bildzeit to service_role;
grant usage on sequence public.rpg_stat_bildzeit_id_seq to service_role;

-- Der Spielserver bucht gebündelt: [{tag, sitzung, geraet, klasse, gpu, breite, hoehe, dpr, bilder, fps, p95_ms, ueber33, ueber100, haenger_ms, orte: [{ort, ruckler}]}]
-- und löscht dabei Meldungen älter als 30 Tage. Zurück: Anzahl eingetragener Zeilen.
create or replace function public.rpg_stat_bildzeit_buchen(p jsonb)
returns integer language plpgsql volatile security definer set search_path = public as $$
declare n integer;
begin
  insert into public.rpg_stat_bildzeit (tag, sitzung, geraet, klasse, gpu, breite, hoehe, dpr, bilder, fps, p95_ms, ueber33, ueber100, haenger_ms, orte)
    select (x ->> 'tag')::date, x ->> 'sitzung', x ->> 'geraet', x ->> 'klasse', left(x ->> 'gpu', 120), (x ->> 'breite')::integer, (x ->> 'hoehe')::integer, (x ->> 'dpr')::real,
      coalesce((x ->> 'bilder')::integer, 0), (x ->> 'fps')::real, (x ->> 'p95_ms')::real, coalesce((x ->> 'ueber33')::integer, 0), coalesce((x ->> 'ueber100')::integer, 0),
      (x ->> 'haenger_ms')::integer, coalesce(x -> 'orte', '[]'::jsonb)
    from jsonb_array_elements(coalesce(p, '[]'::jsonb)) x;
  get diagnostics n = row_count;
  delete from public.rpg_stat_bildzeit where tag < current_date - 30;
  return n;
end;
$$;

-- Auswertung für die Wache (nur Admins, nur zusammengefasst): je Gerät und Geräteklasse Sitzungen, mittlere FPS (nach Bildern gewichtet), p95 (Median der Meldungen),
-- Anteil Bilder über 33 ms und über 100 ms, längster Hänger; die häufigsten Grafik-Renderer; die Orte mit den meisten Rucklern.
create or replace function public.rpg_stat_bildzeit_auswertung(p_von date, p_bis date)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_von date := least(p_von, p_bis); v_bis date := greatest(p_von, p_bis);
begin
  if not public.rpg_ist_admin() then raise exception 'Nur Admins sehen die Bildzeiten.'; end if;
  if v_bis - v_von > 400 then raise exception 'Zeitraum höchstens 400 Tage.'; end if;
  return jsonb_build_object('von', v_von, 'bis', v_bis,
    'geraete', coalesce((select jsonb_agg(g order by g ->> 'geraet', g ->> 'klasse') from (select jsonb_build_object('geraet', geraet, 'klasse', klasse,
        'sitzungen', count(distinct sitzung), 'bilder', sum(bilder),
        'fps', round((sum(fps * bilder) / nullif(sum(bilder) filter (where fps is not null), 0))::numeric, 1),
        'p95_ms', round(percentile_cont(0.5) within group (order by p95_ms)::numeric, 1),
        'anteil_ueber33', round((sum(ueber33)::numeric / nullif(sum(bilder), 0)) * 100, 2), 'anteil_ueber100', round((sum(ueber100)::numeric / nullif(sum(bilder), 0)) * 100, 2),
        'haenger_max_ms', max(haenger_ms)) as g
      from public.rpg_stat_bildzeit where tag between v_von and v_bis group by geraet, klasse) a), '[]'::jsonb),
    'gpu', coalesce((select jsonb_agg(jsonb_build_object('gpu', gpu, 'sitzungen', s, 'fps', fps) order by s desc) from (
        select coalesce(gpu, '(unbekannt)') as gpu, count(distinct sitzung) as s, round((sum(fps * bilder) / nullif(sum(bilder) filter (where fps is not null), 0))::numeric, 1) as fps
        from public.rpg_stat_bildzeit where tag between v_von and v_bis group by 1 order by 2 desc limit 15) r), '[]'::jsonb),
    'orte', coalesce((select jsonb_agg(jsonb_build_object('ort', ort, 'ruckler', n, 'sitzungen', s) order by n desc) from (
        select o ->> 'ort' as ort, sum((o ->> 'ruckler')::integer) as n, count(distinct b.sitzung) as s
        from public.rpg_stat_bildzeit b, jsonb_array_elements(b.orte) o where b.tag between v_von and v_bis and o ->> 'ort' is not null group by 1 order by 2 desc limit 15) w), '[]'::jsonb));
end;
$$;
revoke all on function public.rpg_stat_bildzeit_buchen(jsonb), public.rpg_stat_bildzeit_auswertung(date, date) from public, anon, authenticated;
grant execute on function public.rpg_stat_bildzeit_buchen(jsonb) to service_role;
grant execute on function public.rpg_stat_bildzeit_auswertung(date, date) to authenticated;
commit;
