'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import {
  ArrowRight,
  CalendarClock,
  CircleDollarSign,
  Flame,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import { useDemo, useDemoReady } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { SOURCE_LABELS, STAGES, type Stage } from '@/lib/types';
import { cn, formatCurrency, formatNumber, initials, timeAgo } from '@/lib/utils';
import { scoreBandLabel } from '@/lib/scoring';
import { AddLeadDialog } from '@/components/leads/add-lead-dialog';

const DAY = 86_400_000;

export default function DashboardPage() {
  const { state, scoreFor, stageLabel, profile, seedDemo } = useDemo();
  const loading = !useDemoReady();

  const metrics = React.useMemo(() => {
    const now = Date.now();
    const open = state.leads.filter((l) => l.stage !== 'won' && l.stage !== 'lost');
    const won = state.leads.filter((l) => l.stage === 'won');
    const lost = state.leads.filter((l) => l.stage === 'lost');
    const last30 = state.leads.filter((l) => now - l.createdAt <= 30 * DAY);
    const prev30 = state.leads.filter((l) => now - l.createdAt > 30 * DAY && now - l.createdAt <= 60 * DAY);
    const conversion = won.length + lost.length > 0 ? (won.length / (won.length + lost.length)) * 100 : 0;
    const pipelineValue = open.reduce((s, l) => s + l.value, 0);
    const wonValue = won.reduce((s, l) => s + l.value, 0);
    const avgDeal = state.leads.length ? state.leads.reduce((s, l) => s + l.value, 0) / state.leads.length : 0;
    return {
      open,
      won,
      lost,
      last30,
      pipelineValue,
      wonValue,
      conversion,
      avgDeal,
      newDelta: prev30.length ? Math.round(((last30.length - prev30.length) / prev30.length) * 100) : 0,
    };
  }, [state.leads]);

  const trend = React.useMemo(() => {
    const now = Date.now();
    const weeks = Array.from({ length: 8 }, (_, i) => {
      const start = now - (7 - i) * 7 * DAY;
      const end = start + 7 * DAY;
      const created = state.leads.filter((l) => l.createdAt >= start && l.createdAt < end);
      const won = state.leads.filter((l) => l.stage === 'won' && l.stageChangedAt >= start && l.stageChangedAt < end);
      return {
        week: new Date(start).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
        pipeline: Math.round(created.reduce((s, l) => s + l.value, 0) / 1000),
        won: Math.round(won.reduce((s, l) => s + l.value, 0) / 1000),
        leads: created.length,
      };
    });
    return weeks;
  }, [state.leads]);

  const sources = React.useMemo(() => {
    const map = new Map<string, number>();
    state.leads.forEach((l) => map.set(l.source, (map.get(l.source) ?? 0) + 1));
    return Array.from(map.entries())
      .map(([key, value]) => ({ name: SOURCE_LABELS[key as keyof typeof SOURCE_LABELS], value }))
      .sort((a, b) => b.value - a.value);
  }, [state.leads]);

  const stageSnapshot = React.useMemo(
    () =>
      STAGES.filter((s) => s.id !== 'lost').map((stage) => {
        const leads = state.leads.filter((l) => l.stage === stage.id);
        return {
          ...stage,
          count: leads.length,
          value: leads.reduce((s, l) => s + l.value, 0),
        };
      }),
    [state.leads],
  );

  const topLeads = React.useMemo(
    () =>
      [...state.leads]
        .filter((l) => l.stage !== 'won' && l.stage !== 'lost')
        .map((l) => ({ lead: l, score: scoreFor(l) }))
        .sort((a, b) => b.score.score - a.score.score)
        .slice(0, 5),
    [state.leads, scoreFor],
  );

  const todayTasks = React.useMemo(
    () =>
      [...state.tasks]
        .filter((t) => !t.done)
        .sort((a, b) => a.dueAt - b.dueAt)
        .slice(0, 5),
    [state.tasks],
  );

  const feed = React.useMemo(() => {
    const items = state.leads.flatMap((lead) =>
      (state.activities[lead.id] ?? []).slice(-2).map((a) => ({ ...a, lead, member: state.members.find((m) => m.id === a.actorId) })),
    );
    return items.sort((a, b) => b.at - a.at).slice(0, 6);
  }, [state]);

  const pieColors = ['#2563EB', '#14B8A6', '#F59E0B', '#172554', '#7C3AED', '#0EA5E9', '#DC2626', '#64748B'];

  return (
    <div>
      <PageHeader
        title={`Good afternoon, ${(profile?.name ?? "there").split(" ")[0]}`}
        description={`Here is what is moving in ${state.settings.company} today. ${metrics.open.length} open leads worth ${formatCurrency(metrics.pipelineValue, state.settings.currency, true)}.`}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href="/reports">
                <TrendingUp className="h-3.5 w-3.5" /> Reports
              </Link>
            </Button>
            <AddLeadDialog
              trigger={
                <Button size="sm">
                  <Plus className="h-3.5 w-3.5" /> Add lead
                </Button>
              }
            />
          </>
        }
      />

      {!loading && state.leads.length === 0 && (
        <Card className="mb-4 overflow-hidden">
          <div className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-[15px] font-semibold text-navy-800">Your workspace is ready. Let us put something in it.</h2>
                <p className="mt-1 max-w-xl text-[12.5px] leading-relaxed text-slate-500">
                  Load a realistic demo pipeline to see how LeadFlow works, or add your first lead and start from a clean board. You can clear either at any time from Settings.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button
                size="sm"
                onClick={async () => {
                  const { error, inserted } = await seedDemo();
                  if (error) toast.error('Could not load the demo data', { description: error });
                  else toast.success(`Loaded ${inserted} demo leads`, { description: 'Activities, tasks and audit entries came with them.' });
                }}
              >
                Load demo data
              </Button>
              <AddLeadDialog
                trigger={
                  <Button size="sm" variant="outline">
                    Add my first lead
                  </Button>
                }
              />
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          loading={loading}
          index={0}
          label="New leads (30d)"
          value={formatNumber(metrics.last30.length)}
          delta={metrics.newDelta}
          hint="vs previous 30 days"
          icon={<UserPlus className="h-4 w-4" />}
        />
        <StatCard
          loading={loading}
          index={1}
          label="Conversion rate"
          value={`${metrics.conversion.toFixed(0)}%`}
          delta={4}
          hint={`${metrics.won.length} won · ${metrics.lost.length} lost`}
          accent="accent"
          icon={<Target className="h-4 w-4" />}
        />
        <StatCard
          loading={loading}
          index={2}
          label="Open pipeline"
          value={formatCurrency(metrics.pipelineValue, state.settings.currency, true)}
          delta={11}
          hint={`${metrics.open.length} active deals`}
          accent="navy"
          icon={<CircleDollarSign className="h-4 w-4" />}
        />
        <StatCard
          loading={loading}
          index={3}
          label="Won this quarter"
          value={formatCurrency(metrics.wonValue, state.settings.currency, true)}
          delta={8}
          hint={`avg deal ${formatCurrency(metrics.avgDeal, state.settings.currency, true)}`}
          accent="warning"
          icon={<Flame className="h-4 w-4" />}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Pipeline momentum</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">New pipeline value created vs deals won, in thousands of EGP</p>
            </div>
            <div className="hidden items-center gap-3 text-[11px] text-slate-500 sm:flex">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-primary" /> Created</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-accent" /> Won</span>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-[248px] w-full" />
            ) : (
              <div className="h-[248px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trend} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gPrimary" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2563EB" stopOpacity={0.22} />
                        <stop offset="100%" stopColor="#2563EB" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gAccent" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#14B8A6" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#14B8A6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <RTooltip
                      contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12, boxShadow: '0 8px 24px rgba(23,37,84,.12)' }}
                      formatter={(v: number, name: string) => [`${v}k EGP`, name === 'pipeline' ? 'Created' : 'Won']}
                    />
                    <Area type="monotone" dataKey="pipeline" stroke="#2563EB" strokeWidth={2} fill="url(#gPrimary)" animationDuration={900} />
                    <Area type="monotone" dataKey="won" stroke="#14B8A6" strokeWidth={2} fill="url(#gAccent)" animationDuration={1100} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Lead sources</CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">Where the pipeline comes from</p>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-[248px] w-full" />
            ) : (
              <>
                <div className="h-[168px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={sources} dataKey="value" nameKey="name" innerRadius={48} outerRadius={72} paddingAngle={2} animationDuration={800}>
                        {sources.map((_, i) => (
                          <Cell key={i} fill={pieColors[i % pieColors.length]} stroke="#fff" strokeWidth={2} />
                        ))}
                      </Pie>
                      <RTooltip contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="mt-1 space-y-1.5">
                  {sources.slice(0, 4).map((s, i) => (
                    <li key={s.name} className="flex items-center gap-2 text-[11px]">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: pieColors[i % pieColors.length] }} />
                      <span className="flex-1 truncate text-slate-600">{s.name}</span>
                      <span className="font-medium text-navy-800">{s.value}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Pipeline snapshot</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/pipeline">
                Open board <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {stageSnapshot.map((stage, i) => {
              const max = Math.max(...stageSnapshot.map((s) => s.count), 1);
              return (
                <motion.div
                  key={stage.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 * i, duration: 0.3 }}
                  className="group"
                >
                  <div className="mb-1 flex items-center justify-between text-[12px]">
                    <span className="font-medium text-navy-800">{stageLabel(stage.id)}</span>
                    <span className="text-slate-500">
                      {stage.count} · {formatCurrency(stage.value, state.settings.currency, true)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(stage.count / max) * 100}%` }}
                      transition={{ duration: 0.7, delay: 0.1 + i * 0.05, ease: [0.16, 1, 0.3, 1] }}
                      className={cn(
                        'h-full rounded-full transition-colors',
                        stage.id === 'won' ? 'bg-success' : stage.id === 'negotiation' ? 'bg-warning' : stage.id === 'new' ? 'bg-slate-400' : 'bg-primary',
                      )}
                    />
                  </div>
                </motion.div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Today&apos;s follow-ups</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/tasks">All</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {loading && <Skeleton className="h-32 w-full" />}
            {!loading &&
              todayTasks.map((task) => {
                const lead = state.leads.find((l) => l.id === task.leadId);
                const overdue = task.dueAt < Date.now();
                return (
                  <div key={task.id} className="flex items-start gap-2.5 rounded-lg border border-slate-100 p-2.5 transition-colors hover:border-slate-200 hover:bg-slate-50/60">
                    <span className={cn('mt-0.5 flex h-6 w-6 items-center justify-center rounded-md', overdue ? 'bg-danger-50 text-danger' : 'bg-primary-50 text-primary')}>
                      <CalendarClock className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-medium text-navy-800">{task.title}</p>
                      <p className="truncate text-[11px] text-slate-500">
                        {lead?.company ?? 'General'} · {overdue ? 'overdue' : new Date(task.dueAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                      </p>
                    </div>
                  </div>
                );
              })}
            {!loading && todayTasks.length === 0 && <p className="text-xs text-slate-500">No open follow-ups. Nice.</p>}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-warning-600" /> Hottest leads right now
              </CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">Smart lead score with the reason behind each number</p>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/leads">All leads</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {loading && <Skeleton className="h-40 w-full" />}
            {!loading &&
              topLeads.map(({ lead, score }, i) => (
                <motion.div
                  key={lead.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.04 * i, duration: 0.25 }}
                >
                  <Link
                    href={`/leads/detail?id=${lead.id}`}
                    className="flex items-center gap-3 rounded-lg border border-transparent p-2 transition-all hover:border-slate-200 hover:bg-slate-50/70"
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-navy-800">{initials(lead.name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-navy-800">{lead.name}</p>
                      <p className="truncate text-[11px] text-slate-500">
                        {lead.company} · {formatCurrency(lead.value, state.settings.currency, true)}
                      </p>
                    </div>
                    <div className="hidden max-w-[220px] flex-1 sm:block">
                      <p className="truncate text-[11px] text-slate-500">{score.factors[0]?.reason}</p>
                    </div>
                    <Badge variant={score.band === 'hot' ? 'danger' : score.band === 'warm' ? 'warning' : 'muted'}>{scoreBandLabel(score.band)}</Badge>
                    <div className="flex w-14 items-center gap-1.5">
                      <Progress value={score.score} indicatorClassName={score.band === 'hot' ? 'bg-danger' : score.band === 'warm' ? 'bg-warning' : 'bg-slate-400'} />
                      <span className="w-6 text-right text-[11px] font-semibold text-navy-800">{score.score}</span>
                    </div>
                  </Link>
                </motion.div>
              ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">Latest touches across the team</p>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading && <Skeleton className="h-40 w-full" />}
            {!loading &&
              feed.map((item) => (
                <div key={item.id} className="flex gap-2.5">
                  <Avatar className="h-6 w-6">
                    <AvatarFallback style={{ backgroundColor: item.member?.color ?? '#64748B' }} className="text-[9px]">
                      {initials(item.member?.name ?? 'LF')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1 border-b border-slate-100 pb-2.5 last:border-0">
                    <p className="text-[12px] leading-snug text-navy-800">
                      <span className="font-medium">{item.member?.name.split(' ')[0]}</span> {item.title.toLowerCase()}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      {item.lead.company} · {timeAgo(item.at)}
                    </p>
                  </div>
                </div>
              ))}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Leads added per week</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-[160px] w-full" />
            ) : (
              <div className="h-[160px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trend} margin={{ top: 4, right: 6, left: -22, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <RTooltip contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }} />
                    <Bar dataKey="leads" fill="#172554" radius={[4, 4, 0, 0]} animationDuration={800} maxBarSize={34} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Team leaderboard</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {loading && <Skeleton className="h-24 w-full" />}
            {!loading &&
              state.members
                .filter((m) => m.role === 'agent' || m.role === 'manager')
                .map((member) => {
                  const owned = state.leads.filter((l) => l.ownerId === member.id);
                  const wonValue = owned.filter((l) => l.stage === 'won').reduce((s, l) => s + l.value, 0);
                  return (
                    <div key={member.id} className="flex items-center gap-2.5">
                      <Avatar className="h-7 w-7">
                        <AvatarFallback style={{ backgroundColor: member.color }}>{initials(member.name)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-medium text-navy-800">{member.name}</p>
                        <p className="text-[10px] text-slate-500">{owned.length} leads</p>
                      </div>
                      <span className="text-[11px] font-semibold text-success-600">{formatCurrency(wonValue, state.settings.currency, true)}</span>
                    </div>
                  );
                })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
