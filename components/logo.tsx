import { cn } from '@/lib/utils';

export function Logo({ className, tone = 'light' }: { className?: string; tone?: 'light' | 'dark' }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white shadow-sm">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 17l5-6 4 3 5-7 4 4" />
        </svg>
      </div>
      <span className={cn('text-[15px] font-semibold tracking-tight', tone === 'dark' ? 'text-white' : 'text-navy-800')}>
        Lead<span className="text-primary">Flow</span>
      </span>
    </div>
  );
}
