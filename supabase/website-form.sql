-- Website form lead capture for LeadFlow.
-- Every organisation gets a public form key, and an anon-callable function turns
-- a submitted form into a real lead in that organisation's pipeline, assigned by
-- round-robin when the organisation has auto-distribution on.
-- Run after schema.sql.

alter table public.lf_organisations
  add column if not exists public_form_key text unique;

update public.lf_organisations
set public_form_key = encode(gen_random_bytes(8), 'hex')
where public_form_key is null;

alter table public.lf_organisations
  alter column public_form_key set default encode(gen_random_bytes(8), 'hex');

create or replace function public.lf_public_lead(
  p_key text,
  p_name text,
  p_company text default null,
  p_email text default null,
  p_phone text default null,
  p_interest text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_org uuid;
  v_lead uuid;
  v_owner uuid;
  v_round boolean;
begin
  select id, coalesce(round_robin, true) into v_org, v_round
  from public.lf_organisations where public_form_key = p_key;

  if v_org is null then
    return jsonb_build_object('ok', false, 'error', 'This form link is not valid.');
  end if;

  if coalesce(btrim(p_name), '') = '' then
    return jsonb_build_object('ok', false, 'error', 'Please add your name.');
  end if;

  if coalesce(btrim(p_email), '') = '' and coalesce(btrim(p_phone), '') = '' then
    return jsonb_build_object('ok', false, 'error', 'Add an email or a phone number so the team can reply.');
  end if;

  if v_round then
    select p.id into v_owner
    from public.lf_profiles p
    where p.org_id = v_org and p.role = 'agent' and p.status = 'active'
    order by (
      select count(*) from public.lf_leads l
      where l.owner_id = p.id and l.stage_key not in ('won', 'lost')
    ) asc, p.created_at asc
    limit 1;
  end if;

  insert into public.lf_leads (org_id, name, company, email, phone, source, stage_key, value, priority, tags, interest, owner_id)
  values (
    v_org,
    btrim(p_name),
    nullif(btrim(coalesce(p_company, '')), ''),
    nullif(btrim(coalesce(p_email, '')), ''),
    nullif(btrim(coalesce(p_phone, '')), ''),
    'website',
    'new',
    0,
    'medium',
    array['website'],
    nullif(btrim(coalesce(p_interest, '')), ''),
    v_owner
  )
  returning id into v_lead;

  return jsonb_build_object('ok', true, 'lead_id', v_lead, 'owner_id', v_owner);
end;
$fn$;

grant execute on function public.lf_public_lead(text, text, text, text, text, text) to anon, authenticated;
