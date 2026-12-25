create extension if not exists pgcrypto;

create type public.app_role as enum ('admin', 'security_analyst', 'user');
create type public.review_status as enum ('pending', 'approved', 'rejected');
create type public.analyst_application_status as enum ('none', 'pending', 'approved', 'rejected');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null default 'user',
  analyst_status public.analyst_application_status not null default 'none',
  created_at timestamptz not null default now()
);

create table public.authorized_assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 100),
  asset_type text not null check (asset_type in ('website', 'network', 'application', 'server', 'account', 'other')),
  target_reference text not null check (char_length(target_reference) between 3 and 500),
  status public.review_status not null default 'pending',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id)
);

create table public.authorization_records (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.authorized_assets(id) on delete cascade,
  requested_by uuid not null references auth.users(id) on delete cascade,
  status public.review_status not null default 'pending',
  authorization_note text not null check (char_length(authorization_note) between 10 and 2000),
  evidence_reference text,
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.security_tests (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.authorized_assets(id) on delete cascade,
  authorization_id uuid not null references public.authorization_records(id),
  requested_by uuid not null references auth.users(id) on delete cascade,
  test_type text not null check (char_length(test_type) between 2 and 80),
  environment text not null check (environment in ('simulated', 'authorized')),
  status text not null default 'pending_approval'
    check (status in ('pending_approval', 'approved', 'rejected', 'completed', 'cancelled')),
  requested_at timestamptz not null default now(),
  approved_by uuid references auth.users(id),
  approved_at timestamptz,
  completed_at timestamptz
);

create table public.vulnerabilities (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid references public.authorized_assets(id) on delete set null,
  test_id uuid references public.security_tests(id) on delete set null,
  title text not null check (char_length(title) between 3 and 200),
  severity text not null check (severity in ('critical', 'high', 'medium', 'low', 'informational')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'accepted')),
  description text not null check (char_length(description) between 5 and 5000),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table public.security_reports (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid references public.authorized_assets(id) on delete set null,
  test_id uuid references public.security_tests(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 200),
  summary text not null check (char_length(summary) between 5 and 5000),
  status text not null default 'completed' check (status in ('draft', 'completed', 'archived')),
  created_at timestamptz not null default now()
);

create table public.security_alerts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  asset_id uuid references public.authorized_assets(id) on delete set null,
  title text not null check (char_length(title) between 3 and 200),
  severity text not null check (severity in ('critical', 'high', 'medium', 'low', 'informational')),
  status text not null default 'open' check (status in ('open', 'acknowledged', 'resolved')),
  created_at timestamptz not null default now()
);

