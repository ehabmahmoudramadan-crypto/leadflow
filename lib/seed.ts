import type {
  Activity,
  AuditEntry,
  AutomationRule,
  Integration,
  Lead,
  LeadSource,
  Member,
  MessageTemplate,
  Notification,
  Priority,
  Stage,
  Task,
  Workspace,
} from './types';

/** Deterministic PRNG so every demo load tells the same story. */
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY = 86_400_000;

export const members: Member[] = [
  { id: 'm_owner', name: 'Omar Hegazy', email: 'omar@leadflow.app', role: 'owner', status: 'active', lastActiveAt: Date.now() - 12 * 60_000, color: '#172554' },
  { id: 'm_admin', name: 'Nour El-Sayed', email: 'nour@leadflow.app', role: 'admin', status: 'active', lastActiveAt: Date.now() - 46 * 60_000, color: '#2563EB' },
  { id: 'm_manager', name: 'Karim Adel', email: 'karim@leadflow.app', role: 'manager', status: 'active', lastActiveAt: Date.now() - 2 * 60 * 60_000, color: '#14B8A6' },
  { id: 'm_agent1', name: 'Salma Fathy', email: 'salma@leadflow.app', role: 'agent', status: 'active', lastActiveAt: Date.now() - 25 * 60_000, color: '#F59E0B' },
  { id: 'm_agent2', name: 'Youssef Tarek', email: 'youssef@leadflow.app', role: 'agent', status: 'active', lastActiveAt: Date.now() - 5 * 60 * 60_000, color: '#7C3AED' },
  { id: 'm_agent3', name: 'Menna Ibrahim', email: 'menna@leadflow.app', role: 'agent', status: 'invited', lastActiveAt: Date.now() - 3 * DAY, color: '#0EA5E9' },
];

const agentIds = ['m_agent1', 'm_agent2', 'm_manager', 'm_admin'];

type SeedLead = {
  name: string;
  company: string;
  city: string;
  interest: string;
  source: LeadSource;
  stage: Stage;
  value: number;
  priority: Priority;
  tags: string[];
  ageDays: number;
  lastContactDays: number;
  firstResponseHours: number | null;
  activities: number;
  lostReason?: string;
};

