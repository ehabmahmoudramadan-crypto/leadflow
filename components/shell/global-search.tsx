'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, CornerDownLeft, User, CheckSquare, Zap, FileText } from 'lucide-react';
import { useDemo } from '@/lib/store';
import { cn, splitHighlight, formatCurrency } from '@/lib/utils';

type Hit = {
  id: string;
  kind: 'lead' | 'task' | 'automation' | 'page';
  title: string;
  subtitle: string;
  href: string;
};

const PAGES: Hit[] = [
  { id: 'p_dash', kind: 'page', title: 'Dashboard', subtitle: 'Sales overview', href: '/' },
  { id: 'p_leads', kind: 'page', title: 'Leads', subtitle: 'All leads and filters', href: '/leads' },
  { id: 'p_pipeline', kind: 'page', title: 'Pipeline', subtitle: 'Kanban board', href: '/pipeline' },
  { id: 'p_tasks', kind: 'page', title: 'Tasks', subtitle: 'Follow-ups and reminders', href: '/tasks' },
  { id: 'p_automation', kind: 'page', title: 'Automation', subtitle: 'Rules and templates', href: '/automation' },
  { id: 'p_reports', kind: 'page', title: 'Reports', subtitle: 'Analytics', href: '/reports' },
  { id: 'p_team', kind: 'page', title: 'Team', subtitle: 'Members, roles, audit log', href: '/team' },
  { id: 'p_integrations', kind: 'page', title: 'Integrations', subtitle: 'Connected services', href: '/integrations' },
  { id: 'p_settings', kind: 'page', title: 'Settings', subtitle: 'Company and pipeline', href: '/settings' },
];

export function Highlight({ text, query }: { text: string; query: string }) {
  const parts = splitHighlight(text, query);
  return (
    <>
      {parts.map((p, i) => (p.match ? <mark key={i} className="hl">{p.text}</mark> : <span key={i}>{p.text}</span>))}
    </>
  );
}

export function GlobalSearch({ compact = false }: { compact?: boolean }) {
  const { state } = useDemo();
  const router = useRouter();
  const [query, setQuery] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const wrapRef = React.useRef<HTMLDivElement>(null);

  const hits = React.useMemo<Hit[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const leads: Hit[] = state.leads
      .filter((l) => [l.name, l.company, l.email, l.phone, l.interest, l.tags.join(' ')].join(' ').toLowerCase().includes(q))
      .slice(0, 5)
      .map((l) => ({
        id: l.id,
        kind: 'lead',
        title: `${l.name} · ${l.company}`,
        subtitle: `${l.interest} · ${formatCurrency(l.value, 'EGP', true)}`,
        href: `/leads/detail?id=${l.id}`,
      }));
    const tasks: Hit[] = state.tasks
      .filter((t) => t.title.toLowerCase().includes(q))
      .slice(0, 3)
      .map((t) => ({ id: t.id, kind: 'task', title: t.title, subtitle: 'Task', href: '/tasks' }));
    const automations: Hit[] = state.automations
      .filter((a) => a.name.toLowerCase().includes(q))
      .slice(0, 3)
      .map((a) => ({ id: a.id, kind: 'automation', title: a.name, subtitle: a.trigger, href: '/automation' }));
    const pages = PAGES.filter((p) => p.title.toLowerCase().includes(q));
    return [...leads, ...tasks, ...automations, ...pages];
  }, [query, state]);

  React.useEffect(() => setActive(0), [query]);

  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
      if (e.key === 'Escape') setOpen(false);
    }
    function onClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onClick);
    };
  }, []);

  const go = (hit?: Hit) => {
    const target = hit ?? hits[active];
    if (!target) return;
    setOpen(false);
    setQuery('');
    router.push(target.href);
  };

  const icon = (kind: Hit['kind']) => {
    if (kind === 'lead') return <User className="h-3.5 w-3.5" />;
    if (kind === 'task') return <CheckSquare className="h-3.5 w-3.5" />;
    if (kind === 'automation') return <Zap className="h-3.5 w-3.5" />;
    return <FileText className="h-3.5 w-3.5" />;
  };

  return (
    <div ref={wrapRef} className={cn('relative', compact ? 'w-full' : 'w-full max-w-md')}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, hits.length - 1));
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            }
            if (e.key === 'Enter') go();
          }}
          placeholder="Search leads, tasks, automations…"
          aria-label="Search LeadFlow"
          className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-16 text-sm text-navy-900 shadow-sm transition-all placeholder:text-slate-400 hover:border-slate-300 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
        />
        <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-400 sm:block">
          ⌘K
        </kbd>
      </div>

      <AnimatePresence>
        {open && query.trim() && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.99 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="lf-scroll absolute left-0 right-0 top-11 z-50 max-h-[380px] overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-pop"
          >
            {hits.length === 0 && (
              <p className="px-3 py-6 text-center text-xs text-slate-500">
                No matches for <span className="font-medium text-navy-800">{query}</span>
              </p>
            )}
            {hits.map((hit, i) => (
              <button
                key={hit.id}
                onMouseEnter={() => setActive(i)}
                onClick={() => go(hit)}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors',
                  i === active ? 'bg-primary-50' : 'hover:bg-slate-50',
                )}
              >
                <span className={cn('flex h-6 w-6 items-center justify-center rounded-md', i === active ? 'bg-primary text-white' : 'bg-slate-100 text-slate-500')}>
                  {icon(hit.kind)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-navy-800">
                    <Highlight text={hit.title} query={query} />
                  </span>
                  <span className="block truncate text-[11px] text-slate-500">
                    <Highlight text={hit.subtitle} query={query} />
                  </span>
                </span>
                {i === active && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
              </button>
            ))}
            {hits.length > 0 && (
              <div className="mt-1 flex items-center justify-between border-t border-slate-100 px-2.5 pt-2 text-[10px] text-slate-400">
                <span>{hits.length} result{hits.length === 1 ? '' : 's'}</span>
                <span>↑↓ to move · Enter to open</span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
