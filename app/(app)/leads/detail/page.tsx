'use client';

import * as React from 'react';
import { Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  CircleDot,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Send,
  Sparkles,
  Tag,
  User,
} from 'lucide-react';
import { useDemo, useDemoReady } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input, Textarea } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SOURCE_LABELS, STAGES, type ActivityType, type Stage } from '@/lib/types';
import { cn, formatCurrency, formatDate, formatDateTime, initials, timeAgo } from '@/lib/utils';
import { scoreBandLabel } from '@/lib/scoring';

const activityIcon: Record<ActivityType, React.ReactNode> = {
  note: <CircleDot className="h-3 w-3" />,
  call: <Phone className="h-3 w-3" />,
  email: <Mail className="h-3 w-3" />,
  whatsapp: <MessageCircle className="h-3 w-3" />,
  meeting: <CalendarClock className="h-3 w-3" />,
  stage: <CheckCircle2 className="h-3 w-3" />,
  form: <Send className="h-3 w-3" />,
  task: <CheckCircle2 className="h-3 w-3" />,
};

function LeadDetail() {
  const params = useSearchParams();
  const router = useRouter();
  const id = params.get('id') ?? '';
  const { state, scoreFor, moveStage, addActivity, addTask, stageLabel } = useDemo();
  const loading = !useDemoReady();
  const lead = state.leads.find((l) => l.id === id);
  const [noteType, setNoteType] = React.useState<ActivityType>('note');
  const [note, setNote] = React.useState('');
  const [lostReason, setLostReason] = React.useState('');
  const [taskTitle, setTaskTitle] = React.useState('');
  const [taskDate, setTaskDate] = React.useState(new Date(Date.now() + 86_400_000).toISOString().slice(0, 10));

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-28 w-full" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-64 w-full lg:col-span-2" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="flex flex-col items-center gap-3 py-24 text-center">
        <p className="text-sm font-medium text-navy-800">That lead is not in this workspace</p>
        <p className="max-w-sm text-xs text-slate-500">It may have been reset with the demo data. Open the Leads list to pick another record.</p>
        <Button size="sm" asChild>
          <Link href="/leads">Back to leads</Link>
        </Button>
      </div>
    );
  }

  const score = scoreFor(lead);
  const owner = state.members.find((m) => m.id === lead.ownerId);
  const activities = [...(state.activities[lead.id] ?? [])].sort((a, b) => b.at - a.at);
  const tasks = state.tasks.filter((t) => t.leadId === lead.id);

  const changeStage = (next: Stage) => {
    if (next === lead.stage) return;
    if (next === 'lost' && !lostReason.trim()) {
      toast.error('Add a lost reason first', { description: 'The pipeline report needs it to explain lost deals.' });
      return;
    }
    moveStage(lead.id, next, next === 'lost' ? lostReason : undefined);
    toast.success(`Moved to ${stageLabel(next)}`, {
      description: `${lead.company} · ${formatCurrency(lead.value, state.settings.currency, true)}`,
    });
  };

  const logActivity = () => {
    if (!note.trim()) return;
    addActivity(lead.id, noteType, note.trim());
    setNote('');
    toast.success('Logged on the timeline');
  };

  const createTask = () => {
    if (!taskTitle.trim()) return;
    addTask({
      title: taskTitle.trim(),
      leadId: lead.id,
      ownerId: lead.ownerId,
      dueAt: new Date(`${taskDate}T10:00:00`).getTime(),
      done: false,
      priority: lead.priority,
      type: 'followup',
    });
    setTaskTitle('');
    toast.success('Follow-up scheduled', { description: `${formatDate(taskDate)} · ${owner?.name}` });
  };

  return (
    <div>
      <button onClick={() => router.push('/leads')} className="mb-3 inline-flex items-center gap-1.5 text-[12px] text-slate-500 transition-colors hover:text-navy-800">
        <ArrowLeft className="h-3.5 w-3.5" /> All leads
      </button>

      <Card className="mb-4 overflow-hidden">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <Avatar className="h-12 w-12">
              <AvatarFallback className="bg-navy-800 text-sm">{initials(lead.name)}</AvatarFallback>
            </Avatar>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-semibold text-navy-800">{lead.name}</h1>
                <Badge variant={lead.stage === 'won' ? 'success' : lead.stage === 'lost' ? 'danger' : 'default'}>
                  {stageLabel(lead.stage)}
                </Badge>
                <Badge variant="outline">{SOURCE_LABELS[lead.source]}</Badge>
                <Badge variant={lead.priority === 'high' ? 'warning' : 'muted'}>{lead.priority} priority</Badge>
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-slate-500">
                <span className="flex items-center gap-1"><Building2 className="h-3 w-3" /> {lead.company}</span>
                <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {lead.city}</span>
                <span className="flex items-center gap-1"><User className="h-3 w-3" /> {owner?.name}</span>
              </p>
              <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-slate-600">{lead.interest}</p>
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
            <div className="flex items-center gap-2">
              <div className="w-[176px]">
                <Select value={lead.stage} onValueChange={(v) => changeStage(v as Stage)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STAGES.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {stageLabel(s.id)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  addActivity(lead.id, 'whatsapp', 'WhatsApp message sent');
                  toast.success('WhatsApp follow-up logged', { description: 'The demo logs the touch; the real integration sends it.' });
                }}
              >
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  addActivity(lead.id, 'email', 'Email sent');
                  toast.success('Email logged on the timeline');
                }}
              >
                <Mail className="h-3.5 w-3.5" /> Email
              </Button>
            </div>
            <p className="text-[11px] text-slate-500">
              {formatCurrency(lead.value, state.settings.currency)} · created {formatDate(lead.createdAt)}
            </p>
          </div>
        </div>
        {lead.stage === 'lost' && lead.lostReason && (
          <div className="border-t border-danger/20 bg-danger-50 px-5 py-2 text-[12px] text-danger">
            Lost reason: <span className="font-medium">{lead.lostReason}</span>
          </div>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-warning-600" /> Smart lead score
                </CardTitle>
                <p className="mt-0.5 text-xs text-slate-500">Every point comes from something on the record, not a black box</p>
              </div>
              <div className="text-right">
                <p
                  className={cn(
                    'text-2xl font-semibold leading-none',
                    score.band === 'hot' ? 'text-danger' : score.band === 'warm' ? 'text-warning-600' : 'text-slate-500',
                  )}
                >
                  {score.score}
                  <span className="text-xs font-normal text-slate-400">/100</span>
                </p>
                <Badge variant={score.band === 'hot' ? 'danger' : score.band === 'warm' ? 'warning' : 'muted'} className="mt-1">
                  {scoreBandLabel(score.band)}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {score.factors.map((factor, i) => (
                <motion.div
                  key={factor.label}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04, duration: 0.25 }}
                  className="grid grid-cols-[92px_1fr_38px] items-center gap-2 sm:grid-cols-[130px_1fr_44px]"
                >
                  <span className="truncate text-[11px] font-medium text-slate-600">{factor.label}</span>
                  <span className="min-w-0">
                    <span className="mb-0.5 block text-[11px] leading-snug text-slate-500">{factor.reason}</span>
                    <Progress
                      value={Math.max(4, Math.min(100, ((factor.points + 25) / 43) * 100))}
                      className="h-1"
                      indicatorClassName={factor.points < 0 ? 'bg-danger' : factor.points >= 12 ? 'bg-success' : 'bg-primary'}
                    />
                  </span>
                  <span className={cn('text-right text-[11px] font-semibold', factor.points < 0 ? 'text-danger' : 'text-navy-800')}>
                    {factor.points > 0 ? '+' : ''}
                    {factor.points}
                  </span>
                </motion.div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Interaction timeline</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">{activities.length} touches recorded</p>
            </CardHeader>
            <CardContent>
              <div className="mb-4 rounded-lg border border-slate-200 p-2.5">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="w-full sm:w-[132px]">
                    <Select value={noteType} onValueChange={(v) => setNoteType(v as ActivityType)}>
                      <SelectTrigger className="h-10">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="note">Note</SelectItem>
                        <SelectItem value="call">Call</SelectItem>
                        <SelectItem value="email">Email</SelectItem>
                        <SelectItem value="whatsapp">WhatsApp</SelectItem>
                        <SelectItem value="meeting">Meeting</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && logActivity()}
                    placeholder="What happened? e.g. Asked for the pricing sheet, wants it by Sunday"
                    className="flex-1"
                  />
                  <Button onClick={logActivity} className="shrink-0">
                    <Plus className="h-3.5 w-3.5" /> Log
                  </Button>
                </div>
              </div>

              <ol className="relative space-y-4 border-l border-slate-200 pl-4">
                {activities.map((a, i) => {
                  const actor = state.members.find((m) => m.id === a.actorId);
                  return (
                    <motion.li
                      key={a.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(i * 0.03, 0.3), duration: 0.22 }}
                      className="relative"
                    >
                      <span className="absolute -left-[25px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400">
                        {activityIcon[a.type]}
                      </span>
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <p className="text-[12.5px] font-medium text-navy-800">{a.title}</p>
                        <span className="text-[10px] text-slate-400">{formatDateTime(a.at)}</span>
                      </div>
                      {a.body && <p className="mt-0.5 text-[11.5px] leading-relaxed text-slate-500">{a.body}</p>}
                      <p className="mt-0.5 text-[10px] text-slate-400">{actor?.name ?? 'System'} · {timeAgo(a.at)}</p>
                    </motion.li>
                  );
                })}
                {activities.length === 0 && <p className="text-xs text-slate-500">Nothing logged yet.</p>}
              </ol>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Contact</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-[12px]">
              <div className="flex items-center gap-2 text-slate-600">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                <a href={`mailto:${lead.email}`} className="truncate hover:text-primary hover:underline">{lead.email}</a>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Phone className="h-3.5 w-3.5 text-slate-400" />
                <a href={`tel:${lead.phone.replace(/\s/g, '')}`} className="hover:text-primary hover:underline">{lead.phone}</a>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Building2 className="h-3.5 w-3.5 text-slate-400" /> {lead.company}
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                First response {lead.firstResponseHours === null ? 'pending' : `${lead.firstResponseHours}h`}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <Tag className="h-3.5 w-3.5 text-slate-400" />
                {lead.tags.map((tag) => (
                  <Badge key={tag} variant="muted">{tag}</Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Follow-ups</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">{tasks.filter((t) => !t.done).length} open</p>
            </CardHeader>
            <CardContent className="space-y-2">
              {tasks.map((t) => (
                <div key={t.id} className="flex items-start gap-2 rounded-lg border border-slate-100 p-2">
                  <CheckCircle2 className={cn('mt-0.5 h-3.5 w-3.5 shrink-0', t.done ? 'text-success' : 'text-slate-300')} />
                  <div className="min-w-0">
                    <p className={cn('truncate text-[12px]', t.done ? 'text-slate-400 line-through' : 'text-navy-800')}>{t.title}</p>
                    <p className="text-[10px] text-slate-500">{formatDate(t.dueAt)}</p>
                  </div>
                </div>
              ))}
              {tasks.length === 0 && <p className="text-[11px] text-slate-500">No follow-up yet.</p>}
              <div className="space-y-2 pt-1">
                <Input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="New follow-up…" className="h-10 text-[12px]" />
                <div className="flex gap-2">
                  <Input type="date" value={taskDate} onChange={(e) => setTaskDate(e.target.value)} className="h-10 text-[12px]" />
                  <Button size="sm" onClick={createTask} className="shrink-0">
                    Add
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {lead.stage !== 'lost' && (
            <Card>
              <CardHeader>
                <CardTitle>Mark as lost</CardTitle>
                <p className="mt-0.5 text-xs text-slate-500">Reasons feed the lost-deal report</p>
              </CardHeader>
              <CardContent className="space-y-2">
                <Textarea
                  rows={2}
                  value={lostReason}
                  onChange={(e) => setLostReason(e.target.value)}
                  placeholder="Chose a competitor, budget frozen, no response…"
                  className="text-[12px]"
                />
                <Button variant="outline" size="sm" className="w-full" onClick={() => changeStage('lost')}>
                  Mark lost
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LeadDetailPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <LeadDetail />
    </Suspense>
  );
}