const raw: SeedLead[] = [
  { name: 'Ahmed Mostafa', company: 'Nile Real Estate', city: 'Cairo', interest: 'Sales pipeline for 40 agents', source: 'website', stage: 'negotiation', value: 420000, priority: 'high', tags: ['real-estate', 'enterprise'], ageDays: 34, lastContactDays: 1, firstResponseHours: 2, activities: 14 },
  { name: 'Mariam Hassan', company: 'Cairo Skills Academy', city: 'Cairo', interest: 'Lead capture for course intakes', source: 'referral', stage: 'proposal', value: 180000, priority: 'high', tags: ['training', 'referral'], ageDays: 21, lastContactDays: 2, firstResponseHours: 1, activities: 11 },
  { name: 'Tamer Zaki', company: 'Pulse Marketing', city: 'Giza', interest: 'Client follow-up automation', source: 'linkedin', stage: 'qualified', value: 96000, priority: 'medium', tags: ['marketing', 'smb'], ageDays: 12, lastContactDays: 3, firstResponseHours: 5, activities: 7 },
  { name: 'Hana Gaber', company: 'Delta Maintenance Co.', city: 'Tanta', interest: 'Service request tracking', source: 'whatsapp', stage: 'contacted', value: 72000, priority: 'medium', tags: ['services'], ageDays: 8, lastContactDays: 4, firstResponseHours: 9, activities: 4 },
  { name: 'Khaled Fahmy', company: 'Orbit Software', city: 'Cairo', interest: 'Replace spreadsheets for 12 reps', source: 'event', stage: 'won', value: 260000, priority: 'high', tags: ['software', 'annual'], ageDays: 58, lastContactDays: 5, firstResponseHours: 3, activities: 22 },
  { name: 'Dina Samir', company: 'Skyline Properties', city: 'New Cairo', interest: 'Website form to pipeline', source: 'website', stage: 'new', value: 150000, priority: 'high', tags: ['real-estate'], ageDays: 1, lastContactDays: 1, firstResponseHours: null, activities: 1 },
  { name: 'Mostafa Nabil', company: 'Bright Future Center', city: 'Assiut', interest: 'Student lead management', source: 'instagram', stage: 'contacted', value: 48000, priority: 'low', tags: ['training'], ageDays: 6, lastContactDays: 6, firstResponseHours: 30, activities: 3 },
  { name: 'Yasmin Adel', company: 'Green Valley Foods', city: 'Alexandria', interest: 'Distributor follow-ups', source: 'cold_call', stage: 'lost', value: 64000, priority: 'low', tags: ['food', 'smb'], ageDays: 40, lastContactDays: 26, firstResponseHours: 48, activities: 5, lostReason: 'Chose a cheaper tool' },
  { name: 'Sherif Amin', company: 'Cairo Byte Labs', city: 'Cairo', interest: 'CRM for outbound team', source: 'referral', stage: 'qualified', value: 220000, priority: 'high', tags: ['software', 'outbound'], ageDays: 16, lastContactDays: 2, firstResponseHours: 2, activities: 9 },
  { name: 'Laila Fawzy', company: 'Horizon Training Hub', city: 'Mansoura', interest: 'Course registration pipeline', source: 'website', stage: 'proposal', value: 88000, priority: 'medium', tags: ['training'], ageDays: 18, lastContactDays: 3, firstResponseHours: 4, activities: 8 },
  { name: 'Amr Soliman', company: 'Anchor Realty', city: 'Sheikh Zayed', interest: 'Agent performance reports', source: 'linkedin', stage: 'negotiation', value: 310000, priority: 'high', tags: ['real-estate', 'enterprise'], ageDays: 29, lastContactDays: 1, firstResponseHours: 3, activities: 16 },
  { name: 'Rana Magdy', company: 'Bloom Marketing Agency', city: 'Cairo', interest: 'Inbound lead routing', source: 'website', stage: 'new', value: 54000, priority: 'medium', tags: ['marketing'], ageDays: 2, lastContactDays: 2, firstResponseHours: null, activities: 1 },
  { name: 'Hossam Eldin', company: 'Nile Valley Software', city: 'Cairo', interest: 'Custom CRM integration', source: 'referral', stage: 'contacted', value: 130000, priority: 'medium', tags: ['software'], ageDays: 5, lastContactDays: 3, firstResponseHours: 6, activities: 4 },
  { name: 'Nada Ezzat', company: 'Prime Care Services', city: 'Giza', interest: 'Technician scheduling + CRM', source: 'whatsapp', stage: 'qualified', value: 76000, priority: 'medium', tags: ['services'], ageDays: 11, lastContactDays: 4, firstResponseHours: 7, activities: 6 },
  { name: 'Ibrahim Kamel', company: 'Elite Property Group', city: 'New Cairo', interest: 'Multi-branch pipeline', source: 'event', stage: 'proposal', value: 380000, priority: 'high', tags: ['real-estate', 'enterprise'], ageDays: 23, lastContactDays: 2, firstResponseHours: 2, activities: 13 },
  { name: 'Farah Nabil', company: 'Mentor Academy', city: 'Cairo', interest: 'Free trial to paid conversion', source: 'instagram', stage: 'new', value: 36000, priority: 'low', tags: ['training'], ageDays: 3, lastContactDays: 3, firstResponseHours: null, activities: 2 },
  { name: 'Tarek Shawky', company: 'Velocity Digital', city: 'Cairo', interest: 'Client onboarding automation', source: 'linkedin', stage: 'won', value: 145000, priority: 'medium', tags: ['marketing'], ageDays: 47, lastContactDays: 7, firstResponseHours: 4, activities: 18 },
  { name: 'Salma Younis', company: 'Sunrise Maintenance', city: 'Assiut', interest: 'Missed follow-up alerts', source: 'import', stage: 'lost', value: 42000, priority: 'low', tags: ['services'], ageDays: 52, lastContactDays: 34, firstResponseHours: 60, activities: 3, lostReason: 'No response after 4 attempts' },
  { name: 'Adel Rashad', company: 'Vista Real Estate', city: 'Alexandria', interest: 'Lead scoring for brokers', source: 'website', stage: 'qualified', value: 195000, priority: 'high', tags: ['real-estate'], ageDays: 14, lastContactDays: 1, firstResponseHours: 2, activities: 10 },
  { name: 'Mona Khalil', company: 'Step Up Courses', city: 'Cairo', interest: 'WhatsApp follow-ups at scale', source: 'whatsapp', stage: 'contacted', value: 58000, priority: 'medium', tags: ['training', 'whatsapp'], ageDays: 7, lastContactDays: 2, firstResponseHours: 5, activities: 5 },
  { name: 'Ziad Hamdy', company: 'Blue Ridge Software', city: 'Cairo', interest: 'Pipeline for enterprise deals', source: 'referral', stage: 'negotiation', value: 520000, priority: 'high', tags: ['software', 'enterprise'], ageDays: 38, lastContactDays: 2, firstResponseHours: 1, activities: 19 },
  { name: 'Aya Fathy', company: 'Craft Marketing', city: 'Giza', interest: 'Simple CRM for 6 people', source: 'instagram', stage: 'new', value: 30000, priority: 'low', tags: ['marketing', 'smb'], ageDays: 1, lastContactDays: 1, firstResponseHours: null, activities: 1 },
  { name: 'Mahmoud Ezz', company: 'Assiut Homes', city: 'Assiut', interest: 'Broker lead distribution', source: 'cold_call', stage: 'contacted', value: 84000, priority: 'medium', tags: ['real-estate'], ageDays: 9, lastContactDays: 5, firstResponseHours: 26, activities: 4 },
  { name: 'Reem Sabry', company: 'Lighthouse Training', city: 'Mansoura', interest: 'Enrollment follow-up rules', source: 'website', stage: 'qualified', value: 67000, priority: 'medium', tags: ['training'], ageDays: 13, lastContactDays: 2, firstResponseHours: 3, activities: 7 },
  { name: 'Hazem Ali', company: 'Metro Facilities', city: 'Cairo', interest: 'Contract renewal reminders', source: 'import', stage: 'proposal', value: 118000, priority: 'medium', tags: ['services', 'renewal'], ageDays: 20, lastContactDays: 4, firstResponseHours: 8, activities: 9 },
  { name: 'Sara Wagih', company: 'Cobalt Systems', city: 'Cairo', interest: 'Migrate from Excel sheets', source: 'event', stage: 'won', value: 205000, priority: 'high', tags: ['software'], ageDays: 44, lastContactDays: 9, firstResponseHours: 2, activities: 17 },
  { name: 'Omar Sultan', company: 'Palm Realty', city: 'Hurghada', interest: 'Sales pipeline + reports', source: 'website', stage: 'lost', value: 90000, priority: 'medium', tags: ['real-estate'], ageDays: 61, lastContactDays: 41, firstResponseHours: 12, activities: 6, lostReason: 'Budget frozen this quarter' },
  { name: 'Nourhan Samy', company: 'Skill Bridge', city: 'Cairo', interest: 'Trial class follow-up automation', source: 'linkedin', stage: 'contacted', value: 52000, priority: 'medium', tags: ['training'], ageDays: 4, lastContactDays: 2, firstResponseHours: 4, activities: 4 },
  { name: 'Fady Youssef', company: 'Redline Marketing', city: 'Cairo', interest: 'Agency client pipeline', source: 'referral', stage: 'qualified', value: 110000, priority: 'high', tags: ['marketing'], ageDays: 15, lastContactDays: 1, firstResponseHours: 2, activities: 8 },
  { name: 'Heba Nasser', company: 'Comfort Home Services', city: 'Giza', interest: 'Lead assignment by area', source: 'whatsapp', stage: 'new', value: 45000, priority: 'medium', tags: ['services'], ageDays: 2, lastContactDays: 2, firstResponseHours: null, activities: 2 },
  { name: 'Ali Mansour', company: 'Summit Software House', city: 'Cairo', interest: 'Sales forecasting dashboards', source: 'event', stage: 'negotiation', value: 275000, priority: 'high', tags: ['software', 'enterprise'], ageDays: 26, lastContactDays: 1, firstResponseHours: 3, activities: 15 },
  { name: 'Doaa Helal', company: 'Future Leaders Center', city: 'Sohag', interest: 'Parent follow-ups and reminders', source: 'instagram', stage: 'lost', value: 28000, priority: 'low', tags: ['training'], ageDays: 33, lastContactDays: 22, firstResponseHours: 36, activities: 4, lostReason: 'Went with a free spreadsheet' },
  { name: 'Sameh Wagdy', company: 'North Coast Developments', city: 'Alexandria', interest: 'Enterprise CRM rollout', source: 'referral', stage: 'proposal', value: 640000, priority: 'high', tags: ['real-estate', 'enterprise'], ageDays: 31, lastContactDays: 2, firstResponseHours: 1, activities: 20 },
  { name: 'Ramy Talaat', company: 'Falcon Services Group', city: 'Cairo', interest: 'Maintenance ticket pipeline', source: 'cold_call', stage: 'contacted', value: 99000, priority: 'medium', tags: ['services'], ageDays: 10, lastContactDays: 6, firstResponseHours: 20, activities: 3 },
  { name: 'Ghada Sami', company: 'Beacon Academy', city: 'Tanta', interest: 'Course lead qualification', source: 'website', stage: 'qualified', value: 72000, priority: 'medium', tags: ['training'], ageDays: 12, lastContactDays: 3, firstResponseHours: 5, activities: 6 },
  { name: 'Wael Nabil', company: 'Sigma Software', city: 'Cairo', interest: 'Outbound pipeline + SLA alerts', source: 'linkedin', stage: 'new', value: 160000, priority: 'high', tags: ['software'], ageDays: 1, lastContactDays: 1, firstResponseHours: null, activities: 1 },
];

