export type Stage = 'new' | 'contacted' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';

export type LeadSource =
  | 'website'
  | 'referral'
  | 'whatsapp'
  | 'instagram'
  | 'linkedin'
  | 'event'
  | 'cold_call'
  | 'import';

export type Priority = 'low' | 'medium' | 'high';

export type Role = 'owner' | 'admin' | 'manager' | 'agent';

export type ActivityType = 'note' | 'call' | 'email' | 'whatsapp' | 'meeting' | 'stage' | 'form' | 'task';

export interface Activity {
  id: string;
  leadId: string;
  type: ActivityType;
  title: string;
  body?: string;
  at: number;
  actorId: string;
}

export interface Lead {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  source: LeadSource;
  ownerId: string;
  stage: Stage;
  value: number;
  priority: Priority;
  tags: string[];
  interest: string;
  createdAt: number;
  lastContactAt: number;
  stageChangedAt: number;
  firstResponseHours: number | null;
  lostReason?: string;
  city: string;
}

export interface Task {
  id: string;
  title: string;
  leadId?: string;
  ownerId: string;
  dueAt: number;
  done: boolean;
  priority: Priority;
  type: 'call' | 'email' | 'whatsapp' | 'meeting' | 'followup';
}

export interface AutomationRule {
  id: string;
  name: string;
  trigger: string;
  condition: string;
  action: string;
  active: boolean;
  runs: number;
  lastRunAt: number | null;
}

export interface MessageTemplate {
  id: string;
  name: string;
  channel: 'whatsapp' | 'email';
  body: string;
}

export interface Member {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: 'active' | 'invited';
  lastActiveAt: number;
  color: string;
}

export interface Integration {
  id: string;
  name: string;
  category: string;
  description: string;
  connected: boolean;
  detail: string;
  logo: string;
}

export interface AuditEntry {
  id: string;
  at: number;
  actorId: string;
  action: string;
  target: string;
  detail?: string;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  at: number;
  tone: 'info' | 'warning' | 'success';
  read: boolean;
  href?: string;
}

export interface CompanySettings {
  company: string;
  industry: string;
  size: string;
  currency: string;
  timezone: string;
  plan: 'Starter' | 'Growth' | 'Scale';
  websiteForm: boolean;
  formKey?: string;
  duplicateCheck: boolean;
  roundRobin: boolean;
  slaHours: number;
  stageLabels?: Record<string, string>;
  demo?: boolean;
}

export interface Workspace {
  leads: Lead[];
  tasks: Task[];
  automations: AutomationRule[];
  templates: MessageTemplate[];
  members: Member[];
  integrations: Integration[];
  audit: AuditEntry[];
  notifications: Notification[];
  settings: CompanySettings;
  onboarded: boolean;
}

export const STAGES: { id: Stage; label: string; tone: string }[] = [
  { id: 'new', label: 'New Lead', tone: 'slate' },
  { id: 'contacted', label: 'Contacted', tone: 'blue' },
  { id: 'qualified', label: 'Qualified', tone: 'indigo' },
  { id: 'proposal', label: 'Proposal Sent', tone: 'violet' },
  { id: 'negotiation', label: 'Negotiation', tone: 'amber' },
  { id: 'won', label: 'Won', tone: 'emerald' },
  { id: 'lost', label: 'Lost', tone: 'rose' },
];

export const SOURCE_LABELS: Record<LeadSource, string> = {
  website: 'Website form',
  referral: 'Referral',
  whatsapp: 'WhatsApp',
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  event: 'Event',
  cold_call: 'Cold call',
  import: 'Excel import',
};

export const ROLE_LABELS: Record<Role, string> = {
  owner: 'Owner',
  admin: 'Admin',
  manager: 'Sales Manager',
  agent: 'Sales Agent',
};
