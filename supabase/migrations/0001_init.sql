-- BalikGamit: initial schema, row level security, triggers and storage.
-- Run once in Supabase → SQL Editor (or `supabase db push`).

-- ───────────────────────── Types ─────────────────────────
create type public.app_role as enum ('user', 'guard', 'staff', 'admin');
create type public.item_location as enum ('guard_house', 'sdsd');
create type public.item_status as enum (
  'held_at_guard', 'sent_to_sdsd', 'held_at_sdsd', 'matched', 'released', 'disposed'
);
create type public.report_status as enum ('open', 'matched', 'resolved', 'closed');
create type public.match_decision as enum ('pending', 'confirmed', 'rejected');

-- ───────────────────────── Tables ─────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role public.app_role not null default 'user',
  student_number text unique,
  department text,
  created_at timestamptz not null default now()
);

create table public.categories (
  id serial primary key,
  name text not null unique,
  -- sensitive: never sent to the AI; staff write the public summary by hand
  sensitive boolean not null default false,
  -- is_school_id: rule-based auto-notify by student number, never public
  is_school_id boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.settings (
  id int primary key default 1 check (id = 1),
  holding_days int not null default 90 check (holding_days between 7 and 730),
  updated_at timestamptz not null default now()
);

create sequence public.found_item_code_seq start 100;

create table public.found_items (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('F-' || nextval('public.found_item_code_seq')),
  category_id int not null references public.categories (id),
  description text not null,                 -- private, staff only
  color text,
  brand text,
  features text[] not null default '{}',
  public_summary text,                        -- shown on the board once approved
  summary_approved boolean not null default false,
  ai_tagged boolean not null default false,
  verification_details text,                  -- hidden details claimants must describe
  place_found text not null,
  found_at timestamptz not null default now(),
  finder_name text,
  finder_contact text,
  finder_course text,
  location public.item_location not null,
  status public.item_status not null,
  photo_path text,
  student_number text,                        -- school IDs only
  owner_id uuid references public.profiles (id) on delete set null,
  logged_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.found_items (category_id, found_at);
create index on public.found_items (status);
create index on public.found_items (student_number);

create table public.lost_reports (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  category_id int not null references public.categories (id),
  color text,
  brand text,
  description text not null,
  place_lost text not null,
  lost_on date not null,
  photo_path text,
  tags jsonb,
  status public.report_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.lost_reports (owner_id);
create index on public.lost_reports (category_id, lost_on);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  lost_report_id uuid not null references public.lost_reports (id) on delete cascade,
  found_item_id uuid not null references public.found_items (id) on delete cascade,
  source text not null check (source in ('ai', 'rule')),
  confidence text check (confidence in ('high', 'medium', 'low')),
  reason text,
  rank int,
  decision public.match_decision not null default 'pending',
  decided_by uuid references public.profiles (id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  unique (lost_report_id, found_item_id)
);

create table public.claims (
  id uuid primary key default gen_random_uuid(),
  found_item_id uuid not null unique references public.found_items (id) on delete cascade,
  claimant_id uuid not null references public.profiles (id),
  verification_answers text not null,
  answers_matched boolean not null,
  id_checked boolean not null,
  proof_notes text,
  released_by uuid not null references public.profiles (id),
  released_at timestamptz not null default now()
);

create table public.status_history (
  id bigint generated always as identity primary key,
  found_item_id uuid not null references public.found_items (id) on delete cascade,
  from_status public.item_status,
  to_status public.item_status not null,
  changed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.status_history (found_item_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  body text not null,
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.notifications (user_id, created_at desc);

-- ───────────────────────── Helper functions ─────────────────────────
create or replace function public.my_role()
returns public.app_role
language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.is_staff()
returns boolean
language sql stable security definer set search_path = public
as $$ select coalesce(public.my_role() in ('staff', 'admin'), false) $$;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$ select coalesce(public.my_role() = 'admin', false) $$;

-- New sign-ups get a profile with the default "user" role.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email,
          coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Only an admin may change anyone's role (blocks self-promotion).
-- auth.uid() is null only for trusted direct database access (the Supabase SQL
-- Editor), which is how the very first admin is created.
create or replace function public.guard_role_change()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'Only an admin can change roles';
  end if;
  if new.email is distinct from old.email then
    raise exception 'Email cannot be changed here';
  end if;
  return new;
end $$;

create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function public.guard_role_change();

-- updated_at bookkeeping
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger found_items_touch before update on public.found_items
  for each row execute function public.touch_updated_at();
create trigger lost_reports_touch before update on public.lost_reports
  for each row execute function public.touch_updated_at();

-- Every status change is written to status_history by the database itself.
create or replace function public.log_status_change()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.status_history (found_item_id, from_status, to_status, changed_by)
    values (new.id, case when tg_op = 'UPDATE' then old.status end, new.status, auth.uid());
  end if;
  return new;
end $$;

create trigger found_items_status_log
  after insert or update of status on public.found_items
  for each row execute function public.log_status_change();

-- Module 2: school ID auto-notify (rule-based, no AI).
-- When a school ID is logged with a student number, find that student's
-- account and send an in-app notification.
create or replace function public.notify_school_id_owner()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_is_id boolean;
  v_owner uuid;
  v_where text;
begin
  select is_school_id into v_is_id from public.categories where id = new.category_id;
  if not coalesce(v_is_id, false) or new.student_number is null or new.student_number = '' then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.student_number is not distinct from old.student_number then
    return new;
  end if;

  select id into v_owner from public.profiles where student_number = new.student_number;
  if v_owner is null then
    return new;
  end if;

  update public.found_items set owner_id = v_owner where id = new.id;
  v_where := case new.location when 'guard_house' then 'the guard house' else 'the SDSD (OSDS) Office' end;
  insert into public.notifications (user_id, title, body, link)
  values (v_owner,
          'Your school ID was found',
          'A school ID with your student number was turned in. It is at ' || v_where ||
          '. Bring another valid ID to claim it. (Ang imong ID nakit-an.)',
          '/my-reports');
  return new;
end $$;

create trigger found_items_notify_id
  after insert or update of student_number on public.found_items
  for each row execute function public.notify_school_id_owner();

-- If a student adds their student number later, tell them about IDs already waiting.
create or replace function public.notify_waiting_ids()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare r record;
begin
  if new.student_number is null or new.student_number is not distinct from old.student_number then
    return new;
  end if;
  for r in
    select f.id, f.location from public.found_items f
    join public.categories c on c.id = f.category_id
    where c.is_school_id and f.student_number = new.student_number
      and f.status not in ('released', 'disposed') and f.owner_id is null
  loop
    update public.found_items set owner_id = new.id where id = r.id;
    insert into public.notifications (user_id, title, body, link)
    values (new.id, 'Your school ID is waiting',
            'A school ID with your student number is at ' ||
            case r.location when 'guard_house' then 'the guard house' else 'the SDSD (OSDS) Office' end || '.',
            '/my-reports');
  end loop;
  return new;
end $$;

create trigger profiles_notify_waiting_ids
  after update of student_number on public.profiles
  for each row execute function public.notify_waiting_ids();

-- ───────────────────────── Public board (safe view) ─────────────────────────
-- Exposes only approved, non-identifying fields. School IDs are never listed.
create view public.public_board
with (security_barrier = true)
as
select f.id, f.code, c.name as category, f.color, f.place_found,
       f.found_at::date as found_on, f.public_summary, f.status, f.location
from public.found_items f
join public.categories c on c.id = f.category_id
where f.summary_approved
  and not c.is_school_id
  and f.status in ('held_at_guard', 'sent_to_sdsd', 'held_at_sdsd', 'matched');

grant select on public.public_board to anon, authenticated;

-- ───────────────────────── Row level security ─────────────────────────
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.settings enable row level security;
alter table public.found_items enable row level security;
alter table public.lost_reports enable row level security;
alter table public.matches enable row level security;
alter table public.claims enable row level security;
alter table public.status_history enable row level security;
alter table public.notifications enable row level security;

-- profiles
create policy "profiles: read own or staff reads all" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_staff());
create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles: admin updates all" on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- categories
create policy "categories: anyone reads" on public.categories
  for select to anon, authenticated using (true);
create policy "categories: admin writes" on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- settings
create policy "settings: signed-in reads" on public.settings
  for select to authenticated using (true);
create policy "settings: admin updates" on public.settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- found_items
create policy "found: staff full access" on public.found_items
  for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "found: guard logs at the guard house" on public.found_items
  for insert to authenticated
  with check (public.my_role() = 'guard' and logged_by = auth.uid()
              and location = 'guard_house' and status = 'held_at_guard');
create policy "found: guard reads own logs" on public.found_items
  for select to authenticated using (public.my_role() = 'guard' and logged_by = auth.uid());
create policy "found: guard hands over own logs" on public.found_items
  for update to authenticated
  using (public.my_role() = 'guard' and logged_by = auth.uid() and status = 'held_at_guard')
  with check (logged_by = auth.uid() and status in ('held_at_guard', 'sent_to_sdsd'));

-- lost_reports
create policy "lost: owner full access" on public.lost_reports
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "lost: staff reads" on public.lost_reports
  for select to authenticated using (public.is_staff());
create policy "lost: staff updates" on public.lost_reports
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

-- matches
create policy "matches: staff full access" on public.matches
  for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "matches: owner sees confirmed" on public.matches
  for select to authenticated using (
    decision = 'confirmed' and exists (
      select 1 from public.lost_reports l where l.id = lost_report_id and l.owner_id = auth.uid()));

-- claims
create policy "claims: staff full access" on public.claims
  for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "claims: claimant reads own" on public.claims
  for select to authenticated using (claimant_id = auth.uid());

-- status_history (written only by the trigger)
create policy "history: staff reads" on public.status_history
  for select to authenticated using (public.is_staff());

-- notifications
create policy "notifications: owner reads" on public.notifications
  for select to authenticated using (user_id = auth.uid());
create policy "notifications: owner marks read" on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "notifications: owner deletes" on public.notifications
  for delete to authenticated using (user_id = auth.uid());
create policy "notifications: staff sends" on public.notifications
  for insert to authenticated with check (public.is_staff());

-- ───────────────────────── Storage (private photo bucket) ─────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('item-photos', 'item-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Files live under "<uploader uuid>/<file>".
create policy "photos: upload to own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'item-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos: read own or staff reads all" on storage.objects
  for select to authenticated
  using (bucket_id = 'item-photos'
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff()));
create policy "photos: delete own or staff" on storage.objects
  for delete to authenticated
  using (bucket_id = 'item-photos'
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff()));
