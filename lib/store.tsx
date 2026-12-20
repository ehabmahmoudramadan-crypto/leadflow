'use client';

import * as React from 'react';
import type { Session } from '@supabase/supabase-js';
import { getSupabase, supabaseConfigured } from './supabase/client';
import { scoreLead } from './scoring';
import { STAGES } from './types';
import { automations as defaultAutomations, integrations as defaultIntegrations, templates as defaultTemplates } from './seed';
import type {
  Activity,
  ActivityType,
  AutomationRule,
  CompanySettings,
  Integration,
  Lead,
  Member,
  Notification,
  Role,
  Stage,
  Task,
} from './types';

export type DemoState = {
  leads: Lead[];
  tasks: Task[];
  automations: AutomationRule[];
  templates: typeof defaultTemplates;
  members: Member[];
  integrations: Integration[];
  audit: { id: string; at: number; actorId: string; action: string; target: string; detail?: string }[];
  notifications: Notification[];
  settings: CompanySettings;
  onboarded: boolean;
  activities: Record<string, Activity[]>;
};

type Profile = { id: string; orgId: string; name: string; email: string; role: Role };

type NewLeadInput = {
  name: string;
  company: string;
  email: string;
  phone: string;
  source: Lead['source'];
  value: number;
  priority: Lead['priority'];
  interest: string;
  tags: string[];
  ownerId: string;
  city?: string;
};

