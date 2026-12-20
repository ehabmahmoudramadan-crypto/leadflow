-- LeadFlow demo workspace.
--
-- Rebuilds the sample tenant that the portfolio demo opens: 36 leads spread over
-- the seven pipeline stages, a four-person sales team, activity history, follow-up
-- tasks and an audit trail. Safe to re-run: it clears this tenant's leads and audit
-- rows first and touches no other workspace.
--
-- Run it in the Supabase SQL editor. The tenant is the workspace owned by
-- demo@leadflow.app, flagged demo = true so the app labels it as a demo.

do $$
declare
  org uuid;
  me uuid;
  team uuid[];
  lead_id uuid;
  i int := 0;
  rec record;
  demo record;
begin
  select p.org_id, p.id into org, me
  from public.lf_profiles p
  where p.email = 'demo@leadflow.app'
  limit 1;

  if org is null then
    raise exception 'No workspace found for demo@leadflow.app';
  end if;

  update public.lf_organisations
     set name = 'Northwind Realty',
         industry = 'Real estate',
         size = '11-50',
         plan = 'Growth',
         currency = 'EGP',
         timezone = 'Africa/Cairo',
         sla_hours = 24,
         duplicate_check = true,
         round_robin = true,
         website_form = true,
         demo = true
   where id = org;

  delete from public.lf_leads where org_id = org;
  delete from public.lf_audit_log where org_id = org;

  -- the sales team, created once and kept across re-runs
  insert into public.lf_profiles (id, org_id, full_name, email, role, status, colour)
  select gen_random_uuid(), org, v.n, v.e, v.r, 'active', v.c
  from (values
    ('Nour El-Sayed', 'nour@demo.leadflow.app', 'admin', '#2563EB'),
    ('Karim Adel', 'karim@demo.leadflow.app', 'manager', '#14B8A6'),
    ('Salma Fathy', 'salma@demo.leadflow.app', 'agent', '#F59E0B'),
    ('Youssef Tarek', 'youssef@demo.leadflow.app', 'agent', '#7C3AED')
  ) as v(n, e, r, c)
  where not exists (select 1 from public.lf_profiles p where p.org_id = org and p.email = v.e);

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

  -- an audit trail that reads like a workspace someone has actually been using
  insert into public.lf_audit_log (org_id, actor_id, action, target, detail, created_at)
  select org, v.actor, v.action, v.target, v.detail, now() - (v.days || ' days')::interval
  from (values
    (me, 'Workspace created', 'Northwind Realty', 'Owner account provisioned', 62),
    (me, 'Invited', 'Nour El-Sayed', 'Admin access', 60),
    (me, 'Invited', 'Karim Adel', 'Manager access', 59),
    (me, 'Invited', 'Salma Fathy', 'Agent access', 58),
    (me, 'Invited', 'Youssef Tarek', 'Agent access', 58),
    (me, 'Imported', '36 leads', 'CSV import from the old spreadsheet', 45),
    (me, 'Automation enabled', 'High-value lead escalation', 'Notify the Sales Manager above 250,000 EGP', 41),
    (me, 'Role changed', 'Karim Adel', 'Agent to Manager', 33),
    (me, 'Lead moved', 'Orbit Software', 'Proposal Sent to Won', 22),
    (me, 'Demo data loaded', '36 leads', 'Seed script supabase/demo-workspace.sql', 1)
  ) as v(actor, action, target, detail, days);

  raise notice 'demo workspace rebuilt with % leads', i;
end;
$$;

select
  o.name,
  o.demo,
  (select count(*) from public.lf_leads l where l.org_id = o.id) as leads,
  (select count(distinct stage_key) from public.lf_leads l where l.org_id = o.id) as stages_in_use,
  (select sum(value) from public.lf_leads l where l.org_id = o.id and l.stage_key not in ('won','lost')) as open_pipeline_egp,
  (select sum(value) from public.lf_leads l where l.org_id = o.id and l.stage_key = 'won') as won_egp,
  (select count(*) from public.lf_activities a where a.org_id = o.id) as activities,
  (select count(*) from public.lf_tasks t where t.org_id = o.id) as tasks,
  (select count(*) from public.lf_tasks t where t.org_id = o.id and not t.done) as open_tasks,
  (select count(*) from public.lf_profiles p where p.org_id = o.id) as team,
  (select count(*) from public.lf_audit_log a where a.org_id = o.id) as audit_rows
from public.lf_organisations o
where o.id = (select org_id from public.lf_profiles where email = 'demo@leadflow.app' limit 1);