create table public.transactions_demo (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  transaction_type text not null check (transaction_type in ('deposit_demo', 'withdrawal_demo')),
  amount numeric(12, 2) not null check (amount > 0),
  currency text not null default 'MWK' check (currency = 'MWK'),
  status text not null default 'simulated' check (status in ('simulated', 'cancelled')),
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null check (char_length(action) between 2 and 120),
  resource_type text not null check (char_length(resource_type) between 2 and 80),
  resource_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index authorized_assets_owner_status_idx on public.authorized_assets(owner_id, status);
create index authorization_records_asset_status_idx on public.authorization_records(asset_id, status);
create index security_tests_requester_status_idx on public.security_tests(requested_by, status);
create index security_alerts_owner_status_idx on public.security_alerts(owner_id, status);
create index audit_logs_created_at_idx on public.audit_logs(created_at desc);

create function public.has_role(required_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.roles
    where user_id = (select auth.uid())
      and role = required_role
      and (required_role <> 'security_analyst' or analyst_status = 'approved')
  );
$$;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role('admin');
$$;

create function public.write_audit_log(
  event_action text,
  event_resource text,
  event_id text default null,
  event_details jsonb default '{}'::jsonb
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.audit_logs(actor_id, action, resource_type, resource_id, details)
  values ((select auth.uid()), event_action, event_resource, event_id, coalesce(event_details, '{}'::jsonb));
$$;

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles(id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  insert into public.roles(user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create function public.register_authorized_asset(
  asset_name text,
  asset_kind text,
  asset_target text,
  authorization_text text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_asset_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;
  if char_length(trim(asset_name)) not between 2 and 100
    or asset_kind not in ('website', 'network', 'application', 'server', 'account', 'other')
    or char_length(trim(asset_target)) not between 3 and 500
    or char_length(trim(authorization_text)) not between 10 and 2000 then
    raise exception 'Please provide valid asset details and proof of authorization';
  end if;

  insert into public.authorized_assets(owner_id, name, asset_type, target_reference)
  values ((select auth.uid()), trim(asset_name), asset_kind, trim(asset_target))
  returning id into new_asset_id;

  insert into public.authorization_records(asset_id, requested_by, authorization_note)
  values (new_asset_id, (select auth.uid()), trim(authorization_text));

  perform public.write_audit_log('asset.authorization_requested', 'authorized_asset', new_asset_id::text);
  return new_asset_id;
end;
$$;

create function public.review_asset_authorization(
  target_asset_id uuid,
  decision public.review_status
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator permission required';
  end if;
  if decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected';
  end if;
  update public.authorized_assets
  set status = decision, reviewed_at = now(), reviewed_by = (select auth.uid())
  where id = target_asset_id and status = 'pending';
  if not found then
    raise exception 'Pending asset not found';
  end if;
  update public.authorization_records
  set status = decision, reviewed_at = now(), reviewed_by = (select auth.uid())
  where asset_id = target_asset_id and status = 'pending';
  perform public.write_audit_log('asset.authorization_' || decision::text, 'authorized_asset', target_asset_id::text);
end;
$$;

create function public.request_security_test(
  target_asset_id uuid,
  requested_test_type text,
  requested_environment text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  active_authorization_id uuid;
  new_test_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;
  if not (public.has_role('security_analyst') or public.is_admin()) then
    raise exception 'An administrator-approved security analyst role is required';
  end if;
  if char_length(trim(requested_test_type)) not between 2 and 80
    or requested_environment not in ('simulated', 'authorized') then
    raise exception 'Invalid test request';
  end if;
  select ar.id into active_authorization_id
  from public.authorization_records ar
  join public.authorized_assets aa on aa.id = ar.asset_id
  where ar.asset_id = target_asset_id
    and ar.status = 'approved'
    and aa.status = 'approved'
    and (ar.expires_at is null or ar.expires_at > now())
  order by ar.reviewed_at desc nulls last
  limit 1;
  if active_authorization_id is null then
    raise exception 'Current administrator-approved asset authorization is required';
  end if;

  insert into public.security_tests(asset_id, authorization_id, requested_by, test_type, environment)
  values (target_asset_id, active_authorization_id, (select auth.uid()), trim(requested_test_type), requested_environment)
  returning id into new_test_id;
  perform public.write_audit_log('security_test.approval_requested', 'security_test', new_test_id::text,
    jsonb_build_object('environment', requested_environment));
  return new_test_id;
end;
$$;

create function public.approve_security_test(target_test_id uuid, decision text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator permission required';
  end if;
  if decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected';
  end if;
  if decision = 'approved' and not exists (
    select 1
    from public.security_tests st
    join public.authorized_assets aa on aa.id = st.asset_id
    join public.authorization_records ar on ar.id = st.authorization_id
    where st.id = target_test_id
      and st.status = 'pending_approval'
      and aa.status = 'approved'
      and ar.status = 'approved'
      and (ar.expires_at is null or ar.expires_at > now())
  ) then
    raise exception 'Current administrator-approved asset authorization is required';
  end if;
  update public.security_tests
  set status = decision, approved_by = (select auth.uid()), approved_at = now()
  where id = target_test_id and status = 'pending_approval';
  if not found then
    raise exception 'Pending security test request not found';
  end if;
  perform public.write_audit_log('security_test.' || decision, 'security_test', target_test_id::text);
end;
$$;

create function public.request_security_analyst_review()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;
  update public.roles
  set analyst_status = 'pending'
  where user_id = (select auth.uid()) and role = 'user'
    and analyst_status in ('none', 'rejected');
  if not found then
    raise exception 'This account cannot request analyst review';
  end if;
  perform public.write_audit_log('analyst.review_requested', 'role', (select auth.uid())::text);
end;
$$;

create function public.review_security_analyst(target_user_id uuid, decision public.review_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator permission required';
  end if;
  if decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected';
  end if;
  update public.roles
  set role = case when decision = 'approved' then 'security_analyst'::public.app_role else 'user'::public.app_role end,
      analyst_status = decision::public.analyst_application_status
  where user_id = target_user_id and analyst_status = 'pending' and role = 'user';
  if not found then
    raise exception 'Pending analyst application not found';
  end if;
  perform public.write_audit_log('analyst.application_' || decision::text, 'role', target_user_id::text);
end;
$$;

create function public.dashboard_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  privileged boolean := public.is_admin() or public.has_role('security_analyst');
  result jsonb;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;
  select jsonb_build_object(
    'registered_users', case when public.is_admin() then (select count(*) from public.roles) else 1 end,
    'security_tests', (select count(*) from public.security_tests st where privileged or st.requested_by = (select auth.uid())),
    'protected_assets', (select count(*) from public.authorized_assets aa where aa.status = 'approved' and (privileged or aa.owner_id = (select auth.uid()))),
    'open_alerts', (select count(*) from public.security_alerts sa where sa.status = 'open' and (privileged or sa.owner_id = (select auth.uid()))),
    'completed_reports', (select count(*) from public.security_reports sr where sr.status = 'completed' and (privileged or sr.created_by = (select auth.uid()))),
    'recent_activities', coalesce((
      select jsonb_agg(to_jsonb(activity))
      from (
        select al.action, al.resource_type, al.created_at
        from public.audit_logs al
        where privileged or al.actor_id = (select auth.uid())
        order by al.created_at desc
        limit 6
      ) activity
    ), '[]'::jsonb),
    'pending_approvals', (select count(*) from public.authorized_assets aa where aa.status = 'pending' and privileged),
    'pending_analysts', (select count(*) from public.roles r where r.analyst_status = 'pending' and r.role = 'user' and public.is_admin())
  ) into result;
  return result;
end;
$$;

alter table public.profiles enable row level security;
alter table public.roles enable row level security;
alter table public.authorized_assets enable row level security;
alter table public.authorization_records enable row level security;
alter table public.security_tests enable row level security;
alter table public.vulnerabilities enable row level security;
alter table public.security_reports enable row level security;
alter table public.security_alerts enable row level security;
alter table public.transactions_demo enable row level security;
alter table public.audit_logs enable row level security;

create policy "Read own profile or admin" on public.profiles for select to authenticated using (id = (select auth.uid()) or public.is_admin());
create policy "Update own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "Read own role or admin" on public.roles for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());

create policy "Read owned assets or privileged assets" on public.authorized_assets
  for select to authenticated using (owner_id = (select auth.uid()) or public.is_admin() or public.has_role('security_analyst'));
create policy "Read related authorization or privileged" on public.authorization_records
  for select to authenticated using (
    requested_by = (select auth.uid()) or public.is_admin() or public.has_role('security_analyst')
  );

create policy "Read own or privileged tests" on public.security_tests
  for select to authenticated using (requested_by = (select auth.uid()) or public.is_admin() or public.has_role('security_analyst'));
create policy "Read own or privileged vulnerabilities" on public.vulnerabilities
  for select to authenticated using (created_by = (select auth.uid()) or public.is_admin() or public.has_role('security_analyst'));
create policy "Analysts create vulnerabilities" on public.vulnerabilities
  for insert to authenticated with check (created_by = (select auth.uid()) and (public.is_admin() or public.has_role('security_analyst')));

create policy "Read own or privileged reports" on public.security_reports
  for select to authenticated using (created_by = (select auth.uid()) or public.is_admin() or public.has_role('security_analyst'));
create policy "Analysts create reports" on public.security_reports
  for insert to authenticated with check (created_by = (select auth.uid()) and (public.is_admin() or public.has_role('security_analyst')));

create policy "Read own or privileged alerts" on public.security_alerts
  for select to authenticated using (owner_id = (select auth.uid()) or public.is_admin() or public.has_role('security_analyst'));
create policy "Read own demo transactions" on public.transactions_demo
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy "Create simulated demo transactions only" on public.transactions_demo
  for insert to authenticated with check (user_id = (select auth.uid()) and status = 'simulated');
create policy "Read own or admin audit logs" on public.audit_logs
  for select to authenticated using (actor_id = (select auth.uid()) or public.is_admin());

revoke all on public.roles, public.authorization_records, public.security_tests, public.audit_logs from anon, authenticated;
grant select on public.roles, public.authorization_records, public.security_tests, public.audit_logs to authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.authorized_assets, public.vulnerabilities, public.security_reports, public.security_alerts, public.transactions_demo to authenticated;
grant insert on public.vulnerabilities, public.security_reports, public.transactions_demo to authenticated;
grant execute on function public.has_role(public.app_role) to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.register_authorized_asset(text, text, text, text) to authenticated;
grant execute on function public.review_asset_authorization(uuid, public.review_status) to authenticated;
grant execute on function public.request_security_test(uuid, text, text) to authenticated;
grant execute on function public.approve_security_test(uuid, text) to authenticated;
grant execute on function public.request_security_analyst_review() to authenticated;
grant execute on function public.review_security_analyst(uuid, public.review_status) to authenticated;
grant execute on function public.dashboard_overview() to authenticated;
revoke all on function public.has_role(public.app_role) from public, anon;
revoke all on function public.is_admin() from public, anon;
revoke all on function public.register_authorized_asset(text, text, text, text) from public, anon;
revoke all on function public.review_asset_authorization(uuid, public.review_status) from public, anon;
revoke all on function public.request_security_test(uuid, text, text) from public, anon;
revoke all on function public.approve_security_test(uuid, text) from public, anon;
revoke all on function public.request_security_analyst_review() from public, anon;
revoke all on function public.review_security_analyst(uuid, public.review_status) from public, anon;
revoke all on function public.dashboard_overview() from public, anon;
revoke all on function public.write_audit_log(text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
