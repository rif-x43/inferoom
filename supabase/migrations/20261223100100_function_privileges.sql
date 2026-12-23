-- Function privileges, made systematic. Each RPC already revokes EXECUTE from public and
-- anon in its own migration; this re-applies that to every function in public, so the
-- hosted database matches even if a grant drifted, and changes the default so functions
-- added later start closed to anon until a migration grants them on purpose.
--
-- The one exception is preview_invite(text): the /join/:code link preview calls it with
-- the anon key. Grants to authenticated are left exactly as each migration set them.

do $$
declare
  v_fn regprocedure;
begin
  for v_fn in
    select p.oid::regprocedure
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.prokind in ('f', 'p')
      and p.oid <> 'public.preview_invite(text)'::regprocedure
      -- Functions that belong to an extension are managed by the extension.
      and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
  loop
    execute format('revoke execute on function %s from public, anon', v_fn);
  end loop;
end $$;

-- Applies to functions created later by the role running migrations. Two statements:
-- EXECUTE for PUBLIC is a built-in global default, which a per-schema rule can't remove,
-- while Supabase grants anon through a per-schema rule on public.
alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from anon;
