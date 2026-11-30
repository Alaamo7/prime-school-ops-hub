-- Reference only. Lovable owns database schema changes for this repository; do not apply directly.
begin;
create extension if not exists pgcrypto;

create table if not exists public.departments (
  id text primary key, school_id uuid not null, name_en text not null, name_ar text not null,
  created_at timestamptz not null default now(), unique (school_id, id)
);
create table if not exists public.locations (
  id text primary key, school_id uuid not null, name_en text not null, name_ar text not null,
  created_at timestamptz not null default now(), unique (school_id, id)
);
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade, school_id uuid not null,
  full_name text not null, email text not null, role text not null default 'requester'
    check (role in ('admin','supervisor','technician','requester')),
  department_id text references public.departments(id) on delete set null,
  job_title_en text not null default '', job_title_ar text not null default '', active boolean not null default true,
  created_at timestamptz not null default now(), unique (school_id, id)
);
create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(), school_id uuid not null, tag text not null, name text not null,
  category text not null, brand text not null, model text not null, serial_number text not null,
  department_id text not null references public.departments(id), location_id text not null references public.locations(id),
  assigned_user_id uuid references public.profiles(id) on delete set null,
  status text not null check (status in ('in_use','in_stock','in_repair','retired')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (school_id, tag), unique (school_id, id)
);
create table if not exists public.tickets (
  id text primary key default ('TCK-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,12))), school_id uuid not null,
  subject text not null check (char_length(subject) between 5 and 120), description text not null check (char_length(description) between 10 and 2000),
  requester_id uuid not null references public.profiles(id), department_id text not null references public.departments(id),
  location_id text not null references public.locations(id), category text not null,
  priority text not null check (priority in ('low','medium','high','critical')),
  status text not null default 'open' check (status in ('open','in_progress','on_hold','resolved','closed')),
  assignee_id uuid references public.profiles(id) on delete set null, asset_id uuid references public.assets(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), due_at timestamptz not null,
  resolved_at timestamptz, unique (school_id, id)
);
create table if not exists public.ticket_comments (
  id uuid primary key default gen_random_uuid(), ticket_id text not null references public.tickets(id) on delete cascade,
  author_id uuid not null references public.profiles(id), body text not null check (char_length(body) between 1 and 10000),
  internal boolean not null default false, created_at timestamptz not null default now()
);
create table if not exists public.ticket_history (
  id uuid primary key default gen_random_uuid(), ticket_id text not null references public.tickets(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null, event_type text not null,
  changes jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);

create index if not exists tickets_school_created_idx on public.tickets (school_id, created_at desc);
create index if not exists tickets_school_status_priority_idx on public.tickets (school_id, status, priority);
create index if not exists tickets_requester_created_idx on public.tickets (requester_id, created_at desc);
create index if not exists tickets_assignee_status_idx on public.tickets (assignee_id, status);
create index if not exists assets_school_department_idx on public.assets (school_id, department_id);
create index if not exists comments_ticket_created_idx on public.ticket_comments (ticket_id, created_at);
create index if not exists history_ticket_created_idx on public.ticket_history (ticket_id, created_at desc);

create or replace function public.current_role() returns text language sql stable security definer set search_path = '' as $$
  select p.role from public.profiles p where p.id = (select auth.uid()) and p.active
$$;
create or replace function public.current_school_id() returns uuid language sql stable security definer set search_path = '' as $$
  select p.school_id from public.profiles p where p.id = (select auth.uid()) and p.active
$$;
create or replace function public.can_view_ticket(target_ticket text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.tickets t where t.id=target_ticket and t.school_id=public.current_school_id()
    and (public.current_role() in ('admin','supervisor') or t.requester_id=(select auth.uid()) or t.assignee_id=(select auth.uid())))
$$;
create or replace function public.protect_profile_role() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.role is distinct from old.role and coalesce(public.current_role(), '') <> 'admin' then raise exception 'Only an admin may change a role'; end if;
  if new.school_id is distinct from old.school_id and coalesce(public.current_role(), '') <> 'admin' then raise exception 'Only an admin may change school'; end if;
  return new;
end $$;
drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role before update on public.profiles for each row execute function public.protect_profile_role();

create or replace function public.bootstrap_requester_profile() returns trigger language plpgsql security definer set search_path = '' as $$
declare target_school uuid;
begin
  target_school := nullif(new.raw_app_meta_data ->> 'school_id','')::uuid;
  if target_school is null then raise exception 'Invite must set school_id in app_metadata'; end if;
  insert into public.profiles (id, school_id, full_name, email, role)
    values (new.id, target_school, coalesce(new.raw_user_meta_data ->> 'full_name','New requester'), new.email, 'requester');
  return new;
end $$;
drop trigger if exists auth_user_profile_bootstrap on auth.users;
create trigger auth_user_profile_bootstrap after insert on auth.users for each row execute function public.bootstrap_requester_profile();

alter table public.departments enable row level security;
alter table public.locations enable row level security;
alter table public.profiles enable row level security;
alter table public.assets enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_comments enable row level security;
alter table public.ticket_history enable row level security;

create policy "same school reference read" on public.departments for select to authenticated using (school_id=public.current_school_id());
create policy "same school location read" on public.locations for select to authenticated using (school_id=public.current_school_id());
create policy "same school profile read" on public.profiles for select to authenticated using (school_id=public.current_school_id() and (public.current_role() in ('admin','supervisor') or id=(select auth.uid())));
create policy "same school asset read" on public.assets for select to authenticated using (school_id=public.current_school_id());
create policy "authorized asset insert" on public.assets for insert to authenticated with check (school_id=public.current_school_id() and public.current_role() in ('admin','supervisor','technician'));
create policy "authorized asset update" on public.assets for update to authenticated using (school_id=public.current_school_id() and public.current_role() in ('admin','supervisor','technician')) with check (school_id=public.current_school_id());
create policy "school ticket read by role" on public.tickets for select to authenticated using (public.can_view_ticket(id));
create policy "requester creates own ticket" on public.tickets for insert to authenticated with check (school_id=public.current_school_id() and requester_id=(select auth.uid()));
create policy "admin manages profiles" on public.profiles for update to authenticated using (school_id=public.current_school_id() and public.current_role()='admin') with check (school_id=public.current_school_id());
create policy "admin reads school profiles" on public.profiles for select to authenticated using (school_id=public.current_school_id() and public.current_role() in ('admin','supervisor'));
create policy "admin manages reference data" on public.departments for all to authenticated using (school_id=public.current_school_id() and public.current_role()='admin') with check (school_id=public.current_school_id() and public.current_role()='admin');
create policy "admin manages locations" on public.locations for all to authenticated using (school_id=public.current_school_id() and public.current_role()='admin') with check (school_id=public.current_school_id() and public.current_role()='admin');
create policy "staff updates ticket" on public.tickets for update to authenticated using (school_id=public.current_school_id() and (public.current_role() in ('admin','supervisor') or (public.current_role()='technician' and assignee_id=(select auth.uid())))) with check (school_id=public.current_school_id() and (public.current_role() in ('admin','supervisor') or assignee_id=(select auth.uid())));
create policy "visible ticket comments read" on public.ticket_comments for select to authenticated using (public.can_view_ticket(ticket_id) and (not internal or public.current_role() in ('admin','supervisor','technician')));
create policy "visible ticket comment insert" on public.ticket_comments for insert to authenticated with check (author_id=(select auth.uid()) and public.can_view_ticket(ticket_id));
create policy "visible ticket history read" on public.ticket_history for select to authenticated using (public.can_view_ticket(ticket_id));
create policy "actor history insert" on public.ticket_history for insert to authenticated with check (actor_id=(select auth.uid()) and public.can_view_ticket(ticket_id));

grant select on public.departments, public.locations, public.profiles, public.assets, public.tickets, public.ticket_comments, public.ticket_history to authenticated;
grant insert on public.tickets, public.ticket_comments, public.ticket_history, public.assets to authenticated;
grant update on public.tickets, public.assets to authenticated;
commit;
