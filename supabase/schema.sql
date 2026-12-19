-- LeadFlow schema (product: leadflow) in the shared ehab-products project.
-- Tenant isolation is enforced here, in the database, via RLS on org_id.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- tables

create table if not exists public.lf_organisations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  industry text default 'Real estate',
  size text default '11-50',
  currency text default 'EGP',
  timezone text default 'Africa/Cairo',
  plan text default 'Growth',
  sla_hours int default 24,
  stage_labels jsonb default '{}'::jsonb,
  website_form boolean default true,
  duplicate_check boolean default true,
  round_robin boolean default true,
  created_at timestamptz not null default now()
);

create table if not exists public.lf_profiles (
  id uuid primary key,
  org_id uuid not null references public.lf_organisations(id) on delete cascade,
  full_name text,
  email text,
  role text not null default 'agent' check (role in ('owner','admin','manager','agent')),
  status text not null default 'active' check (status in ('active','invited')),
  colour text default '#2563EB',
  created_at timestamptz not null default now()
);

-- profiles hold both the signed-in owner (id = auth.users.id) and invited demo teammates
alter table public.lf_profiles drop constraint if exists lf_profiles_id_fkey;

create table if not exists public.lf_pipeline_stages (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.lf_organisations(id) on delete cascade,
  key text not null,
  label text not null,
  position int not null default 0,
  tone text default 'blue',
  unique (org_id, key)
);

create table if not exists public.lf_leads (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.lf_organisations(id) on delete cascade,
  name text not null,
  company text,
  email text,
  phone text,
  city text,
  source text not null default 'website',
  owner_id uuid references public.lf_profiles(id) on delete set null,
  stage_key text not null default 'new',
  value numeric not null default 0,
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  tags text[] not null default '{}',
  interest text,
  first_response_hours int,
  lost_reason text,
  created_at timestamptz not null default now(),
  last_contact_at timestamptz not null default now(),
  stage_changed_at timestamptz not null default now()
);