const activityTitles: Record<string, string[]> = {
  call: ['Discovery call', 'Follow-up call', 'Pricing call', 'Check-in call'],
  email: ['Sent proposal summary', 'Sent pricing sheet', 'Shared case study', 'Answered questions by email'],
  whatsapp: ['WhatsApp follow-up', 'Sent demo recording on WhatsApp', 'Confirmed meeting on WhatsApp'],
  meeting: ['Product demo', 'On-site meeting', 'Team walkthrough', 'Contract review meeting'],
  note: ['Left a note', 'Updated requirements', 'Logged budget range', 'Noted decision maker'],
  form: ['Submitted website form', 'Requested a callback'],
  stage: ['Stage changed'],
  task: ['Completed a follow-up task'],
};

function buildActivities(lead: SeedLead, id: string, seed: number): Activity[] {
  const rand = mulberry32(seed);
  const types = ['call', 'email', 'whatsapp', 'meeting', 'note'] as const;
  const out: Activity[] = [];
  const total = lead.activities;
  for (let i = 0; i < total; i++) {
    const type = types[Math.floor(rand() * types.length)];
    const daysAgo = Math.max(0, Math.round(lead.lastContactDays + (total - i - 1) * (lead.ageDays / Math.max(total, 1)) * 0.9));
    out.push({
      id: `${id}_a${i}`,
      leadId: id,
      type,
      title: activityTitles[type][Math.floor(rand() * activityTitles[type].length)],
      body:
        type === 'note'
          ? 'Logged from the lead timeline. Kept short on purpose so the sales team reads it.'
          : undefined,
      at: Date.now() - daysAgo * DAY,
      actorId: agentIds[Math.floor(rand() * agentIds.length)],
    });
  }
  return out.sort((a, b) => a.at - b.at);
}

