-- Creator: the classroom's owner, above admins. A new enum value can't be used in the
-- transaction that adds it, so the rules that use it are in the next migration.
-- Placed first so the enum (and the generated Constants array) stay in rank order.

alter type public.classroom_role add value 'creator' before 'admin';