type DemoContextValue = {
  state: DemoState;
  ready: boolean;
  loadingError: string | null;
  session: Session | null;
  profile: Profile | null;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (input: { name: string; email: string; password: string; company: string }) => Promise<{ error: string | null; needsConfirm: boolean }>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  updatePassword: (password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  seedDemo: () => Promise<{ error: string | null; inserted: number }>;
  reload: () => Promise<void>;
  addLead: (input: NewLeadInput) => Lead;
  findDuplicate: (input: { email?: string; phone?: string }, excludeId?: string) => Lead | null;
  updateLead: (id: string, patch: Partial<Lead>) => void;
  moveStage: (id: string, stage: Stage, lostReason?: string) => void;
  addActivity: (leadId: string, type: ActivityType, title: string, body?: string) => void;
  addTask: (task: Omit<Task, 'id'>) => void;
  toggleTask: (id: string) => void;
  removeTask: (id: string) => void;
  addAutomation: (rule: Omit<AutomationRule, 'id' | 'runs' | 'lastRunAt'>) => void;
  toggleAutomation: (id: string) => void;
  removeAutomation: (id: string) => void;
  inviteMember: (input: { name: string; email: string; role: Role }) => void;
  updateMemberRole: (id: string, role: Role) => void;
  removeMember: (id: string) => void;
  toggleIntegration: (id: string) => void;
  updateSettings: (patch: Partial<CompanySettings>) => void;
  completeOnboarding: (company: string, industry: string, size: string) => void;
  markAllRead: () => void;
  dismissNotification: (id: string) => void;
  resetDemo: () => void;
  activityCount: (leadId: string) => number;
  scoreFor: (lead: Lead) => ReturnType<typeof scoreLead>;
  stageLabel: (id: Stage) => string;
};

const emptyState: DemoState = {
  leads: [],
  tasks: [],
  automations: [],
  templates: defaultTemplates,
  members: [],
  integrations: defaultIntegrations,
  audit: [],
  notifications: [],
  settings: {
    company: 'Your workspace',
    industry: 'Real estate',
    size: '11-50',
    currency: 'EGP',
    timezone: 'Africa/Cairo',
    plan: 'Growth',
    websiteForm: true,
    duplicateCheck: true,
    roundRobin: true,
    slaHours: 24,
    stageLabels: {},
  },
  onboarded: false,
  activities: {},
};

const DemoContext = React.createContext<DemoContextValue | null>(null);

const ms = (iso: string | null | undefined) => (iso ? new Date(iso).getTime() : Date.now());
const iso = (value: number) => new Date(value).toISOString();
const uid = () => (globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `id-${Math.random().toString(36).slice(2)}`);

type Row = Record<string, any>;

const toLead = (r: Row): Lead => ({
  id: r.id,
  name: r.name,
  company: r.company ?? '',
  email: r.email ?? '',
  phone: r.phone ?? '',
  source: r.source,
  ownerId: r.owner_id ?? '',
  stage: r.stage_key as Stage,
  value: Number(r.value ?? 0),
  priority: r.priority,
  tags: r.tags ?? [],
  interest: r.interest ?? '',
  createdAt: ms(r.created_at),
  lastContactAt: ms(r.last_contact_at),
  stageChangedAt: ms(r.stage_changed_at),
  firstResponseHours: r.first_response_hours ?? null,
  lostReason: r.lost_reason ?? undefined,
  city: r.city ?? '',
});

const toActivity = (r: Row): Activity => ({
  id: r.id,
  leadId: r.lead_id,
  type: r.type as ActivityType,
  title: r.title,
  body: r.body ?? undefined,
  at: ms(r.created_at),
  actorId: r.actor_id ?? '',
});

const toTask = (r: Row): Task => ({
  id: r.id,
  title: r.title,
  leadId: r.lead_id ?? undefined,
  ownerId: r.owner_id ?? '',
  dueAt: ms(r.due_at),
  done: Boolean(r.done),
  priority: r.priority,
  type: r.type,
});

const toAutomation = (r: Row): AutomationRule => ({
  id: r.id,
  name: r.name,
  trigger: r.trigger,
  condition: r.condition,
  action: r.action,
  active: Boolean(r.active),
  runs: r.runs ?? 0,
  lastRunAt: r.last_run_at ? ms(r.last_run_at) : null,
});

const toMember = (r: Row): Member => ({
  id: r.id,
  name: r.full_name ?? r.email ?? 'Member',
  email: r.email ?? '',
  role: r.role,
  status: r.status,
  lastActiveAt: ms(r.created_at),
  color: r.colour ?? '#2563EB',
});

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<DemoState>(emptyState);
  const [ready, setReady] = React.useState(false);
  const [loadingError, setLoadingError] = React.useState<string | null>(null);
  const [session, setSession] = React.useState<Session | null>(null);
  const [profile, setProfile] = React.useState<Profile | null>(null);

  const supabase = React.useMemo(() => (supabaseConfigured ? getSupabase() : null), []);

  const loadWorkspace = React.useCallback(
    async (currentSession: Session | null) => {
      if (!supabase) {
        setLoadingError('Supabase is not configured for this build.');
        setReady(true);
        return;
      }
      if (!currentSession) {
        setState(emptyState);
        setProfile(null);
        setReady(true);
        return;
      }
      const [profRes, orgRes, leadsRes, actsRes, tasksRes, autosRes, auditRes] = await Promise.all([
        supabase.from('lf_profiles').select('*').eq('id', currentSession.user.id).maybeSingle(),
        supabase.from('lf_organisations').select('*').limit(1).maybeSingle(),
        supabase.from('lf_leads').select('*').order('created_at', { ascending: false }),
        supabase.from('lf_activities').select('*').order('created_at', { ascending: false }).limit(2000),
        supabase.from('lf_tasks').select('*').order('due_at', { ascending: true }),
        supabase.from('lf_automations').select('*').order('created_at', { ascending: true }),
        supabase.from('lf_audit_log').select('*').order('created_at', { ascending: false }).limit(100),
      ]);

      const firstError =
        profRes.error ?? orgRes.error ?? leadsRes.error ?? actsRes.error ?? tasksRes.error ?? autosRes.error ?? auditRes.error;
      if (firstError) {
        setLoadingError(firstError.message);
        setReady(true);
        return;
      }

      const org = orgRes.data as Row | null;
      const me = profRes.data as Row | null;
      if (me) {
        setProfile({ id: me.id, orgId: me.org_id, name: me.full_name ?? me.email, email: me.email, role: me.role });
      }

      const membersRes = await supabase.from('lf_profiles').select('*').order('created_at', { ascending: true });
      const members = ((membersRes.data as Row[]) ?? []).map(toMember);
      const leads = ((leadsRes.data as Row[]) ?? []).map(toLead);
      const activities: Record<string, Activity[]> = {};
      ((actsRes.data as Row[]) ?? []).forEach((row) => {
        const activity = toActivity(row);
        activities[activity.leadId] = [...(activities[activity.leadId] ?? []), activity];
      });

      setState({
        leads,
        tasks: ((tasksRes.data as Row[]) ?? []).map(toTask),
        automations: ((autosRes.data as Row[]) ?? []).map(toAutomation),
        templates: defaultTemplates,
        members,
        integrations: state.integrations.length ? state.integrations : defaultIntegrations,
        audit: ((auditRes.data as Row[]) ?? []).map((r) => ({
          id: r.id,
          at: ms(r.created_at),
          actorId: r.actor_id ?? '',
          action: r.action,
          target: r.target ?? '',
          detail: r.detail ?? undefined,
        })),
        notifications: state.notifications,
        settings: {
          company: org?.name ?? 'Your workspace',
          industry: org?.industry ?? 'Real estate',
          size: org?.size ?? '11-50',
          currency: org?.currency ?? 'EGP',
          timezone: org?.timezone ?? 'Africa/Cairo',
          plan: (org?.plan as CompanySettings['plan']) ?? 'Growth',
          websiteForm: org?.website_form ?? true,
          formKey: (org?.public_form_key as string | undefined) ?? undefined,
          duplicateCheck: org?.duplicate_check ?? true,
          roundRobin: org?.round_robin ?? true,
          slaHours: org?.sla_hours ?? 24,
          stageLabels: (org?.stage_labels as Record<string, string>) ?? {},
          demo: Boolean(org?.demo),
        },
        onboarded: Boolean(org),
        activities,
      });
      setLoadingError(null);
      setReady(true);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [supabase],
  );

  React.useEffect(() => {
    if (!supabase) {
      setLoadingError('Supabase is not configured for this build.');
      setReady(true);
      return;
    }
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      setSession(data.session);
      void loadWorkspace(data.session);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      void loadWorkspace(next);
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [supabase, loadWorkspace]);

  const orgId = profile?.orgId ?? null;
  const actorId = profile?.id ?? null;

  const logAudit = React.useCallback(
    (action: string, target: string, detail?: string) => {
      if (!supabase || !orgId || !actorId) return;
      void supabase.from('lf_audit_log').insert({ org_id: orgId, actor_id: actorId, action, target, detail });
    },
    [supabase, orgId, actorId],
  );

  const value = React.useMemo<DemoContextValue>(() => {
    const activityCount = (leadId: string) => state.activities[leadId]?.length ?? 0;
    const write = (fn: () => PromiseLike<{ error: { message: string } | null }>) => {
      void Promise.resolve(fn()).then((res) => {
        if (res?.error) setLoadingError(res.error.message);
      });
    };

    return {
      state,
      ready,
      loadingError,
      session,
      profile,
      activityCount,
      scoreFor: (lead: Lead) => scoreLead(lead, activityCount(lead.id)),
      stageLabel: (id: Stage) => state.settings.stageLabels?.[id] ?? STAGES.find((s) => s.id === id)?.label ?? id,

      signIn: async (email, password) => {
        if (!supabase) return { error: 'Supabase is not configured' };
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        return { error: error?.message ?? null };
      },
      signUp: async ({ name, email, password, company }) => {
        if (!supabase) return { error: 'Supabase is not configured', needsConfirm: false };
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name, company } },
        });
        if (error) return { error: error.message, needsConfirm: false };
        return { error: null, needsConfirm: !data.session };
      },
      resetPassword: async (email) => {
        if (!supabase) return { error: 'Supabase is not configured' };
        const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
        const redirectTo = `${window.location.origin}${base}/reset-password/`;
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
        if (error) return { error: error.message };
        return { error: null };
      },
      updatePassword: async (password) => {
        if (!supabase) return { error: 'Supabase is not configured' };
        const { error } = await supabase.auth.updateUser({ password });
        if (error) return { error: error.message };
        return { error: null };
      },
      signOut: async () => {
        if (!supabase) return;
        await supabase.auth.signOut();
        setState(emptyState);
        setProfile(null);
      },
      seedDemo: async () => {
        if (!supabase) return { error: 'Supabase is not configured', inserted: 0 };
        const { data, error } = await supabase.rpc('lf_seed_demo');
        if (error) return { error: error.message, inserted: 0 };
        await loadWorkspace(session);
        return { error: null, inserted: Number(data ?? 0) };
      },
      reload: async () => loadWorkspace(session),

      findDuplicate: (input, excludeId) => {
        const email = (input.email ?? '').trim().toLowerCase();
        const phone = (input.phone ?? '').replace(/[^0-9]/g, '');
        return (
          state.leads.find(
            (l) =>
              l.id !== excludeId &&
              ((email.length > 3 && (l.email ?? '').trim().toLowerCase() === email) ||
                (phone.length >= 7 && (l.phone ?? '').replace(/[^0-9]/g, '') === phone)),
          ) ?? null
        );
      },
      addLead: (input) => {
        const lead: Lead = {
          id: uid(),
          name: input.name,
          company: input.company,
          email: input.email,
          phone: input.phone,
          source: input.source,
          ownerId: input.ownerId,
          stage: 'new',
          value: input.value,
          priority: input.priority,
          tags: input.tags,
          interest: input.interest,
          createdAt: Date.now(),
          lastContactAt: Date.now(),
          stageChangedAt: Date.now(),
          firstResponseHours: null,
          city: input.city || 'Cairo',
        };
        setState((prev) => ({
          ...prev,
          leads: [lead, ...prev.leads],
          activities: {
            ...prev.activities,
            [lead.id]: [
              {
                id: uid(),
                leadId: lead.id,
                type: 'note',
                title: 'Lead created manually',
                body: `Added by ${profile?.name ?? 'the team'}`,
                at: Date.now(),
                actorId: actorId ?? '',
              },
            ],
          },
        }));
        if (supabase && orgId) {
          write(() =>
            supabase.from('lf_leads').insert({
              id: lead.id,
              org_id: orgId,
              name: lead.name,
              company: lead.company,
              email: lead.email,
              phone: lead.phone,
              city: lead.city,
              source: lead.source,
              owner_id: lead.ownerId || null,
              stage_key: 'new',
              value: lead.value,
              priority: lead.priority,
              tags: lead.tags,
              interest: lead.interest,
            }),
          );
          write(() =>
            supabase.from('lf_activities').insert({
              org_id: orgId,
              lead_id: lead.id,
              type: 'note',
              title: 'Lead created manually',
              actor_id: actorId,
            }),
          );
          logAudit('Lead created', lead.company, `${lead.name} · ${lead.source}`);
        }
        return lead;
      },

      updateLead: (id, patch) => {
        setState((prev) => ({ ...prev, leads: prev.leads.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));
        if (!supabase) return;
        const row: Row = {};
        if (patch.name !== undefined) row.name = patch.name;
        if (patch.company !== undefined) row.company = patch.company;
        if (patch.email !== undefined) row.email = patch.email;
        if (patch.phone !== undefined) row.phone = patch.phone;
        if (patch.ownerId !== undefined) row.owner_id = patch.ownerId;
        if (patch.value !== undefined) row.value = patch.value;
        if (patch.priority !== undefined) row.priority = patch.priority;
        if (patch.interest !== undefined) row.interest = patch.interest;
        if (patch.tags !== undefined) row.tags = patch.tags;
        if (Object.keys(row).length) write(() => supabase.from('lf_leads').update(row).eq('id', id));
      },

      moveStage: (id, stage, lostReason) => {
        const lead = state.leads.find((l) => l.id === id);
        if (!lead || lead.stage === stage) return;
        const activity: Activity = {
          id: uid(),
          leadId: id,
          type: 'stage',
          title: `Stage changed to ${stage}`,
          body: lostReason ? `Lost reason: ${lostReason}` : undefined,
          at: Date.now(),
          actorId: actorId ?? '',
        };
        setState((prev) => ({
          ...prev,
          leads: prev.leads.map((l) =>
            l.id === id
              ? { ...l, stage, stageChangedAt: Date.now(), lastContactAt: Date.now(), lostReason: stage === 'lost' ? lostReason : undefined }
              : l,
          ),
          activities: { ...prev.activities, [id]: [...(prev.activities[id] ?? []), activity] },
        }));
        if (supabase) {
          write(() =>
            supabase
              .from('lf_leads')
              .update({
                stage_key: stage,
                stage_changed_at: iso(Date.now()),
                last_contact_at: iso(Date.now()),
                lost_reason: stage === 'lost' ? lostReason ?? null : null,
              })
              .eq('id', id),
          );
          if (orgId) {
            write(() =>
              supabase.from('lf_activities').insert({
                org_id: orgId,
                lead_id: id,
                type: 'stage',
                title: `Stage changed to ${stage}`,
                body: lostReason ? `Lost reason: ${lostReason}` : null,
                actor_id: actorId,
              }),
            );
          }
          logAudit('Stage changed', lead.company, `${lead.stage} → ${stage}`);
        }
      },

      addActivity: (leadId, type, title, body) => {
        const activity: Activity = { id: uid(), leadId, type, title, body, at: Date.now(), actorId: actorId ?? '' };
        setState((prev) => ({
          ...prev,
          leads: prev.leads.map((l) =>
            l.id === leadId ? { ...l, lastContactAt: Date.now(), firstResponseHours: l.firstResponseHours ?? 2 } : l,
          ),
          activities: { ...prev.activities, [leadId]: [...(prev.activities[leadId] ?? []), activity] },
        }));
        if (supabase && orgId) {
          write(() =>
            supabase.from('lf_activities').insert({ org_id: orgId, lead_id: leadId, type, title, body: body ?? null, actor_id: actorId }),
          );
          write(() => supabase.from('lf_leads').update({ last_contact_at: iso(Date.now()) }).eq('id', leadId));
          const lead = state.leads.find((l) => l.id === leadId);
          logAudit('Activity logged', lead?.company ?? leadId, `${type}: ${title}`);
        }
      },

      addTask: (task) => {
        const created: Task = { ...task, id: uid() };
        setState((prev) => ({ ...prev, tasks: [created, ...prev.tasks] }));
        if (supabase && orgId) {
          write(() =>
            supabase.from('lf_tasks').insert({
              id: created.id,
              org_id: orgId,
              lead_id: created.leadId ?? null,
              owner_id: created.ownerId || null,
              title: created.title,
              type: created.type,
              priority: created.priority,
              done: created.done,
              due_at: iso(created.dueAt),
            }),
          );
        }
      },
      toggleTask: (taskId) => {
        const task = state.tasks.find((t) => t.id === taskId);
        setState((prev) => ({ ...prev, tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)) }));
        if (supabase && task) write(() => supabase.from('lf_tasks').update({ done: !task.done }).eq('id', taskId));
      },
      removeTask: (taskId) => {
        setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== taskId) }));
        if (supabase) write(() => supabase.from('lf_tasks').delete().eq('id', taskId));
      },

      addAutomation: (rule) => {
        const created: AutomationRule = { ...rule, id: uid(), runs: 0, lastRunAt: null };
        setState((prev) => ({ ...prev, automations: [created, ...prev.automations] }));
        if (supabase && orgId) {
          write(() =>
            supabase.from('lf_automations').insert({
              id: created.id,
              org_id: orgId,
              name: created.name,
              trigger: created.trigger,
              condition: created.condition,
              action: created.action,
              active: created.active,
            }),
          );
          logAudit('Automation created', created.name);
        }
      },
      toggleAutomation: (id) => {
        const rule = state.automations.find((r) => r.id === id);
        setState((prev) => ({ ...prev, automations: prev.automations.map((r) => (r.id === id ? { ...r, active: !r.active } : r)) }));
        if (supabase && rule) write(() => supabase.from('lf_automations').update({ active: !rule.active }).eq('id', id));
      },
      removeAutomation: (id) => {
        setState((prev) => ({ ...prev, automations: prev.automations.filter((r) => r.id !== id) }));
        if (supabase) write(() => supabase.from('lf_automations').delete().eq('id', id));
      },

      inviteMember: ({ name, email, role }) => {
        const member: Member = { id: uid(), name, email, role, status: 'invited', lastActiveAt: Date.now(), color: '#0EA5E9' };
        setState((prev) => ({ ...prev, members: [...prev.members, member] }));
        if (supabase && orgId) {
          write(() =>
            supabase.from('lf_profiles').insert({ id: member.id, org_id: orgId, full_name: name, email, role, status: 'invited', colour: '#0EA5E9' }),
          );
          logAudit('Member invited', name, `${role} · ${email}`);
        }
      },
      updateMemberRole: (id, role) => {
        setState((prev) => ({ ...prev, members: prev.members.map((m) => (m.id === id ? { ...m, role } : m)) }));
        if (supabase) write(() => supabase.from('lf_profiles').update({ role }).eq('id', id));
      },
      removeMember: (id) => {
        setState((prev) => ({ ...prev, members: prev.members.filter((m) => m.id !== id) }));
        if (supabase) write(() => supabase.from('lf_profiles').delete().eq('id', id));
      },

      toggleIntegration: (id) => {
        // Integrations are configuration placeholders in this build: the OAuth
        // handshakes for Gmail, Slack and Meta are not implemented, so the state
        // is local to the browser and nothing claims a live connection.
        setState((prev) => ({
          ...prev,
          integrations: prev.integrations.map((i) =>
            i.id === id ? { ...i, connected: !i.connected, detail: !i.connected ? 'Configured for this workspace' : 'Not connected' } : i,
          ),
        }));
      },

      updateSettings: (patch) => {
        setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
        if (!supabase || !orgId) return;
        const row: Row = {};
        if (patch.company !== undefined) row.name = patch.company;
        if (patch.industry !== undefined) row.industry = patch.industry;
        if (patch.size !== undefined) row.size = patch.size;
        if (patch.currency !== undefined) row.currency = patch.currency;
        if (patch.timezone !== undefined) row.timezone = patch.timezone;
        if (patch.plan !== undefined) row.plan = patch.plan;
        if (patch.slaHours !== undefined) row.sla_hours = patch.slaHours;
        if (patch.websiteForm !== undefined) row.website_form = patch.websiteForm;
        if (patch.duplicateCheck !== undefined) row.duplicate_check = patch.duplicateCheck;
        if (patch.roundRobin !== undefined) row.round_robin = patch.roundRobin;
        if (patch.stageLabels !== undefined) row.stage_labels = patch.stageLabels;
        if (Object.keys(row).length) write(() => supabase.from('lf_organisations').update(row).eq('id', orgId));
      },

      completeOnboarding: (company, industry, size) => {
        setState((prev) => ({ ...prev, onboarded: true, settings: { ...prev.settings, company, industry, size } }));
        if (supabase && orgId) write(() => supabase.from('lf_organisations').update({ name: company, industry, size }).eq('id', orgId));
      },

      markAllRead: () => setState((prev) => ({ ...prev, notifications: prev.notifications.map((n) => ({ ...n, read: true })) })),
      dismissNotification: (id) => setState((prev) => ({ ...prev, notifications: prev.notifications.filter((n) => n.id !== id) })),
      resetDemo: () => {
        if (!supabase || !orgId) return;
        void (async () => {
          await supabase.from('lf_activities').delete().eq('org_id', orgId);
          await supabase.from('lf_tasks').delete().eq('org_id', orgId);
          await supabase.from('lf_leads').delete().eq('org_id', orgId);
          await loadWorkspace(session);
        })();
      },
    };
  }, [state, ready, loadingError, session, profile, supabase, orgId, actorId, logAudit, loadWorkspace]);

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const ctx = React.useContext(DemoContext);
  if (!ctx) throw new Error('useDemo must be used inside DemoProvider');
  return ctx;
}

export function useDemoReady(delay = 200) {
  const { ready } = useDemo();
  const [shown, setShown] = React.useState(false);
  React.useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => setShown(true), delay);
    return () => clearTimeout(t);
  }, [ready, delay]);
  return shown;
}
