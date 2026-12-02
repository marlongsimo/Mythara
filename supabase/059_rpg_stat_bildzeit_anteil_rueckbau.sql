-- MYTHARA · RPG · Rückbau Migration 059: die Auswertung der Bildzeiten wieder wie in 056 (ohne Bilder und Anteil je Ort). Daten bleiben.
begin;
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
revoke all on function public.rpg_stat_bildzeit_auswertung(date, date) from public, anon, authenticated;
grant execute on function public.rpg_stat_bildzeit_auswertung(date, date) to authenticated;
commit;
