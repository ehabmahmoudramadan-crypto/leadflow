'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRight, Building2, Check, KanbanSquare, Plus, Users, X } from 'lucide-react';
import { Logo } from '@/components/logo';
import { useDemo } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { STAGES } from '@/lib/types';
import { cn, initials } from '@/lib/utils';

const STEPS = [
  { id: 0, label: 'Company', icon: Building2 },
  { id: 1, label: 'Pipeline', icon: KanbanSquare },
  { id: 2, label: 'Team', icon: Users },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { completeOnboarding, inviteMember } = useDemo();
  const [step, setStep] = React.useState(0);
  const [company, setCompany] = React.useState('Nile Real Estate');
  const [industry, setIndustry] = React.useState('Real estate');
  const [size, setSize] = React.useState('11-50');
  const [emails, setEmails] = React.useState<string[]>(['']);
  const [enabledStages, setEnabledStages] = React.useState<string[]>(STAGES.map((s) => s.id));

  const finish = () => {
    completeOnboarding(company, industry, size);
    emails
      .map((e) => e.trim())
      .filter((e) => e.includes('@'))
      .forEach((email, i) => inviteMember({ name: email.split('@')[0].replace(/[._]/g, ' '), email, role: i === 0 ? 'manager' : 'agent' }));
    toast.success('Workspace ready', { description: `${company} is set up with ${enabledStages.length} pipeline stages.` });
    router.push('/');
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-5 py-10">
      <div className="mb-8 flex items-center justify-between">
        <Logo />
        <Button variant="ghost" size="sm" onClick={() => router.push('/')}>
          Skip setup <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="mb-6 flex items-center gap-2">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          const done = step > i;
          const active = step === i;
          return (
            <React.Fragment key={s.id}>
              <div className={cn('flex items-center gap-2', active ? 'text-navy-800' : done ? 'text-success-600' : 'text-slate-400')}>
                <span
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-full border text-[11px] font-semibold transition-colors',
                    active ? 'border-primary bg-primary text-white' : done ? 'border-success bg-success-50 text-success-600' : 'border-slate-200 bg-white',
                  )}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
                </span>
                <span className="text-[12px] font-medium">{s.label}</span>
              </div>
              {i < STEPS.length - 1 && <span className={cn('h-px flex-1', done ? 'bg-success/40' : 'bg-slate-200')} />}
            </React.Fragment>
          );
        })}
      </div>

      <Card className="flex-1 p-6">
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div key="s0" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.22 }}>
              <h1 className="text-lg font-semibold text-navy-800">Tell us about the company</h1>
              <p className="mt-1 text-[12.5px] text-slate-500">This shapes the default pipeline, reports and the language of your templates.</p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="ob-company">Company name</Label>
                  <Input id="ob-company" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Nile Real Estate" />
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
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.22 }}>
              <h1 className="text-lg font-semibold text-navy-800">Shape your pipeline</h1>
              <p className="mt-1 text-[12.5px] text-slate-500">These are the stages we recommend. Turn off any you do not use, you can rename them later.</p>
              <div className="mt-5 space-y-2">
                {STAGES.map((stage) => {
                  const on = enabledStages.includes(stage.id);
                  return (
                    <button
                      key={stage.id}
                      onClick={() => setEnabledStages((prev) => (on ? prev.filter((s) => s !== stage.id) : [...prev, stage.id]))}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-lg border p-2.5 text-left transition-all',
                        on ? 'border-primary/40 bg-primary-50/60' : 'border-slate-200 bg-white opacity-70',
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-5 w-5 items-center justify-center rounded border transition-colors',
                          on ? 'border-primary bg-primary text-white' : 'border-slate-300 text-transparent',
                        )}
                      >
                        <Check className="h-3 w-3" />
                      </span>
                      <span className="text-[12.5px] font-medium text-navy-800">{stage.label}</span>
                      {stage.id === 'won' && <Badge variant="success">closes the deal</Badge>}
                      {stage.id === 'lost' && <Badge variant="danger">needs a reason</Badge>}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.22 }}>
              <h1 className="text-lg font-semibold text-navy-800">Invite the sales team</h1>
              <p className="mt-1 text-[12.5px] text-slate-500">The first person becomes a Sales Manager, the rest join as Sales Agents. You can change roles later.</p>
              <div className="mt-5 space-y-2">
                {emails.map((email, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-[9px] font-semibold text-slate-500">
                      {email.includes('@') ? initials(email.split('@')[0].replace(/[._]/g, ' ')) : '?'}
                    </span>
                    <Input
                      value={email}
                      onChange={(e) => setEmails((prev) => prev.map((v, idx) => (idx === i ? e.target.value : v)))}
                      placeholder="name@company.com"
                      className="flex-1"
                    />
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setEmails((prev) => (prev.length === 1 ? [''] : prev.filter((_, idx) => idx !== i)))}
                      aria-label="Remove"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
                <Button variant="outline" size="sm" onClick={() => setEmails((prev) => [...prev, ''])}>
                  <Plus className="h-3.5 w-3.5" /> Add another
                </Button>
              </div>
              <div className="mt-5 rounded-lg bg-slate-50 p-3">
                <p className="text-[11px] font-medium text-navy-800">What happens next</p>
                <ul className="mt-1 space-y-0.5 text-[11px] text-slate-500">
                  <li>· The workspace opens with demo leads so every screen is populated</li>
                  <li>· Website form, WhatsApp and Gmail can be connected from Integrations</li>
                  <li>· You can reset the demo at any time from Settings</li>
                </ul>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-8 flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => (step === 0 ? router.push('/') : setStep((s) => s - 1))}>
            <ArrowLeft className="h-3.5 w-3.5" /> {step === 0 ? 'Cancel' : 'Back'}
          </Button>
          <Button
            onClick={() => {
              if (step < 2) setStep((s) => s + 1);
              else finish();
            }}
          >
            {step < 2 ? 'Continue' : 'Finish setup'} <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </Card>
    </div>
  );
}
