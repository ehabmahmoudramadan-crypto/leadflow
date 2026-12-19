'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { Building2, CreditCard, GripVertical, RotateCcw, Save, Settings2, Sparkles } from 'lucide-react';
import { useDemo } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { STAGES } from '@/lib/types';
import { cn } from '@/lib/utils';

const PLANS = [
  { name: 'Starter' as const, price: 'EGP 1,900', seats: '3 seats', features: ['1,000 leads', 'Pipeline & tasks', 'Email support'] },
  { name: 'Growth' as const, price: 'EGP 4,500', seats: '10 seats', features: ['25,000 leads', 'Automation rules', 'Reports & audit log', 'WhatsApp templates'] },
  { name: 'Scale' as const, price: 'EGP 9,900', seats: 'Unlimited', features: ['Unlimited leads', 'Custom roles', 'API & webhooks', 'Priority support'] },
];

export default function SettingsPage() {
  const { state, updateSettings, resetDemo, seedDemo } = useDemo();
  const s = state.settings;
  const [company, setCompany] = React.useState(s.company);
  const [industry, setIndustry] = React.useState(s.industry);
  const [size, setSize] = React.useState(s.size);
  const [labels, setLabels] = React.useState<Record<string, string>>(s.stageLabels ?? {});

  const saveCompany = () => {
    updateSettings({ company, industry, size });
    toast.success('Company details saved');
  };

  const saveStages = () => {
    updateSettings({ stageLabels: labels });
    toast.success('Pipeline stages updated', { description: 'The board and reports use the new names.' });
  };

  return (
    <div>
      <PageHeader title="Settings" description="Company profile, pipeline stages, notifications and the plan you are on." />

      <Tabs defaultValue="company">
        <TabsList className="flex-wrap">
          <TabsTrigger value="company">
            <Building2 className="h-3 w-3" /> Company
          </TabsTrigger>
          <TabsTrigger value="pipeline">
            <Settings2 className="h-3 w-3" /> Pipeline
          </TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="billing">
            <CreditCard className="h-3 w-3" /> Plan & billing
          </TabsTrigger>
        </TabsList>

        <TabsContent value="company" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Company profile</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">Used on invoices, exports and the workspace switcher</p>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="company-name">Company name</Label>
                  <Input id="company-name" value={company} onChange={(e) => setCompany(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Industry</Label>
                  <Select value={industry} onValueChange={setIndustry}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {['Real estate', 'Training & courses', 'Marketing agency', 'Services & maintenance', 'Software', 'Other'].map((i) => (
                        <SelectItem key={i} value={i}>
                          {i}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Team size</Label>
                  <Select value={size} onValueChange={setSize}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {['1-10', '11-50', '51-200', '200+'].map((v) => (
                        <SelectItem key={v} value={v}>
                          {v} people
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Currency</Label>
                  <Select value={s.currency} onValueChange={(v) => updateSettings({ currency: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {['EGP', 'USD', 'SAR', 'AED'].map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Timezone</Label>
                  <Select value={s.timezone} onValueChange={(v) => updateSettings({ timezone: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {['Africa/Cairo', 'Asia/Riyadh', 'Asia/Dubai', 'Europe/London'].map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sla-hours">Reply SLA (hours)</Label>
                  <Input
                    id="sla-hours"
                    type="number"
                    value={s.slaHours}
                    onChange={(e) => updateSettings({ slaHours: Number(e.target.value) || 24 })}
                  />
                </div>
              </div>
              <Button size="sm" onClick={saveCompany}>
                <Save className="h-3.5 w-3.5" /> Save changes
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Lead intake</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[12px] font-medium text-navy-800">Accept website form leads</p>
                  <p className="text-[11px] text-slate-500">Forms post to the webhook in Integrations</p>
                </div>
                <Switch checked={s.websiteForm} onCheckedChange={(v) => updateSettings({ websiteForm: v })} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[12px] font-medium text-navy-800">Duplicate detection</p>
                  <p className="text-[11px] text-slate-500">Compare email and phone on every entry</p>
                </div>
                <Switch checked={s.duplicateCheck} onCheckedChange={(v) => updateSettings({ duplicateCheck: v })} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[12px] font-medium text-navy-800">Round-robin assignment</p>
                  <p className="text-[11px] text-slate-500">Spread new leads across Sales Agents</p>
                </div>
                <Switch checked={s.roundRobin} onCheckedChange={(v) => updateSettings({ roundRobin: v })} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pipeline" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Pipeline stages</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">Rename the stages to match how your team talks about deals</p>
            </CardHeader>
            <CardContent className="space-y-2">
              {STAGES.map((stage) => (
                <div key={stage.id} className="flex items-center gap-2 rounded-lg border border-slate-100 p-2">
                  <GripVertical className="h-4 w-4 shrink-0 text-slate-300" />
                  <span
                    className={cn(
                      'h-2 w-2 shrink-0 rounded-full',
                      stage.id === 'won' ? 'bg-success' : stage.id === 'lost' ? 'bg-danger' : stage.id === 'negotiation' ? 'bg-warning' : 'bg-primary',
                    )}
                  />
                  <Input
                    value={labels[stage.id] ?? stage.label}
                    onChange={(e) => setLabels({ ...labels, [stage.id]: e.target.value })}
                    className="h-8 flex-1 text-[12px]"
                    aria-label={`${stage.label} name`}
                  />
                  <Badge variant="muted" className="shrink-0 text-[9px] uppercase">
                    {stage.id}
                  </Badge>
                </div>
              ))}
              <div className="flex items-center justify-between pt-1">
                <p className="text-[10.5px] text-slate-500">Drag to reorder ships with the backend round.</p>
                <Button size="sm" onClick={saveStages}>
                  <Save className="h-3.5 w-3.5" /> Save stages
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Notifications</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">What the team gets pinged about</p>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                ['New lead assigned to me', true],
                ['SLA breach on my leads', true],
                ['Deal won or lost', true],
                ['Daily digest at 9:00', false],
                ['Weekly performance email', true],
              ].map(([label, initial]) => (
                <Toggle key={String(label)} label={String(label)} initial={Boolean(initial)} />
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="billing" className="space-y-4">
          <div className="grid gap-3 lg:grid-cols-3">
            {PLANS.map((plan) => {
              const current = s.plan === plan.name;
              return (
                <Card key={plan.name} className={cn('flex flex-col p-4', current && 'border-primary/40 ring-1 ring-primary/20')}>
                  <div className="flex items-center justify-between">
                    <p className="text-[13px] font-semibold text-navy-800">{plan.name}</p>
                    {current && <Badge variant="default">Current</Badge>}
                  </div>
                  <p className="mt-1 text-lg font-semibold text-navy-800">{plan.price}<span className="text-[11px] font-normal text-slate-500">/mo</span></p>
                  <p className="text-[11px] text-slate-500">{plan.seats}</p>
                  <ul className="mt-2 flex-1 space-y-1">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-1.5 text-[11px] text-slate-600">
                        <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-accent-600" /> {f}
                      </li>
                    ))}
                  </ul>
                  <Button
                    size="sm"
                    variant={current ? 'outline' : 'default'}
                    className="mt-3"
                    disabled={current}
                    onClick={() => {
                      updateSettings({ plan: plan.name });
                      toast.success(`Switched to ${plan.name}`, { description: 'No card is charged on any plan during the pilot.' });
                    }}
                  >
                    {current ? 'Current plan' : `Switch to ${plan.name}`}
                  </Button>
                </Card>
              );
            })}
          </div>

          <Card className="border-danger/30">
            <CardHeader>
              <CardTitle className="text-danger">Demo data</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">
                Everything you change is saved to your organisation's database. Resetting puts back the original 36 leads, tasks, rules and team.
              </p>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={async () => {
                    const { error, inserted } = await seedDemo();
                    if (error) toast.error('Could not load the demo data', { description: error });
                    else toast.success(`Loaded ${inserted} demo leads`, { description: 'Activities, tasks and audit entries came with them.' });
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5" /> Load demo data
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    resetDemo();
                    toast.success('Leads cleared', { description: 'Every lead, activity and task in this organisation was deleted.' });
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Clear all leads
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Toggle({ label, initial }: { label: string; initial: boolean }) {
  const [on, setOn] = React.useState(initial);
  return (
    <div className="flex items-center justify-between">
      <p className="text-[12px] text-navy-800">{label}</p>
      <Switch
        checked={on}
        onCheckedChange={(v) => {
          setOn(v);
          toast(v ? 'Notifications on' : 'Notifications off', { description: label });
        }}
      />
    </div>
  );
}
