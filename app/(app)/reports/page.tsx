'use client';

import * as React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Clock, Download, Percent, Target, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { useDemo, useDemoReady } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { SOURCE_LABELS, STAGES } from '@/lib/types';
import { cn, downloadCsv, formatCurrency, formatNumber, initials } from '@/lib/utils';

const DAY = 86_400_000;
const COLORS = ['#2563EB', '#14B8A6', '#F59E0B', '#172554', '#7C3AED', '#0EA5E9', '#DC2626', '#64748B'];

export default function ReportsPage() {
  const { state, stageLabel } = useDemo();
  const loading = !useDemoReady();
  const currency = state.settings.currency;

  const data = React.useMemo(() => {
    const won = state.leads.filter((l) => l.stage === 'won');
    const lost = state.leads.filter((l) => l.stage === 'lost');
    const closed = won.length + lost.length;
    const conversion = closed ? (won.length / closed) * 100 : 0;
    const avgClose = won.length ? won.reduce((s, l) => s + (l.stageChangedAt - l.createdAt), 0) / won.length / DAY : 0;
    const avgDeal = won.length ? won.reduce((s, l) => s + l.value, 0) / won.length : 0;

    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - (5 - i));
      const start = d.getTime();
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
      const created = state.leads.filter((l) => l.createdAt >= start && l.createdAt < end);
      const wonIn = state.leads.filter((l) => l.stage === 'won' && l.stageChangedAt >= start && l.stageChangedAt < end);
      return {
        month: d.toLocaleDateString('en-GB', { month: 'short' }),
        leads: created.length,
        won: wonIn.length,
        value: Math.round(wonIn.reduce((s, l) => s + l.value, 0) / 1000),
      };
    });

    const funnel = STAGES.filter((s) => s.id !== 'lost').map((stage) => ({
      stage: stageLabel(stage.id),
      count: state.leads.filter((l) => l.stage === stage.id).length,
      value: state.leads.filter((l) => l.stage === stage.id).reduce((s, l) => s + l.value, 0),
    }));

    const agents = state.members
      .filter((m) => m.role === 'agent' || m.role === 'manager')
      .map((m) => {
        const owned = state.leads.filter((l) => l.ownerId === m.id);
        const wonOwned = owned.filter((l) => l.stage === 'won');
        const lostOwned = owned.filter((l) => l.stage === 'lost');
        return {
          id: m.id,
          name: m.name.split(' ')[0],
          full: m.name,
          leads: owned.length,
          won: wonOwned.length,
          lost: lostOwned.length,
          wonValue: wonOwned.reduce((s, l) => s + l.value, 0),
          conversion: wonOwned.length + lostOwned.length ? Math.round((wonOwned.length / (wonOwned.length + lostOwned.length)) * 100) : 0,
        };
      })
      .sort((a, b) => b.wonValue - a.wonValue);

    const sources = Object.entries(SOURCE_LABELS).map(([key, label]) => {
      const leads = state.leads.filter((l) => l.source === key);
      const wonLeads = leads.filter((l) => l.stage === 'won');
      return {
        key,
        label,
        leads: leads.length,
        won: wonLeads.length,
        value: wonLeads.reduce((s, l) => s + l.value, 0),
        conversion: leads.length ? Math.round((wonLeads.length / leads.length) * 100) : 0,
      };
    }).filter((s) => s.leads > 0).sort((a, b) => b.leads - a.leads);

    const lostReasons = new Map<string, number>();
    lost.forEach((l) => lostReasons.set(l.lostReason ?? 'No reason given', (lostReasons.get(l.lostReason ?? 'No reason given') ?? 0) + 1));

    return {
      conversion,
      avgClose,
      avgDeal,
      months,
      funnel,
      agents,
      sources,
      lost: [...lostReasons.entries()].map(([name, value]) => ({ name, value })),
      wonValue: won.reduce((s, l) => s + l.value, 0),
      pipelineValue: state.leads.filter((l) => l.stage !== 'won' && l.stage !== 'lost').reduce((s, l) => s + l.value, 0),
    };
  }, [state, stageLabel]);

  const exportReport = () => {
    downloadCsv('leadflow-report.csv', [
      ...data.sources.map((s) => ({ Section: 'Source', Name: s.label, Leads: s.leads, Won: s.won, Value: s.value, Conversion: `${s.conversion}%` })),
      ...data.agents.map((a) => ({ Section: 'Agent', Name: a.full, Leads: a.leads, Won: a.won, Value: a.wonValue, Conversion: `${a.conversion}%` })),
    ]);
    toast.success('Report exported', { description: 'Source and agent breakdown as CSV.' });
  };

  return (
    <div>
      <PageHeader
        title="Reports"
        description="Where the pipeline comes from, what closes, who closes it and why deals are lost."
        actions={
          <Button variant="outline" size="sm" onClick={exportReport}>
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Conversion rate', value: `${data.conversion.toFixed(0)}%`, icon: <Percent className="h-4 w-4" />, tone: 'bg-primary-50 text-primary' },
          { label: 'Won value', value: formatCurrency(data.wonValue, currency, true), icon: <Target className="h-4 w-4" />, tone: 'bg-accent-50 text-accent-600' },
          { label: 'Avg close time', value: `${data.avgClose.toFixed(0)} days`, icon: <Clock className="h-4 w-4" />, tone: 'bg-warning-50 text-warning-600' },
          { label: 'Avg deal size', value: formatCurrency(data.avgDeal, currency, true), icon: <TrendingUp className="h-4 w-4" />, tone: 'bg-navy-50 text-navy-800' },
        ].map((k) => (
          <Card key={k.label} className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-wide text-slate-500">{k.label}</p>
              <span className={cn('flex h-7 w-7 items-center justify-center rounded-lg', k.tone)}>{k.icon}</span>
            </div>
            <p className="mt-1.5 text-[22px] font-semibold leading-none text-navy-800">{loading ? '—' : k.value}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Leads vs deals won</CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">Last six months</p>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-[260px] w-full" />
            ) : (
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.months} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <RTooltip contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }} />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                    <Line type="monotone" dataKey="leads" name="New leads" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 3 }} animationDuration={800} />
                    <Line type="monotone" dataKey="won" name="Won" stroke="#14B8A6" strokeWidth={2.5} dot={{ r: 3 }} animationDuration={1000} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sales funnel</CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">Open leads by stage</p>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {loading && <Skeleton className="h-[240px] w-full" />}
            {!loading &&
              data.funnel.map((f, i) => {
                const max = Math.max(...data.funnel.map((x) => x.count), 1);
                return (
                  <div key={f.stage}>
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <span className="text-slate-600">{f.stage}</span>
                      <span className="font-medium text-navy-800">{f.count}</span>
                    </div>
                    <div className="h-6 w-full overflow-hidden rounded bg-slate-100">
                      <div
                        className="flex h-full items-center justify-end rounded px-1.5 text-[9px] font-semibold text-white transition-all duration-700"
                        style={{ width: `${Math.max(10, (f.count / max) * 100)}%`, backgroundColor: COLORS[i % COLORS.length] }}
                      >
                        {formatCurrency(f.value, currency, true)}
                      </div>
                    </div>
                  </div>
                );
              })}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Agent performance</CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">Won value in thousands of EGP, with conversion</p>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-[240px] w-full" />
            ) : (
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.agents} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <RTooltip
                      contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }}
                      formatter={(v: number) => [`${v}k EGP`, 'Won value']}
                    />
                    <Bar dataKey="wonValue" radius={[5, 5, 0, 0]} animationDuration={850} maxBarSize={46}>
                      {data.agents.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            <Table className="mt-2">
              <TableHeader>
                <TableRow>
                  <TableHead>Agent</TableHead>
                  <TableHead className="text-right">Leads</TableHead>
                  <TableHead className="text-right">Won</TableHead>
                  <TableHead className="text-right">Lost</TableHead>
                  <TableHead className="text-right">Conversion</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.agents.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="text-[12px] font-medium text-navy-800">{a.full}</TableCell>
                    <TableCell className="text-right text-[12px]">{a.leads}</TableCell>
                    <TableCell className="text-right text-[12px] text-success-600">{a.won}</TableCell>
                    <TableCell className="text-right text-[12px] text-danger">{a.lost}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={a.conversion >= 50 ? 'success' : a.conversion >= 25 ? 'warning' : 'muted'}>{a.conversion}%</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Lost reasons</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-[180px] w-full" />
              ) : (
                <>
                  <div className="h-[150px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={data.lost} dataKey="value" nameKey="name" innerRadius={40} outerRadius={64} paddingAngle={2} animationDuration={800}>
                          {data.lost.map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="#fff" strokeWidth={2} />
                          ))}
                        </Pie>
                        <RTooltip contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="mt-1 space-y-1">
                    {data.lost.map((l, i) => (
                      <li key={l.name} className="flex items-center gap-2 text-[11px]">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                        <span className="flex-1 truncate text-slate-600">{l.name}</span>
                        <span className="font-medium text-navy-800">{l.value}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Best lead sources</CardTitle>
          <p className="mt-0.5 text-xs text-slate-500">Which channel actually closes, not just which brings volume</p>
        </CardHeader>
        <CardContent className="pt-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Source</TableHead>
                <TableHead className="text-right">Leads</TableHead>
                <TableHead className="text-right">Won</TableHead>
                <TableHead className="text-right">Won value</TableHead>
                <TableHead className="text-right">Conversion</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.sources.map((s) => (
                <TableRow key={s.key}>
                  <TableCell className="text-[12px] font-medium text-navy-800">{s.label}</TableCell>
                  <TableCell className="text-right text-[12px]">{formatNumber(s.leads)}</TableCell>
                  <TableCell className="text-right text-[12px]">{s.won}</TableCell>
                  <TableCell className="text-right text-[12px]">{formatCurrency(s.value, currency, true)}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant={s.conversion >= 50 ? 'success' : s.conversion >= 25 ? 'warning' : 'muted'}>{s.conversion}%</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
