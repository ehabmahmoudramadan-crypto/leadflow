'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { ArrowRight, Clock, Copy, Lightbulb, Plus, Trash2, Users, Zap } from 'lucide-react';
import { useDemo, useDemoReady } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn, timeAgo } from '@/lib/utils';

const TRIGGERS = [
  'Lead created',
  'Website form submitted',
  'Stage changed',
  'No activity for 24 hours',
  'Proposal sent',
  'Task overdue',
  'Deal won',
];
const CONDITIONS = [
  'Always',
  'Source is Website form',
  'Deal value above 250,000 EGP',
  'Priority is High',
  'Assigned agent has no activity',
  'No activity for 3 days',
  'No activity for 7 days',
];
const ACTIONS = [
  'Notify the assigned agent',
  'Create a follow-up task',
  'Send a WhatsApp template',
  'Send an email template',
  'Reassign round-robin to Sales Agents',
  'Notify the Sales Manager',
  'Flag the lead as at-risk',
];

export default function AutomationPage() {
  const { state, toggleAutomation, addAutomation, removeAutomation, updateSettings } = useDemo();
  const loading = !useDemoReady();
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({ name: '', trigger: TRIGGERS[0], condition: CONDITIONS[0], action: ACTIONS[0] });

  const active = state.automations.filter((a) => a.active).length;
  const runs = state.automations.reduce((s, a) => s + a.runs, 0);

  const create = () => {
    if (!form.name.trim()) {
      toast.error('Name the rule so the team knows what it does');
      return;
    }
    addAutomation({ ...form, name: form.name.trim(), active: true });
    setOpen(false);
    setForm({ ...form, name: '' });
    toast.success('Automation created', { description: `${form.trigger} → ${form.action}` });
  };

  return (
    <div>
      <PageHeader
        title="Follow-up automation"
        description="Rules that keep follow-ups moving without anyone remembering to check. Every run is logged with its outcome."
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New rule
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: 'Active rules', value: `${active}/${state.automations.length}`, icon: <Zap className="h-4 w-4" />, tone: 'bg-primary-50 text-primary' },
          { label: 'Runs all time', value: runs.toLocaleString(), icon: <ArrowRight className="h-4 w-4" />, tone: 'bg-accent-50 text-accent-600' },
          { label: 'Hours saved this month', value: '38h', icon: <Clock className="h-4 w-4" />, tone: 'bg-warning-50 text-warning-600' },
        ].map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06, duration: 0.3 }}
          >
            <Card className="flex items-center gap-3 p-4">
              <span className={cn('flex h-9 w-9 items-center justify-center rounded-lg', s.tone)}>{s.icon}</span>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-slate-500">{s.label}</p>
                <p className="text-lg font-semibold leading-tight text-navy-800">{loading ? '—' : s.value}</p>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {loading && <Skeleton className="h-40 w-full" />}
          {!loading &&
            state.automations.map((rule, i) => (
              <motion.div
                key={rule.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04, duration: 0.25 }}
              >
                <Card className={cn('p-4 transition-all', rule.active ? 'border-slate-200/80' : 'bg-slate-50/60 opacity-80')}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-[13px] font-semibold text-navy-800">{rule.name}</p>
                        <Badge variant={rule.active ? 'success' : 'muted'}>{rule.active ? 'Active' : 'Paused'}</Badge>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">WHEN {rule.trigger}</span>
                        <ArrowRight className="h-3 w-3 text-slate-400" />
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">IF {rule.condition}</span>
                        <ArrowRight className="h-3 w-3 text-slate-400" />
                        <span className="rounded bg-primary-50 px-1.5 py-0.5 font-medium text-primary-700">THEN {rule.action}</span>
                      </div>
                      <p className="mt-2 text-[10.5px] text-slate-400">
                        {rule.runs} runs · last {rule.lastRunAt ? timeAgo(rule.lastRunAt) : 'never'}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Switch
                        checked={rule.active}
                        onCheckedChange={() => {
                          toggleAutomation(rule.id);
                          toast(rule.active ? 'Rule paused' : 'Rule enabled', { description: rule.name });
                        }}
                        aria-label={`Toggle ${rule.name}`}
                      />
                      <button
                        onClick={() => {
                          removeAutomation(rule.id);
                          toast('Rule deleted', { description: rule.name });
                        }}
                        aria-label="Delete rule"
                        className="rounded p-1 text-slate-300 transition-colors hover:bg-danger-50 hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-primary" /> Lead distribution
              </CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">How new leads reach an agent</p>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[12px] font-medium text-navy-800">Round-robin assignment</p>
                  <p className="text-[11px] text-slate-500">New leads rotate across Sales Agents</p>
                </div>
                <Switch checked={state.settings.roundRobin} onCheckedChange={(v) => updateSettings({ roundRobin: v })} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[12px] font-medium text-navy-800">Duplicate check</p>
                  <p className="text-[11px] text-slate-500">Flag matching email or phone on import</p>
                </div>
                <Switch checked={state.settings.duplicateCheck} onCheckedChange={(v) => updateSettings({ duplicateCheck: v })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sla">Reply SLA (hours)</Label>
                <Input
                  id="sla"
                  type="number"
                  min={1}
                  max={72}
                  value={state.settings.slaHours}
                  onChange={(e) => updateSettings({ slaHours: Number(e.target.value) || 24 })}
                />
                <p className="text-[10.5px] text-slate-500">Breaches show on Tasks and notify the assigned agent.</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Message templates</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">Variables fill from the lead record</p>
            </CardHeader>
            <CardContent className="space-y-2">
              {state.templates.map((t) => (
                <div key={t.id} className="rounded-lg border border-slate-100 p-2.5 transition-colors hover:border-slate-200">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[12px] font-medium text-navy-800">{t.name}</p>
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(t.body);
                        toast.success('Template copied', { description: t.name });
                      }}
                      aria-label="Copy template"
                      className="rounded p-1 text-slate-300 transition-colors hover:bg-slate-100 hover:text-primary"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">{t.body}</p>
                  <Badge variant={t.channel === 'whatsapp' ? 'success' : 'default'} className="mt-1.5">
                    {t.channel}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-primary/30 bg-gradient-to-br from-primary-50 to-white">
            <CardContent className="p-4">
              <p className="flex items-center gap-1.5 text-[12px] font-semibold text-navy-800">
                <Lightbulb className="h-3.5 w-3.5 text-primary" /> Suggested next rule
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                {state.leads.filter((l) => l.stage === 'proposal').length} proposals are open. A rule that nudges the agent after 3 quiet days usually
                recovers 1 in 5.
              </p>
              <Button
                size="sm"
                variant="outline"
                className="mt-2 w-full"
                onClick={() => {
                  addAutomation({
                    name: 'Proposal follow-up after 3 quiet days',
                    trigger: 'Proposal sent',
                    condition: 'No activity for 3 days',
                    action: 'Send an email template',
                    active: true,
                  });
                  toast.success('Rule added', { description: 'Proposal follow-up after 3 quiet days' });
                }}
              >
                Add this rule
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>New automation rule</DialogTitle>
            <DialogDescription>Pick a trigger, a condition and an action. Rules run on the server in production.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="rule-name">Rule name</Label>
              <Input id="rule-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nudge the agent after 24 quiet hours" />
            </div>
            <div className="space-y-1.5">
              <Label>When</Label>
              <Select value={form.trigger} onValueChange={(v) => setForm({ ...form, trigger: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TRIGGERS.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>If</Label>
              <Select value={form.condition} onValueChange={(v) => setForm({ ...form, condition: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CONDITIONS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Then</Label>
              <Select value={form.action} onValueChange={(v) => setForm({ ...form, action: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ACTIONS.map((a) => (
                    <SelectItem key={a} value={a}>
                      {a}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={create}>Create rule</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
