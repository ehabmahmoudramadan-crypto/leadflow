'use client';

import * as React from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import { GripVertical, Plus, Search, SlidersHorizontal, TriangleAlert } from 'lucide-react';
import { useDemo, useDemoReady } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { AddLeadDialog } from '@/components/leads/add-lead-dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { STAGES, type Lead, type Stage } from '@/lib/types';
import { cn, formatCurrency, initials, timeAgo } from '@/lib/utils';
import { scoreBandLabel } from '@/lib/scoring';

const columnAccent: Record<Stage, string> = {
  new: 'bg-slate-400',
  contacted: 'bg-primary',
  qualified: 'bg-navy-800',
  proposal: 'bg-accent',
  negotiation: 'bg-warning',
  won: 'bg-success',
  lost: 'bg-danger',
};

export default function PipelinePage() {
  const { state, moveStage, scoreFor, stageLabel } = useDemo();
  const loading = !useDemoReady();
  const [dragId, setDragId] = React.useState<string | null>(null);
  const [hoverStage, setHoverStage] = React.useState<Stage | null>(null);
  const [owner, setOwner] = React.useState('all');
  const [query, setQuery] = React.useState('');
  const [pendingLost, setPendingLost] = React.useState<Lead | null>(null);
  const [lostReason, setLostReason] = React.useState('');

  const leads = React.useMemo(
    () =>
      state.leads.filter((l) => {
        if (owner !== 'all' && l.ownerId !== owner) return false;
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return [l.name, l.company, l.interest].join(' ').toLowerCase().includes(q);
      }),
    [state.leads, owner, query],
  );

  const totalValue = leads.reduce((s, l) => s + l.value, 0);

  const drop = (stage: Stage) => {
    if (!dragId) return;
    const lead = state.leads.find((l) => l.id === dragId);
    setDragId(null);
    setHoverStage(null);
    if (!lead || lead.stage === stage) return;
    if (stage === 'lost') {
      setPendingLost(lead);
      setLostReason('');
      return;
    }
    moveStage(lead.id, stage);
    toast.success(`${lead.company} → ${stageLabel(stage)}`, {
      description: `${formatCurrency(lead.value, state.settings.currency, true)} deal moved by you just now.`,
    });
  };

  return (
    <div>
      <PageHeader
        title="Pipeline"
        description="Drag a lead between stages. Every move updates the dashboard, the reports and the audit log immediately."
        actions={
          <>
            <div className="relative w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a lead…" className="h-10 pl-8 text-[12px]" />
            </div>
            <div className="w-[160px]">
              <Select value={owner} onValueChange={setOwner}>
                <SelectTrigger className="h-10">
                  <SlidersHorizontal className="mr-1 h-3.5 w-3.5 text-slate-400" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All owners</SelectItem>
                  {state.members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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

      <div className="mb-3 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
        <span className="rounded-md bg-white px-2 py-1 shadow-sm">{leads.length} leads in view</span>
        <span className="rounded-md bg-white px-2 py-1 shadow-sm">Total value {formatCurrency(totalValue, state.settings.currency, true)}</span>
        <span className="hidden items-center gap-1 sm:flex">
          <GripVertical className="h-3 w-3" /> Grab a card and drop it on another column
        </span>
      </div>

      {loading ? (
        <div className="flex gap-3 overflow-x-auto pb-3">
          {STAGES.map((s) => (
            <Skeleton key={s.id} className="h-[420px] w-[268px] shrink-0" />
          ))}
        </div>
      ) : (
        <div className="lf-scroll -mx-1 flex gap-3 overflow-x-auto px-1 pb-4">
          {STAGES.map((stage) => {
            const stageLeads = leads.filter((l) => l.stage === stage.id);
            const value = stageLeads.reduce((s, l) => s + l.value, 0);
            return (
              <div
                key={stage.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setHoverStage(stage.id);
                }}
                onDragLeave={() => setHoverStage((h) => (h === stage.id ? null : h))}
                onDrop={() => drop(stage.id)}
                className={cn(
                  'flex w-[272px] shrink-0 flex-col rounded-xl border bg-slate-50/60 transition-colors duration-150',
                  hoverStage === stage.id ? 'border-primary/50 bg-primary-50/50' : 'border-slate-200/70',
                )}
              >
                <div className="flex items-center justify-between px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className={cn('h-2 w-2 rounded-full', columnAccent[stage.id])} />
                    <span className="text-[12px] font-semibold text-navy-800">{stageLabel(stage.id)}</span>
                    <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-500">{stageLeads.length}</span>
                  </div>
                  <span className="text-[10px] text-slate-400">{formatCurrency(value, state.settings.currency, true)}</span>
                </div>

                <div className="lf-scroll flex-1 space-y-2 overflow-y-auto px-2 pb-3" style={{ minHeight: 220, maxHeight: 'calc(100vh - 300px)' }}>
                  <AnimatePresence initial={false}>
                    {stageLeads.map((lead) => {
                      const score = scoreFor(lead);
                      const member = state.members.find((m) => m.id === lead.ownerId);
                      return (
                        <motion.div
                          key={lead.id}
                          layout
                          initial={{ opacity: 0, scale: 0.96 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.96 }}
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          draggable
                          onDragStart={() => setDragId(lead.id)}
                          onDragEnd={() => {
                            setDragId(null);
                            setHoverStage(null);
                          }}
                          className={cn(
                            'group cursor-grab rounded-lg border border-slate-200 bg-white p-2.5 shadow-sm transition-all hover:border-primary/40 hover:shadow-card-hover active:cursor-grabbing',
                            dragId === lead.id && 'opacity-50 ring-2 ring-primary/30',
                          )}
                        >
                          <Link href={`/leads/detail?id=${lead.id}`} className="block">
                            <div className="flex items-start justify-between gap-1.5">
                              <p className="text-[12.5px] font-semibold leading-snug text-navy-800">{lead.name}</p>
                              <span
                                className={cn(
                                  'shrink-0 rounded px-1 py-0.5 text-[10px] font-semibold',
                                  score.band === 'hot' ? 'bg-danger-50 text-danger' : score.band === 'warm' ? 'bg-warning-50 text-warning-600' : 'bg-slate-100 text-slate-500',
                                )}
                                title={score.factors[0]?.reason}
                              >
                                {score.score}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-slate-500">{lead.company}</p>
                            <p className="mt-1.5 text-[12px] font-medium text-navy-800">{formatCurrency(lead.value, state.settings.currency, true)}</p>
                            <div className="mt-1.5 flex items-center justify-between">
                              <span className="flex items-center gap-1">
                                <Avatar className="h-4 w-4">
                                  <AvatarFallback style={{ backgroundColor: member?.color ?? '#64748B' }} className="text-[7px]">
                                    {initials(member?.name ?? '—')}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="text-[10px] text-slate-500">{timeAgo(lead.lastContactAt)}</span>
                              </span>
                              <Badge variant={score.band === 'hot' ? 'danger' : score.band === 'warm' ? 'warning' : 'muted'} className="text-[9px]">
                                {scoreBandLabel(score.band)}
                              </Badge>
                            </div>
                          </Link>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                  {stageLeads.length === 0 && (
                    <div className="rounded-lg border border-dashed border-slate-200 px-3 py-8 text-center text-[11px] text-slate-400">
                      Drop a lead here
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={!!pendingLost} onOpenChange={(o) => !o && setPendingLost(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <TriangleAlert className="h-4 w-4 text-danger" /> Why is this deal lost?
            </DialogTitle>
            <DialogDescription>
              {pendingLost?.company} · {pendingLost ? formatCurrency(pendingLost.value, state.settings.currency, true) : ''}. The reason shows up in the
              lost-deal report, so keep it specific.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="lost-reason">Lost reason</Label>
            <Textarea
              id="lost-reason"
              rows={3}
              value={lostReason}
              onChange={(e) => setLostReason(e.target.value)}
              placeholder="Chose a cheaper tool, budget frozen until Q2, no response after 5 attempts…"
            />
            <div className="flex flex-wrap gap-1.5">
              {['Chose a competitor', 'Budget frozen', 'No response', 'Not a fit', 'Went silent'].map((r) => (
                <button
                  key={r}
                  onClick={() => setLostReason(r)}
                  className="rounded-full border border-slate-200 px-2 py-1 text-[11px] text-slate-600 transition-colors hover:border-primary/40 hover:bg-primary-50 hover:text-primary"
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingLost(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (!pendingLost) return;
                if (!lostReason.trim()) {
                  toast.error('Add a short reason first');
                  return;
                }
                moveStage(pendingLost.id, 'lost', lostReason.trim());
                toast.error(`${pendingLost.company} marked lost`, { description: lostReason.trim() });
                setPendingLost(null);
              }}
            >
              Mark lost
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
