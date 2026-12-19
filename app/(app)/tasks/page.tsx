'use client';

import * as React from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import { CalendarClock, Check, Clock, Plus, Trash2, TriangleAlert } from 'lucide-react';
import { useDemo, useDemoReady } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn, formatCurrency, formatDate, initials, timeAgo } from '@/lib/utils';

const DAY = 86_400_000;

export default function TasksPage() {
  const { state, toggleTask, removeTask, addTask } = useDemo();
  const loading = !useDemoReady();
  const [owner, setOwner] = React.useState('all');
  const [tab, setTab] = React.useState<'open' | 'done'>('open');
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    title: '',
    leadId: 'none',
    ownerId: 'm_agent1',
    date: new Date(Date.now() + DAY).toISOString().slice(0, 10),
    type: 'call' as 'call' | 'email' | 'whatsapp' | 'meeting' | 'followup',
  });

  const tasks = React.useMemo(() => {
    const list = state.tasks.filter((t) => (owner === 'all' ? true : t.ownerId === owner));
    return list.sort((a, b) => a.dueAt - b.dueAt);
  }, [state.tasks, owner]);

  const now = Date.now();
  const overdue = tasks.filter((t) => !t.done && t.dueAt < now);
  const today = tasks.filter((t) => !t.done && t.dueAt >= now && t.dueAt < now + DAY);
  const upcoming = tasks.filter((t) => !t.done && t.dueAt >= now + DAY);
  const done = tasks.filter((t) => t.done);

  const slaBreaches = React.useMemo(
    () =>
      state.leads.filter(
        (l) => l.stage !== 'won' && l.stage !== 'lost' && now - l.lastContactAt > state.settings.slaHours * 3_600_000,
      ),
    [state.leads, now, state.settings.slaHours],
  );

  const createTask = () => {
    if (!form.title.trim()) {
      toast.error('Give the task a title');
      return;
    }
    addTask({
      title: form.title.trim(),
      leadId: form.leadId === 'none' ? undefined : form.leadId,
      ownerId: form.ownerId,
      dueAt: new Date(`${form.date}T10:00:00`).getTime(),
      done: false,
      priority: 'medium',
      type: form.type,
    });
    setOpen(false);
    setForm({ ...form, title: '' });
    toast.success('Task created', { description: `Due ${formatDate(form.date)}` });
  };

  const renderRow = (task: (typeof tasks)[number]) => {
    const lead = state.leads.find((l) => l.id === task.leadId);
    const member = state.members.find((m) => m.id === task.ownerId);
    const isOverdue = !task.done && task.dueAt < now;
    return (
      <motion.div
        key={task.id}
        layout
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, height: 0, marginBottom: 0 }}
        transition={{ duration: 0.2 }}
        className={cn(
          'group flex items-start gap-3 rounded-lg border bg-white p-3 transition-all hover:shadow-card',
          isOverdue ? 'border-danger/30' : 'border-slate-200/80',
        )}
      >
        <button
          onClick={() => {
            toggleTask(task.id);
            if (!task.done) toast.success('Task done', { description: task.title });
          }}
          aria-label={task.done ? 'Reopen task' : 'Complete task'}
          className={cn(
            'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all',
            task.done ? 'border-success bg-success text-white' : 'border-slate-300 text-transparent hover:border-primary hover:text-primary/40',
          )}
        >
          <Check className="h-3 w-3" />
        </button>
        <div className="min-w-0 flex-1">
          <p className={cn('text-[13px] font-medium', task.done ? 'text-slate-400 line-through' : 'text-navy-800')}>{task.title}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500">
            {lead && (
              <Link href={`/leads/detail?id=${lead.id}`} className="hover:text-primary hover:underline">
                {lead.company}
              </Link>
            )}
            <span className={cn('flex items-center gap-1', isOverdue && 'font-medium text-danger')}>
              <Clock className="h-3 w-3" /> {formatDate(task.dueAt)} · {timeAgo(task.dueAt)}
            </span>
            <span className="flex items-center gap-1">
              <Avatar className="h-4 w-4">
                <AvatarFallback style={{ backgroundColor: member?.color ?? '#64748B' }} className="text-[7px]">
                  {initials(member?.name ?? '—')}
                </AvatarFallback>
              </Avatar>
              {member?.name.split(' ')[0]}
            </span>
            {task.priority === 'high' && <Badge variant="warning">High</Badge>}
          </div>
        </div>
        <button
          onClick={() => {
            removeTask(task.id);
            toast('Task removed', { description: task.title });
          }}
          aria-label="Delete task"
          className="rounded p-1 text-slate-300 opacity-0 transition-all hover:bg-danger-50 hover:text-danger group-hover:opacity-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </motion.div>
    );
  };

  const section = (title: string, list: typeof tasks, tone: 'danger' | 'default' | 'muted' = 'default') => (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <h2 className={cn('text-[12px] font-semibold uppercase tracking-wide', tone === 'danger' ? 'text-danger' : 'text-slate-500')}>{title}</h2>
        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">{list.length}</span>
      </div>
      <div className="space-y-2">
        <AnimatePresence initial={false}>{list.map(renderRow)}</AnimatePresence>
        {list.length === 0 && <p className="rounded-lg border border-dashed border-slate-200 px-3 py-6 text-center text-[11px] text-slate-400">Nothing here.</p>}
      </div>
    </div>
  );

  return (
    <div>
      <PageHeader
        title="Tasks & follow-ups"
        description="Reminders created by hand or by automation. Overdue items are what the follow-up rules escalate."
        actions={
          <>
            <div className="w-[160px]">
              <Select value={owner} onValueChange={setOwner}>
                <SelectTrigger className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Everyone</SelectItem>
                  {state.members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New task
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Overdue', value: overdue.length, tone: 'text-danger' },
          { label: 'Due today', value: today.length, tone: 'text-warning-600' },
          { label: 'Upcoming', value: upcoming.length, tone: 'text-navy-800' },
          { label: 'Completed', value: done.length, tone: 'text-success-600' },
        ].map((s) => (
          <Card key={s.label} className="p-4">
            <p className="text-[11px] uppercase tracking-wide text-slate-500">{s.label}</p>
            <p className={cn('mt-1 text-[22px] font-semibold leading-none', s.tone)}>{loading ? '—' : s.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-3">
            <Tabs value={tab} onValueChange={(v) => setTab(v as 'open' | 'done')}>
              <TabsList>
                <TabsTrigger value="open">Open</TabsTrigger>
                <TabsTrigger value="done">Completed</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : tab === 'open' ? (
            <div className="space-y-5">
              {section('Overdue', overdue, 'danger')}
              {section('Today', today)}
              {section('Upcoming', upcoming)}
            </div>
          ) : (
            <div className="space-y-2">
              <AnimatePresence initial={false}>{done.map(renderRow)}</AnimatePresence>
              {done.length === 0 && <p className="text-xs text-slate-500">No completed tasks yet.</p>}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-1.5">
                <TriangleAlert className="h-3.5 w-3.5 text-warning-600" /> SLA breaches
              </CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">No contact for more than {state.settings.slaHours}h</p>
            </CardHeader>
            <CardContent className="space-y-2">
              {slaBreaches.slice(0, 5).map((lead) => (
                <Link
                  key={lead.id}
                  href={`/leads/detail?id=${lead.id}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-warning/30 bg-warning-50/60 p-2 transition-colors hover:bg-warning-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-medium text-navy-800">{lead.company}</p>
                    <p className="text-[10px] text-warning-600">
                      waiting {Math.floor((now - lead.lastContactAt) / 3_600_000)}h · {formatCurrency(lead.value, state.settings.currency, true)}
                    </p>
                  </div>
                  <CalendarClock className="h-3.5 w-3.5 shrink-0 text-warning-600" />
                </Link>
              ))}
              {slaBreaches.length === 0 && <p className="text-[11px] text-slate-500">Every lead is inside the SLA. </p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Message templates</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">Ready to send from a follow-up</p>
            </CardHeader>
            <CardContent className="space-y-2">
              {state.templates.map((t) => (
                <div key={t.id} className="rounded-lg border border-slate-100 p-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-[12px] font-medium text-navy-800">{t.name}</p>
                    <Badge variant={t.channel === 'whatsapp' ? 'success' : 'default'}>{t.channel}</Badge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">{t.body}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>New task</DialogTitle>
            <DialogDescription>Attach it to a lead so it shows on their timeline too.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="task-title">Title</Label>
              <Input id="task-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Call about the proposal" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Lead</Label>
                <Select value={form.leadId} onValueChange={(v) => setForm({ ...form, leadId: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No lead</SelectItem>
                    {state.leads.slice(0, 20).map((l) => (
                      <SelectItem key={l.id} value={l.id}>
                        {l.company}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Owner</Label>
                <Select value={form.ownerId} onValueChange={(v) => setForm({ ...form, ownerId: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {state.members.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="task-date">Due date</Label>
                <Input id="task-date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as typeof form.type })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="call">Call</SelectItem>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    <SelectItem value="meeting">Meeting</SelectItem>
                    <SelectItem value="followup">Follow-up</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={createTask}>Create task</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