export function buildLeads(): Lead[] {
  const now = Date.now();
  return raw.map((l, i) => {
    const id = `lead_${String(i + 1).padStart(3, '0')}`;
    const slug = l.company.toLowerCase().replace(/[^a-z0-9]+/g, '');
    return {
      id,
      name: l.name,
      company: l.company,
      email: `${l.name.split(' ')[0].toLowerCase()}@${slug.slice(0, 18)}.com`,
      phone: `+20 1${Math.floor(10 + (i % 3))} ${String(2000 + i * 37).slice(0, 4)} ${String(1000 + i * 53).slice(0, 4)}`,
      source: l.source,
      ownerId: agentIds[i % agentIds.length],
      stage: l.stage,
      value: l.value,
      priority: l.priority,
      tags: l.tags,
      interest: l.interest,
      createdAt: now - l.ageDays * DAY,
      lastContactAt: now - l.lastContactDays * DAY,
      stageChangedAt: now - Math.max(1, Math.round(l.lastContactDays * 0.8)) * DAY,
      firstResponseHours: l.firstResponseHours,
      lostReason: l.lostReason,
      city: l.city,
    };
  });
}

export function buildActivitiesAll(leads: Lead[]): Record<string, Activity[]> {
  const map: Record<string, Activity[]> = {};
  leads.forEach((lead, i) => {
    map[lead.id] = buildActivities(raw[i], lead.id, 1000 + i * 17);
  });
  return map;
}

