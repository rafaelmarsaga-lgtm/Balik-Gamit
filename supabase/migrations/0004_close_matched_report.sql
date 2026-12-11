-- 0004: let a student close their own report when it is matched, not only when open.
-- 0003 allowed only open -> closed, but My reports also shows the "I found it"
-- button on matched reports, so clicking it there failed. Every other status
-- change (e.g. open -> matched, closed -> open) is still staff-only.
create or replace function public.protect_report_status()
returns trigger
language plpgsql security invoker set search_path = ''
as $$
begin
  -- SQL Editor (no signed-in user) and SDSD staff/admin are not restricted.
  if auth.uid() is null or public.is_staff() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.status := 'open';
  elsif new.status is distinct from old.status
        and not (old.status in ('open', 'matched') and new.status = 'closed') then
    raise exception 'Only SDSD staff can change a report''s status';
  end if;
  return new;
end $$;
