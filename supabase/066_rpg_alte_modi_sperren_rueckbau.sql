-- Rückbau von Migration 066: die drei Funktionen wieder für angemeldete Spieler aufrufbar, Suchpfade wie vorher (keiner). Idempotent.
grant execute on function public.rpg_arena_report(uuid, integer, text, jsonb, integer) to authenticated;
grant execute on function public.rpg_award_xp(uuid) to authenticated;
grant execute on function public.rpg_claim_ending(uuid) to authenticated;
alter function public.rpg_shop_preis() reset search_path;
alter function public.rpg_ranked_rang(integer) reset search_path;
alter function public.rpg_hero_preis() reset search_path;
alter function public.rpg_token_preis() reset search_path;
alter function public.rpg_woche_preis() reset search_path;
alter function public.rpg_ende_heldenchance(boolean) reset search_path;
alter function public.rpg_arena_strafdauer() reset search_path;
alter function public.rpg_arena_verstoss_fenster() reset search_path;
alter function public.rpg_arena_verstoss_max() reset search_path;
alter function public.rpg_referral_max() reset search_path;
alter function public.rpg_referral_frist() reset search_path;
