-- PROPOSED, NOT APPLIED. See docs/RLS_AUTO_ENABLE_ANALYSIS_2026-12-10.md.
-- Kept outside supabase/migrations on purpose so no deploy picks it up.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public;
    revoke execute on function public.rls_auto_enable() from anon;
    revoke execute on function public.rls_auto_enable() from authenticated;
  end if;
end $$;

-- Rollback (only if something depends on the old grants):
-- grant execute on function public.rls_auto_enable() to anon, authenticated;
