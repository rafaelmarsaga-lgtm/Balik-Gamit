-- 0003: fixes from the ChatGPT RLS review (AI prompt log, record 8).
-- RLS limits which ROWS a user can touch; these limit which COLUMNS/values.

-- 1) Lost report status is staff-controlled. A student may only close their own
--    open report (the "Close report" button); new reports always start as open.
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
        and not (old.status = 'open' and new.status = 'closed') then
    raise exception 'Only SDSD staff can change a report''s status';
  end if;
  return new;
end $$;

drop trigger if exists lost_reports_protect_status on public.lost_reports;
create trigger lost_reports_protect_status
  before insert or update on public.lost_reports
  for each row execute function public.protect_report_status();

-- 2) Users may only mark their own notifications read, not rewrite them.
--    (Staff only insert notifications, which stays allowed.)
revoke update on public.notifications from authenticated;
grant update (read) on public.notifications to authenticated;
