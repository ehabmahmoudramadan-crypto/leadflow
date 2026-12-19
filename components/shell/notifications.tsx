'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, CheckCheck, X, TriangleAlert, CircleCheck, Info } from 'lucide-react';
import { useDemo } from '@/lib/store';
import { cn, timeAgo } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export function NotificationsButton() {
  const { state, markAllRead, dismissNotification } = useDemo();
  const [open, setOpen] = React.useState(false);
  const unread = state.notifications.filter((n) => !n.read).length;

  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toneIcon = (tone: string) => {
    if (tone === 'warning') return <TriangleAlert className="h-3.5 w-3.5 text-warning-600" />;
    if (tone === 'success') return <CircleCheck className="h-3.5 w-3.5 text-success-600" />;
    return <Info className="h-3.5 w-3.5 text-primary" />;
  };

  return (
    <>
      <Button variant="ghost" size="icon" className="relative" onClick={() => setOpen((o) => !o)} aria-label="Notifications">
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[9px] font-semibold text-white">
            {unread}
          </span>
        )}
      </Button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 bg-navy-900/10"
            />
            <motion.aside
              initial={{ x: '100%', opacity: 0.6 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed right-0 top-0 z-50 flex h-full w-[min(380px,100vw)] flex-col border-l border-slate-200 bg-white shadow-pop"
            >
              <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div>
                  <h2 className="text-sm font-semibold text-navy-800">Notifications</h2>
                  <p className="text-[11px] text-slate-500">{unread} unread</p>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={markAllRead}>
                    <CheckCheck className="h-3.5 w-3.5" /> Mark all
                  </Button>
                  <Button variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Close notifications">
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </header>
              <div className="lf-scroll flex-1 overflow-y-auto">
                {state.notifications.length === 0 && (
                  <p className="px-5 py-10 text-center text-xs text-slate-500">Nothing new. You are all caught up.</p>
                )}
                {state.notifications.map((n, i) => (
                  <motion.div
                    key={n.id}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.04 * i, duration: 0.2 }}
                    className={cn('group relative flex gap-3 border-b border-slate-100 px-5 py-3.5', !n.read && 'bg-primary-50/40')}
                  >
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
                      {toneIcon(n.tone)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-navy-800">{n.title}</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{n.body}</p>
                      <div className="mt-1.5 flex items-center gap-3">
                        <span className="text-[10px] text-slate-400">{timeAgo(n.at)}</span>
                        {n.href && (
                          <Link href={n.href} onClick={() => setOpen(false)} className="text-[10px] font-medium text-primary hover:underline">
                            Open
                          </Link>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => dismissNotification(n.id)}
                      aria-label="Dismiss"
                      className="absolute right-3 top-3 rounded p-1 text-slate-300 opacity-0 transition-opacity hover:bg-slate-100 hover:text-slate-500 group-hover:opacity-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </motion.div>
                ))}
              </div>
              <footer className="border-t border-slate-100 p-3 text-center">
                <Link href="/tasks" onClick={() => setOpen(false)} className="text-[11px] font-medium text-primary hover:underline">
                  View follow-up tasks
                </Link>
              </footer>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