export function buildTasks(leads: Lead[]): Task[] {
  const now = Date.now();
  const base: Array<[string, number, Priority, Task['type'], number]> = [
    ['Send revised pricing to North Coast', 3, 'high', 'email', 0],
    ['Call Palm Realty about renewal window', -1, 'medium', 'call', 26],
    ['Demo follow-up with Anchor Realty', 1, 'high', 'meeting', 10],
    ['WhatsApp the brochure to Mentor Academy', 0, 'medium', 'whatsapp', 12],
    ['Ask Skyline Properties for budget range', -2, 'high', 'call', 0],
    ['Confirm proposal review with Elite Property', 2, 'high', 'meeting', 14],
    ['Reminder: chase Nile Real Estate signature', 1, 'high', 'email', 0],
    ['Qualify Bloom Marketing inbound lead', 0, 'medium', 'call', 11],
    ['Send onboarding plan to Velocity Digital', 4, 'low', 'email', 15],
    ['Follow up with Sigma Software after demo', -1, 'high', 'whatsapp', 35],
    ['Re-engage Doaa Helal next quarter', 12, 'low', 'email', 31],
    ['Collect IDs from Cobalt Systems', 5, 'medium', 'email', 25],
  ];
  return base.map(([title, inDays, priority, type, leadIdx], i) => ({
    id: `task_${String(i + 1).padStart(3, '0')}`,
    title,
    leadId: leads[leadIdx]?.id,
    ownerId: agentIds[i % agentIds.length],
    dueAt: now + inDays * DAY + 3600_000 * (9 + (i % 6)),
    done: i === 8,
    priority,
    type,
  }));
}

export const automations: AutomationRule[] = [
  { id: 'auto_1', name: 'No reply in 24 hours', trigger: 'Lead has no reply', condition: 'More than 24 hours since first contact', action: 'Notify the assigned agent + create a follow-up task', active: true, runs: 148, lastRunAt: Date.now() - 3 * 3600_000 },
  { id: 'auto_2', name: 'New website form lead', trigger: 'Website form submitted', condition: 'Source is Website form', action: 'Assign round-robin to Sales Agents and send WhatsApp intro', active: true, runs: 96, lastRunAt: Date.now() - 40 * 60_000 },
  { id: 'auto_3', name: 'Proposal not opened in 3 days', trigger: 'Proposal sent', condition: 'No activity for 3 days', action: 'Send a reminder email template and flag as at-risk', active: true, runs: 41, lastRunAt: Date.now() - 2 * DAY },
  { id: 'auto_4', name: 'High-value lead escalation', trigger: 'Lead created or updated', condition: 'Deal value above 250,000 EGP', action: 'Notify the Sales Manager in-app', active: true, runs: 23, lastRunAt: Date.now() - 8 * 3600_000 },
  { id: 'auto_5', name: 'Stale qualified lead', trigger: 'Stage is Qualified', condition: 'No activity for 7 days', action: 'Reassign to the Sales Manager for review', active: false, runs: 12, lastRunAt: Date.now() - 6 * DAY },
  { id: 'auto_6', name: 'Won deal handover', trigger: 'Stage changed to Won', condition: 'Always', action: 'Create onboarding task and notify the account team', active: true, runs: 8, lastRunAt: Date.now() - 5 * DAY },
];

export const templates: MessageTemplate[] = [
  { id: 'tpl_1', name: 'First touch (WhatsApp)', channel: 'whatsapp', body: 'Hi {{name}}, thanks for reaching out to LeadFlow. I am {{agent}} — when is a good time for a 15-minute call about {{company}}?' },
  { id: 'tpl_2', name: 'No reply nudge', channel: 'whatsapp', body: 'Hi {{name}}, just checking in on my last message. Would a quick demo this week help you decide?' },
  { id: 'tpl_3', name: 'Proposal follow-up (email)', channel: 'email', body: 'Hi {{name}},\n\nSharing the proposal we discussed for {{company}}. It covers the pipeline setup, lead routing and the reports your team asked for.\n\nHappy to walk through it on a call.\n\n{{agent}}' },
  { id: 'tpl_4', name: 'Meeting confirmation (email)', channel: 'email', body: 'Hi {{name}},\n\nConfirming our demo on {{date}}. I will send the meeting link the day before.\n\n{{agent}}' },
];

