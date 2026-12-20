'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { Building2, GripVertical, Save, Settings2 } from 'lucide-react';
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

export default function SettingsPage() {
  const { state, updateSettings } = useDemo();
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
      <PageHeader title="Settings" description="Company profile, pipeline stages and notifications." />

      <Tabs defaultValue="company">
        <TabsList className="flex-wrap">
          <TabsTrigger value="company">
            <Building2 className="h-3 w-3" /> Company
          </TabsTrigger>
          <TabsTrigger value="pipeline">
            <Settings2 className="h-3 w-3" /> Pipeline
          </TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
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
                  <p className="text-[11px] text-slate-500">Submissions create a lead in the New Lead stage with source Website form</p>
                </div>
                <Switch checked={s.websiteForm} onCheckedChange={(v) => updateSettings({ websiteForm: v })} />
              </div>
              {s.formKey && (
                <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                  <p className="text-[11px] font-medium text-navy-800">Your public form link</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <code className="min-w-0 flex-1 truncate rounded bg-white px-2 py-1.5 text-[11px] text-slate-600">
                      {`${typeof window !== 'undefined' ? window.location.origin : ''}${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/form/?k=${s.formKey}`}
                    </code>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
                        const url = `${window.location.origin}${base}/form/?k=${s.formKey}`;
                        void navigator.clipboard.writeText(url);
                        toast.success('Form link copied');
                      }}
                    >
                      Copy
                    </Button>
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500">Paste it on your site. Every submission lands in Leads.</p>
                </div>
              )}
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