create table if not exists public.lf_activities (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.lf_organisations(id) on delete cascade,
  lead_id uuid not null references public.lf_leads(id) on delete cascade,
  type text not null default 'note',
  title text not null,
  body text,
  actor_id uuid references public.lf_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.lf_tasks (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.lf_organisations(id) on delete cascade,
  lead_id uuid references public.lf_leads(id) on delete cascade,
  owner_id uuid references public.lf_profiles(id) on delete set null,
  title text not null,
  type text not null default 'followup',
  priority text not null default 'medium',
  done boolean not null default false,
  due_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.lf_automations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.lf_organisations(id) on delete cascade,
  name text not null,
  trigger text not null,
  condition text not null,
  action text not null,
  active boolean not null default true,
  runs int not null default 0,
  last_run_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.lf_audit_log (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.lf_organisations(id) on delete cascade,
  actor_id uuid references public.lf_profiles(id) on delete set null,
  action text not null,
  target text,
  detail text,
  created_at timestamptz not null default now()
);

create index if not exists lf_leads_org_idx on public.lf_leads (org_id, created_at desc);
create index if not exists lf_activities_lead_idx on public.lf_activities (lead_id, created_at desc);
create index if not exists lf_tasks_org_idx on public.lf_tasks (org_id, due_at);
create index if not exists lf_audit_org_idx on public.lf_audit_log (org_id, created_at desc);

-- ---------------------------------------------------------------- tenant helper

create or replace function public.lf_current_org()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select org_id from public.lf_profiles where id = auth.uid() limit 1;
$$;

create or replace function public.lf_current_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.lf_profiles where id = auth.uid() limit 1;
$$;

-- ---------------------------------------------------------------- signup bootstrap

create or replace function public.lf_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_org uuid;
  display_name text;
  company text;
begin
  display_name := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));
  company := coalesce(nullif(new.raw_user_meta_data->>'company', ''), display_name || '''s workspace');

  insert into public.lf_organisations (name) values (company) returning id into new_org;

  insert into public.lf_profiles (id, org_id, full_name, email, role, status, colour)
  values (new.id, new_org, display_name, new.email, 'owner', 'active', '#172554');

  insert into public.lf_pipeline_stages (org_id, key, label, position, tone) values
    (new_org, 'new', 'New Lead', 1, 'slate'),
    (new_org, 'contacted', 'Contacted', 2, 'blue'),
    (new_org, 'qualified', 'Qualified', 3, 'indigo'),
    (new_org, 'proposal', 'Proposal Sent', 4, 'violet'),
    (new_org, 'negotiation', 'Negotiation', 5, 'amber'),
    (new_org, 'won', 'Won', 6, 'emerald'),
    (new_org, 'lost', 'Lost', 7, 'rose');

  insert into public.lf_automations (org_id, name, trigger, condition, action, active, runs) values
    (new_org, 'No reply in 24 hours', 'Lead has no reply', 'More than 24 hours since first contact', 'Notify the assigned agent and create a follow-up task', true, 0),
    (new_org, 'New website form lead', 'Website form submitted', 'Source is Website form', 'Assign round-robin and send a WhatsApp intro', true, 0),
    (new_org, 'High-value lead escalation', 'Lead created or updated', 'Deal value above 250,000 EGP', 'Notify the Sales Manager', true, 0);

  insert into public.lf_audit_log (org_id, actor_id, action, target, detail)
  values (new_org, new.id, 'Workspace created', company, 'Owner account provisioned');

  return new;
end;
$$;

drop trigger if exists lf_on_auth_user_created on auth.users;
create trigger lf_on_auth_user_created
  after insert on auth.users
  for each row execute function public.lf_handle_new_user();

-- ---------------------------------------------------------------- RLS

alter table public.lf_organisations enable row level security;
alter table public.lf_profiles enable row level security;
alter table public.lf_pipeline_stages enable row level security;
alter table public.lf_leads enable row level security;
alter table public.lf_activities enable row level security;
alter table public.lf_tasks enable row level security;
alter table public.lf_automations enable row level security;
alter table public.lf_audit_log enable row level security;

drop policy if exists lf_org_read on public.lf_organisations;
create policy lf_org_read on public.lf_organisations
  for select to authenticated using (id = public.lf_current_org());
drop policy if exists lf_org_update on public.lf_organisations;
create policy lf_org_update on public.lf_organisations
  for update to authenticated using (id = public.lf_current_org()) with check (id = public.lf_current_org());

drop policy if exists lf_profiles_read on public.lf_profiles;
create policy lf_profiles_read on public.lf_profiles
  for select to authenticated using (org_id = public.lf_current_org());
drop policy if exists lf_profiles_write on public.lf_profiles;
create policy lf_profiles_write on public.lf_profiles
  for insert to authenticated with check (org_id = public.lf_current_org());
drop policy if exists lf_profiles_update on public.lf_profiles;
create policy lf_profiles_update on public.lf_profiles
  for update to authenticated using (org_id = public.lf_current_org()) with check (org_id = public.lf_current_org());
drop policy if exists lf_profiles_delete on public.lf_profiles;
create policy lf_profiles_delete on public.lf_profiles
  for delete to authenticated using (org_id = public.lf_current_org() and public.lf_current_role() in ('owner','admin'));

drop policy if exists lf_stages_all on public.lf_pipeline_stages;
create policy lf_stages_all on public.lf_pipeline_stages
  for all to authenticated using (org_id = public.lf_current_org()) with check (org_id = public.lf_current_org());

drop policy if exists lf_leads_all on public.lf_leads;
create policy lf_leads_all on public.lf_leads
  for all to authenticated using (org_id = public.lf_current_org()) with check (org_id = public.lf_current_org());

drop policy if exists lf_activities_all on public.lf_activities;
create policy lf_activities_all on public.lf_activities
  for all to authenticated using (org_id = public.lf_current_org()) with check (org_id = public.lf_current_org());

drop policy if exists lf_tasks_all on public.lf_tasks;
create policy lf_tasks_all on public.lf_tasks
  for all to authenticated using (org_id = public.lf_current_org()) with check (org_id = public.lf_current_org());

drop policy if exists lf_automations_all on public.lf_automations;
create policy lf_automations_all on public.lf_automations
  for all to authenticated using (org_id = public.lf_current_org()) with check (org_id = public.lf_current_org());

drop policy if exists lf_audit_read on public.lf_audit_log;
create policy lf_audit_read on public.lf_audit_log
  for select to authenticated using (org_id = public.lf_current_org());
drop policy if exists lf_audit_insert on public.lf_audit_log;
create policy lf_audit_insert on public.lf_audit_log
  for insert to authenticated with check (org_id = public.lf_current_org());

-- ---------------------------------------------------------------- demo seed

create or replace function public.lf_seed_demo()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  org uuid := public.lf_current_org();
  me uuid := auth.uid();
  team uuid[];
  lead_id uuid;
  i int := 0;
  rec record;
  demo record;
begin
  if org is null then
    raise exception 'No organisation for this user';
  end if;

  -- a small sales team inside the same tenant
  insert into public.lf_profiles (id, org_id, full_name, email, role, status, colour)
  values
    (gen_random_uuid(), org, 'Nour El-Sayed', 'nour@demo.leadflow.app', 'admin', 'active', '#2563EB'),
    (gen_random_uuid(), org, 'Karim Adel', 'karim@demo.leadflow.app', 'manager', 'active', '#14B8A6'),
    (gen_random_uuid(), org, 'Salma Fathy', 'salma@demo.leadflow.app', 'agent', 'active', '#F59E0B'),
    (gen_random_uuid(), org, 'Youssef Tarek', 'youssef@demo.leadflow.app', 'agent', 'active', '#7C3AED')
  on conflict do nothing;

  select array_agg(id) into team from public.lf_profiles where org_id = org;
  if team is null or array_length(team, 1) is null then
    team := array[me];
  end if;

  for demo in
    select * from (values
      ('Ahmed Mostafa','Nile Real Estate','Cairo','Sales pipeline for 40 agents','website','negotiation',420000,'high',array['real-estate','enterprise'],34,1,2,14),
      ('Mariam Hassan','Cairo Skills Academy','Cairo','Lead capture for course intakes','referral','proposal',180000,'high',array['training','referral'],21,2,1,11),
      ('Tamer Zaki','Pulse Marketing','Giza','Client follow-up automation','linkedin','qualified',96000,'medium',array['marketing','smb'],12,3,5,7),
      ('Hana Gaber','Delta Maintenance Co.','Tanta','Service request tracking','whatsapp','contacted',72000,'medium',array['services'],8,4,9,4),
      ('Khaled Fahmy','Orbit Software','Cairo','Replace spreadsheets for 12 reps','event','won',260000,'high',array['software','annual'],58,5,3,22),
      ('Dina Samir','Skyline Properties','New Cairo','Website form to pipeline','website','new',150000,'high',array['real-estate'],1,1,null,1),
      ('Mostafa Nabil','Bright Future Center','Assiut','Student lead management','instagram','contacted',48000,'low',array['training'],6,6,30,3),
      ('Yasmin Adel','Green Valley Foods','Alexandria','Distributor follow-ups','cold_call','lost',64000,'low',array['food','smb'],40,26,48,5),
      ('Sherif Amin','Cairo Byte Labs','Cairo','CRM for outbound team','referral','qualified',220000,'high',array['software','outbound'],16,2,2,9),
      ('Laila Fawzy','Horizon Training Hub','Mansoura','Course registration pipeline','website','proposal',88000,'medium',array['training'],18,3,4,8),
      ('Amr Soliman','Anchor Realty','Sheikh Zayed','Agent performance reports','linkedin','negotiation',310000,'high',array['real-estate','enterprise'],29,1,3,16),
      ('Rana Magdy','Bloom Marketing Agency','Cairo','Inbound lead routing','website','new',54000,'medium',array['marketing'],2,2,null,1),
      ('Hossam Eldin','Nile Valley Software','Cairo','Custom CRM integration','referral','contacted',130000,'medium',array['software'],5,3,6,4),
      ('Nada Ezzat','Prime Care Services','Giza','Technician scheduling and CRM','whatsapp','qualified',76000,'medium',array['services'],11,4,7,6),
      ('Ibrahim Kamel','Elite Property Group','New Cairo','Multi-branch pipeline','event','proposal',380000,'high',array['real-estate','enterprise'],23,2,2,13),
      ('Farah Nabil','Mentor Academy','Cairo','Free trial to paid conversion','instagram','new',36000,'low',array['training'],3,3,null,2),
      ('Tarek Shawky','Velocity Digital','Cairo','Client onboarding automation','linkedin','won',145000,'medium',array['marketing'],47,7,4,18),
      ('Salma Younis','Sunrise Maintenance','Assiut','Missed follow-up alerts','import','lost',42000,'low',array['services'],52,34,60,3),
      ('Adel Rashad','Vista Real Estate','Alexandria','Lead scoring for brokers','website','qualified',195000,'high',array['real-estate'],14,1,2,10),
      ('Mona Khalil','Step Up Courses','Cairo','WhatsApp follow-ups at scale','whatsapp','contacted',58000,'medium',array['training','whatsapp'],7,2,5,5),
      ('Ziad Hamdy','Blue Ridge Software','Cairo','Pipeline for enterprise deals','referral','negotiation',520000,'high',array['software','enterprise'],38,2,1,19),
      ('Aya Fathy','Craft Marketing','Giza','Simple CRM for 6 people','instagram','new',30000,'low',array['marketing','smb'],1,1,null,1),
      ('Mahmoud Ezz','Assiut Homes','Assiut','Broker lead distribution','cold_call','contacted',84000,'medium',array['real-estate'],9,5,26,4),
      ('Reem Sabry','Lighthouse Training','Mansoura','Enrollment follow-up rules','website','qualified',67000,'medium',array['training'],13,2,3,7),
      ('Hazem Ali','Metro Facilities','Cairo','Contract renewal reminders','import','proposal',118000,'medium',array['services','renewal'],20,4,8,9),
      ('Sara Wagih','Cobalt Systems','Cairo','Migrate from Excel sheets','event','won',205000,'high',array['software'],44,9,2,17),
      ('Omar Sultan','Palm Realty','Hurghada','Sales pipeline and reports','website','lost',90000,'medium',array['real-estate'],61,41,12,6),
      ('Nourhan Samy','Skill Bridge','Cairo','Trial class follow-up automation','linkedin','contacted',52000,'medium',array['training'],4,2,4,4),
      ('Fady Youssef','Redline Marketing','Cairo','Agency client pipeline','referral','qualified',110000,'high',array['marketing'],15,1,2,8),
      ('Heba Nasser','Comfort Home Services','Giza','Lead assignment by area','whatsapp','new',45000,'medium',array['services'],2,2,null,2),
      ('Ali Mansour','Summit Software House','Cairo','Sales forecasting dashboards','event','negotiation',275000,'high',array['software','enterprise'],26,1,3,15),
      ('Doaa Helal','Future Leaders Center','Sohag','Parent follow-ups and reminders','instagram','lost',28000,'low',array['training'],33,22,36,4),
      ('Sameh Wagdy','North Coast Developments','Alexandria','Enterprise CRM rollout','referral','proposal',640000,'high',array['real-estate','enterprise'],31,2,1,20),
      ('Ramy Talaat','Falcon Services Group','Cairo','Maintenance ticket pipeline','cold_call','contacted',99000,'medium',array['services'],10,6,20,3),
      ('Ghada Sami','Beacon Academy','Tanta','Course lead qualification','website','qualified',72000,'medium',array['training'],12,3,5,6),
      ('Wael Nabil','Sigma Software','Cairo','Outbound pipeline and SLA alerts','linkedin','new',160000,'high',array['software'],1,1,null,1)
    ) as t(name, company, city, interest, source, stage_key, value, priority, tags, age_days, last_days, first_hours, acts)
  loop
    i := i + 1;
    insert into public.lf_leads (org_id, name, company, city, interest, source, stage_key, value, priority, tags,
                                 owner_id, first_response_hours, created_at, last_contact_at, stage_changed_at, email, phone)
    values (org, demo.name, demo.company, demo.city, demo.interest, demo.source, demo.stage_key, demo.value, demo.priority, demo.tags,
            team[1 + (i % array_length(team, 1))], demo.first_hours,
            now() - (demo.age_days || ' days')::interval,
            now() - (demo.last_days || ' days')::interval,
            now() - (greatest(1, round(demo.last_days * 0.8)) || ' days')::interval,
            lower(split_part(demo.name, ' ', 1)) || '@' || regexp_replace(lower(demo.company), '[^a-z0-9]', '', 'g') || '.example',
            '+20 1' || (10 + (i % 3)) || ' ' || lpad((2000 + i * 37)::text, 4, '0') || ' ' || lpad((1000 + i * 53)::text, 4, '0'))
    returning id into lead_id;

    insert into public.lf_activities (org_id, lead_id, type, title, body, actor_id, created_at)
    select org, lead_id, v.type, v.title, null,
           team[1 + (v.j % array_length(team, 1))],
           now() - (greatest(0, demo.last_days + (demo.acts - v.j)) || ' days')::interval
    from (values (1,'call','Discovery call'), (2,'email','Sent proposal summary'), (3,'whatsapp','WhatsApp follow-up'),
                 (4,'meeting','Product demo'), (5,'note','Logged requirements'), (6,'call','Follow-up call')) as v(j, type, title)
    where v.j <= demo.acts;

    if demo.stage_key in ('proposal','negotiation','won','lost') then
      insert into public.lf_tasks (org_id, lead_id, owner_id, title, type, priority, done, due_at)
      values (org, lead_id, team[1 + (i % array_length(team, 1))],
              'Follow up with ' || demo.company, 'followup', demo.priority, demo.stage_key = 'won',
              now() + ((i % 7) - 2 || ' days')::interval);
    end if;
  end loop;

  insert into public.lf_audit_log (org_id, actor_id, action, target, detail)
  values (org, me, 'Demo data loaded', '36 leads', 'Seed function lf_seed_demo');

  return i;
end;
$$;

grant execute on function public.lf_seed_demo() to authenticated;
grant execute on function public.lf_current_org() to authenticated;
grant execute on function public.lf_current_role() to authenticated;