export const integrations: Integration[] = [
  { id: 'int_website', name: 'Website forms', category: 'Lead capture', description: 'Every form submission lands in Leads with its source and answers attached.', connected: true, detail: '3 forms live · 96 leads this month', logo: 'globe' },
  { id: 'int_whatsapp', name: 'WhatsApp Business', category: 'Messaging', description: 'Send templates, log replies on the timeline and trigger follow-ups.', connected: true, detail: '+20 100 000 0000 connected', logo: 'message' },
  { id: 'int_gmail', name: 'Gmail', category: 'Email', description: 'Two-way sync so every email shows up on the lead timeline.', connected: true, detail: 'sales@leadflow.app synced', logo: 'mail' },
  { id: 'int_slack', name: 'Slack', category: 'Notifications', description: 'Push new leads and SLA breaches to a channel.', connected: false, detail: 'Not connected', logo: 'hash' },
  { id: 'int_sheets', name: 'Google Sheets', category: 'Data', description: 'Import and export lead lists on a schedule.', connected: false, detail: 'Not connected', logo: 'table' },
  { id: 'int_zapier', name: 'Zapier', category: 'Automation', description: 'Connect 5,000+ apps to LeadFlow triggers and actions.', connected: false, detail: 'Not connected', logo: 'zap' },
  { id: 'int_fb', name: 'Meta Lead Ads', category: 'Lead capture', description: 'Pull Facebook and Instagram lead form submissions in real time.', connected: true, detail: '2 campaigns syncing', logo: 'megaphone' },
  { id: 'int_calendar', name: 'Google Calendar', category: 'Scheduling', description: 'Book demos from a lead and keep both calendars in sync.', connected: false, detail: 'Not connected', logo: 'calendar' },
];

export const audit: AuditEntry[] = [
  { id: 'aud_1', at: Date.now() - 25 * 60_000, actorId: 'm_agent1', action: 'Stage changed', target: 'Nile Real Estate', detail: 'Proposal Sent → Negotiation' },
  { id: 'aud_2', at: Date.now() - 70 * 60_000, actorId: 'm_admin', action: 'Role updated', target: 'Menna Ibrahim', detail: 'Sales Agent · invite pending' },
  { id: 'aud_3', at: Date.now() - 3 * 3600_000, actorId: 'm_manager', action: 'Lead reassigned', target: 'Sigma Software', detail: 'Youssef Tarek → Salma Fathy' },
  { id: 'aud_4', at: Date.now() - 6 * 3600_000, actorId: 'm_owner', action: 'Automation enabled', target: 'No reply in 24 hours' },
  { id: 'aud_5', at: Date.now() - 22 * 3600_000, actorId: 'm_admin', action: 'Integration connected', target: 'Gmail' },
  { id: 'aud_6', at: Date.now() - 2 * DAY, actorId: 'm_manager', action: 'Pipeline stage added', target: 'Negotiation' },
  { id: 'aud_7', at: Date.now() - 3 * DAY, actorId: 'm_owner', action: 'Export downloaded', target: 'Leads · 36 rows' },
  { id: 'aud_8', at: Date.now() - 4 * DAY, actorId: 'm_agent2', action: 'Deal marked lost', target: 'Palm Realty', detail: 'Budget frozen this quarter' },
];

export const notifications: Notification[] = [
  { id: 'n_1', title: 'SLA breached', body: 'Skyline Properties has waited 26h without a reply.', at: Date.now() - 18 * 60_000, tone: 'warning', read: false, href: '/leads' },
  { id: 'n_2', title: 'New website lead', body: 'Sigma Software — 160,000 EGP, assigned to Salma Fathy.', at: Date.now() - 42 * 60_000, tone: 'info', read: false, href: '/leads' },
  { id: 'n_3', title: 'Deal won', body: 'Cobalt Systems signed — 205,000 EGP.', at: Date.now() - 5 * 3600_000, tone: 'success', read: false, href: '/pipeline' },
  { id: 'n_4', title: 'Automation ran', body: 'No reply in 24 hours notified 3 agents.', at: Date.now() - 9 * 3600_000, tone: 'info', read: true, href: '/automation' },
];

export function buildWorkspace(): Workspace {
  const leads = buildLeads();
  return {
    leads,
    tasks: buildTasks(leads),
    automations,
    templates,
    members,
    integrations,
    audit,
    notifications,
    settings: {
      company: 'LeadFlow',
      industry: 'Real estate',
      size: '11-50',
      currency: 'EGP',
      timezone: 'Africa/Cairo',
      plan: 'Growth',
      websiteForm: true,
      duplicateCheck: true,
      roundRobin: true,
      slaHours: 24,
    },
    onboarded: true,
  };
}
