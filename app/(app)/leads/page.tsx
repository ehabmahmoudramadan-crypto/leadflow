'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { ArrowUpDown, Download, Filter, Plus, Search, TriangleAlert, Upload, Users, X, ArrowUpRight } from 'lucide-react';
import { useDemo, useDemoReady } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { AddLeadDialog } from '@/components/leads/add-lead-dialog';
import { Highlight } from '@/components/shell/global-search';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SOURCE_LABELS, STAGES, type Lead, type Stage } from '@/lib/types';
import { cn, downloadCsv, formatCurrency, initials, timeAgo } from '@/lib/utils';
import { scoreBandLabel } from '@/lib/scoring';

const stageTone: Record<Stage, 'default' | 'navy' | 'accent' | 'warning' | 'success' | 'danger' | 'muted'> = {
  new: 'muted',
  contacted: 'default',
  qualified: 'navy',
  proposal: 'accent',
  negotiation: 'warning',
  won: 'success',
  lost: 'danger',
};

const PAGE_SIZE = 10;

export default function LeadsPage() {
  const { state, scoreFor, addLead, findDuplicate, stageLabel } = useDemo();
  const loading = !useDemoReady();
  const [query, setQuery] = React.useState('');
  const [stage, setStage] = React.useState<'all' | Stage>('all');
  const [owner, setOwner] = React.useState('all');
  const [source, setSource] = React.useState('all');
  const [sort, setSort] = React.useState<'recent' | 'value' | 'score'>('recent');
  const [page, setPage] = React.useState(1);
  const [duplicatesOpen, setDuplicatesOpen] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    let rows = state.leads.filter((l) => {
      if (stage !== 'all' && l.stage !== stage) return false;
      if (owner !== 'all' && l.ownerId !== owner) return false;
      if (source !== 'all' && l.source !== source) return false;
      if (!q) return true;
      return [l.name, l.company, l.email, l.phone, l.interest, l.tags.join(' '), l.city].join(' ').toLowerCase().includes(q);
    });
    rows = [...rows].sort((a, b) => {
      if (sort === 'value') return b.value - a.value;
      if (sort === 'score') return scoreFor(b).score - scoreFor(a).score;
      return b.createdAt - a.createdAt;
    });
    return rows;
  }, [state.leads, query, stage, owner, source, sort, scoreFor]);

  const duplicates = React.useMemo(() => {
    const groups = new Map<string, Lead[]>();
    state.leads.forEach((l) => {
      const key = l.email.toLowerCase();
      groups.set(key, [...(groups.get(key) ?? []), l]);
    });
    return [...groups.values()].filter((list) => list.length > 1);
  }, [state.leads]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  React.useEffect(() => setPage(1), [query, stage, owner, source, sort]);

  const exportCsv = () => {
    downloadCsv(
      'leadflow-leads.csv',
      filtered.map((l) => ({
        Name: l.name,
        Company: l.company,
        Email: l.email,
        Phone: l.phone,
        Source: SOURCE_LABELS[l.source],
        Stage: l.stage,
        Owner: state.members.find((m) => m.id === l.ownerId)?.name ?? '',
        Value: l.value,
        Score: scoreFor(l).score,
        Tags: l.tags.join(' | '),
        Created: new Date(l.createdAt).toISOString().slice(0, 10),
      })),
    );
    toast.success(`Exported ${filtered.length} leads`, { description: 'CSV downloaded to your device.' });
  };

  const importCsv = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const lines = text.split(/\r?\n/).filter(Boolean);
      const rows = lines.slice(1).map((line) => line.split(','));
      let added = 0;
      let skipped = 0;
      rows.slice(0, 500).forEach((cols, i) => {
        const name = (cols[0] ?? '').replace(/"/g, '').trim();
        const company = (cols[1] ?? '').replace(/"/g, '').trim();
        if (!name || !company) return;
        const email = (cols[2] ?? '').replace(/"/g, '').trim();
        const phone = (cols[3] ?? '').replace(/"/g, '').trim();
        if (state.settings.duplicateCheck && findDuplicate({ email, phone })) {
          skipped += 1;
          return;
        }
        addLead({
          name,
          company,
          email: (cols[2] ?? '').replace(/"/g, '').trim() || `${name.split(' ')[0].toLowerCase()}${i}@import.example`,
          phone: (cols[3] ?? '').replace(/"/g, '').trim() || '+20 100 000 0000',
          source: 'import',
          value: Number((cols[4] ?? '0').replace(/[^0-9]/g, '')) || 60000,
          priority: 'medium',
          interest: (cols[5] ?? 'Imported from CSV').replace(/"/g, '').trim(),
          tags: ['imported'],
          ownerId: state.members.find((m) => m.role === 'agent')?.id ?? 'm_agent1',
        });
        added += 1;
      });
      if (added) setPage(1);
      if (!added && skipped) {
        toast.error(`Skipped ${skipped} duplicate ${skipped === 1 ? 'row' : 'rows'}`, {
          description: 'Every row in that file matches a lead already in the pipeline by email or phone.',
        });
        return;
      }
      toast.success(added ? `Imported ${added} leads` : 'No rows found', {
        description: added
          ? skipped
            ? `They are in the New Lead stage with source Excel import. ${skipped} duplicate ${skipped === 1 ? 'row was' : 'rows were'} skipped.`
            : 'They are in the New Lead stage with source Excel import.'
          : 'Check the CSV header: name, company, email, phone, value, interest.',
      });
    };
    reader.readAsText(file);
  };

  const activeFilters = [stage !== 'all', owner !== 'all', source !== 'all', query.trim() !== ''].filter(Boolean).length;

  return (
    <div>
      <PageHeader
        title="Leads"
        description="Every enquiry in one list with its source, owner, score and last touch. Search is live and highlights what matched."
        actions={
          <>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) importCsv(file);
                e.target.value = '';
              }}
            />
            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" /> Import CSV
            </Button>
            <Button variant="outline" size="sm" onClick={exportCsv}>
              <Download className="h-3.5 w-3.5" /> Export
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

      {duplicates.length > 0 && (
        <motion.button
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={() => setDuplicatesOpen(true)}
          className="mb-3 flex w-full items-center gap-2 rounded-lg border border-warning/40 bg-warning-50 px-3 py-2 text-left transition-colors hover:bg-warning-100/70"
        >
          <TriangleAlert className="h-3.5 w-3.5 text-warning-600" />
          <span className="text-[12px] font-medium text-warning-600">
            {duplicates.length} possible duplicate{duplicates.length === 1 ? '' : 's'} detected by email
          </span>
          <span className="ml-auto text-[11px] text-warning-600 underline-offset-2 hover:underline">Review</span>
        </motion.button>
      )}

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-slate-100 p-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, company, email, phone, tag…"
              className="pl-9 pr-9"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-[132px]">
              <Select value={stage} onValueChange={(v) => setStage(v as Stage | 'all')}>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Stage" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All stages</SelectItem>
                  {STAGES.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-[150px]">
              <Select value={owner} onValueChange={setOwner}>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Owner" />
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
            <div className="w-[140px]">
              <Select value={source} onValueChange={setSource}>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Source" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All sources</SelectItem>
                  {Object.entries(SOURCE_LABELS).map(([v, label]) => (
                    <SelectItem key={v} value={v}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-[158px]">
              <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
                <SelectTrigger className="h-10">
                  <ArrowUpDown className="mr-1 h-3.5 w-3.5 text-slate-400" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">Newest first</SelectItem>
                  <SelectItem value="value">Highest value</SelectItem>
                  <SelectItem value="score">Best score</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {activeFilters > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setQuery('');
                  setStage('all');
                  setOwner('all');
                  setSource('all');
                }}
              >
                <X className="h-3.5 w-3.5" /> Clear ({activeFilters})
              </Button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-4 py-16 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Filter className="h-4 w-4" />
            </span>
            <p className="text-sm font-medium text-navy-800">No leads match those filters</p>
            <p className="max-w-sm text-xs text-slate-500">Try a different search, or clear the filters to see all {state.leads.length} leads.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lead</TableHead>
                <TableHead className="hidden md:table-cell">Source</TableHead>
                <TableHead className="hidden lg:table-cell">Owner</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead className="text-right">Value</TableHead>
                <TableHead className="hidden sm:table-cell">Score</TableHead>
                <TableHead className="hidden xl:table-cell">Last touch</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {paged.map((lead, i) => {
                const score = scoreFor(lead);
                const member = state.members.find((m) => m.id === lead.ownerId);
                return (
                  <motion.tr
                    key={lead.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.02, duration: 0.2 }}
                    className="group border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50/80"
                  >
                    <TableCell>
                      <Link href={`/leads/detail?id=${lead.id}`} className="flex items-center gap-2.5">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-navy-800">{initials(lead.name)}</AvatarFallback>
                        </Avatar>
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium text-navy-800">
                            <Highlight text={lead.name} query={query} />
                          </span>
                          <span className="block truncate text-[11px] text-slate-500">
                            <Highlight text={lead.company} query={query} /> · {lead.city}
                          </span>
                        </span>
                      </Link>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge variant="outline">{SOURCE_LABELS[lead.source]}</Badge>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <span className="flex items-center gap-1.5 text-[12px] text-slate-600">
                        <Avatar className="h-5 w-5">
                          <AvatarFallback style={{ backgroundColor: member?.color ?? '#64748B' }} className="text-[8px]">
                            {initials(member?.name ?? '—')}
                          </AvatarFallback>
                        </Avatar>
                        {member?.name.split(' ')[0]}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={stageTone[lead.stage]}>{stageLabel(lead.stage)}</Badge>
                    </TableCell>
                    <TableCell className="text-right text-[12px] font-medium text-navy-800">
                      {formatCurrency(lead.value, state.settings.currency, true)}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <span className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            'flex h-6 w-8 items-center justify-center rounded text-[11px] font-semibold',
                            score.band === 'hot'
                              ? 'bg-danger-50 text-danger'
                              : score.band === 'warm'
                                ? 'bg-warning-50 text-warning-600'
                                : 'bg-slate-100 text-slate-500',
                          )}
                          title={score.factors[0]?.reason}
                        >
                          {score.score}
                        </span>
                        <span className="hidden text-[10px] text-slate-400 xl:inline">{scoreBandLabel(score.band)}</span>
                      </span>
                    </TableCell>
                    <TableCell className="hidden text-[11px] text-slate-500 xl:table-cell">{timeAgo(lead.lastContactAt)}</TableCell>
                    <TableCell>
                      <Link
                        href={`/leads/detail?id=${lead.id}`}
                        aria-label={`Open ${lead.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-white hover:text-primary group-hover:text-slate-500"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </TableCell>
                  </motion.tr>
                );
              })}
            </TableBody>
          </Table>
        )}

        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
          <p className="text-[11px] text-slate-500">
            Showing {filtered.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} leads
          </p>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="px-2 text-[11px] text-slate-500">
              {page} / {pages}
            </span>
            <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      </Card>

      <Dialog open={duplicatesOpen} onOpenChange={setDuplicatesOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-warning-600" /> Possible duplicates
            </DialogTitle>
            <DialogDescription>
              LeadFlow compares email and phone on every import and manual entry. Merging keeps the oldest record and copies the newer activity.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {duplicates.map((group) => (
              <div key={group[0].id} className="rounded-lg border border-slate-200 p-2.5">
                <p className="text-[12px] font-medium text-navy-800">{group[0].email}</p>
                <ul className="mt-1 space-y-0.5">
                  {group.map((l) => (
                    <li key={l.id} className="text-[11px] text-slate-500">
                      {l.name} · {l.company} · {formatCurrency(l.value, 'EGP', true)}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {duplicates.length === 0 && <p className="text-xs text-slate-500">No duplicates right now.</p>}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
