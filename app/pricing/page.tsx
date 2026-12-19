'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { Logo } from '@/components/logo';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const PLANS = [
  {
    name: 'Starter',
    monthly: 1900,
    tagline: 'For a small team replacing spreadsheets',
    seats: '3 seats',
    features: ['1,000 leads', 'Pipeline and tasks', 'Lead capture from your website', 'Email support'],
  },
  {
    name: 'Growth',
    monthly: 4500,
    tagline: 'For a sales team that follows up on everything',
    seats: '10 seats',
    popular: true,
    features: [
      '25,000 leads',
      'Automation rules and follow-up reminders',
      'Reports, smart lead scoring and audit log',
      'WhatsApp and email templates',
      'Role-based permissions',
    ],
  },
  {
    name: 'Scale',
    monthly: 9900,
    tagline: 'For multi-branch and enterprise sales',
    seats: 'Unlimited seats',
    features: ['Unlimited leads', 'Custom roles and permissions', 'API and webhooks', 'Multiple pipelines', 'Priority support'],
  },
];

const FAQ = [
  {
    q: 'Is there a free trial?',
    a: 'Yes. Every workspace starts on a 14-day trial of Growth with no card. You can also open the live demo from the sign-in page and click around a full workspace first.',
  },
  {
    q: 'What happens to my data if I stop paying?',
    a: 'Your workspace stays read-only for 30 days and you can export every lead, activity and report as CSV at any time.',
  },
  {
    q: 'Do you support Arabic?',
    a: 'The interface ships in English today with the Arabic type system in place (IBM Plex Sans Arabic and Alexandria), and an Arabic interface is on the roadmap.',
  },
  {
    q: 'Where is the data stored?',
    a: 'In a Postgres database with row-level security, one tenant per organisation. Every table is scoped to your organisation in the database, not just in the interface.',
  },
  {
    q: 'Can I import my existing leads?',
    a: 'Yes, from Excel or CSV in one step, with duplicate detection on email and phone.',
  },
];

export default function PricingPage() {
  const [annual, setAnnual] = React.useState(false);

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link href="/" aria-label="LeadFlow home">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/login">
                Start free <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-20 pt-14">
        <div className="text-center">
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="text-3xl font-semibold tracking-tight text-navy-800 sm:text-4xl"
          >
            Simple pricing for teams that sell
          </motion.h1>
          <p className="mx-auto mt-3 max-w-xl text-[13.5px] leading-relaxed text-slate-500">
            Every plan includes leads, pipeline, tasks and reports. Upgrade when your team grows, cancel whenever you want.
          </p>

          <div className="mt-6 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1 shadow-sm">
            <button
              onClick={() => setAnnual(false)}
              className={cn('rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors', !annual ? 'bg-navy-800 text-white' : 'text-slate-500 hover:text-navy-800')}
            >
              Monthly
            </button>
            <button
              onClick={() => setAnnual(true)}
              className={cn('rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors', annual ? 'bg-navy-800 text-white' : 'text-slate-500 hover:text-navy-800')}
            >
              Annual <span className={cn('ml-1 rounded px-1.5 py-0.5 text-[10px]', annual ? 'bg-white/15 text-white' : 'bg-accent-50 text-accent-600')}>2 months free</span>
            </button>
          </div>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {PLANS.map((plan, i) => {
            const price = annual ? plan.monthly * 10 : plan.monthly;
            return (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.06 * i, duration: 0.3 }}
                className={cn(
                  'relative flex flex-col rounded-2xl border bg-white p-6 shadow-card transition-all hover:shadow-card-hover',
                  plan.popular ? 'border-primary/40 ring-1 ring-primary/20' : 'border-slate-200',
                )}
              >
                {plan.popular && (
                  <Badge variant="default" className="absolute -top-2.5 left-6 gap-1">
                    <Sparkles className="h-3 w-3" /> Most popular
                  </Badge>
                )}
                <div className="flex items-baseline justify-between">
                  <h2 className="text-base font-semibold text-navy-800">{plan.name}</h2>
                  <span className="text-[11px] text-slate-500">{plan.seats}</span>
                </div>
                <p className="mt-1 text-[12px] leading-relaxed text-slate-500">{plan.tagline}</p>
                <div className="mt-4 flex items-end gap-1">
                  <span className="text-2xl font-semibold tracking-tight text-navy-800">
                    EGP {price.toLocaleString('en-US')}
                  </span>
                  <span className="pb-1 text-[11px] text-slate-500">/{annual ? 'year' : 'month'}</span>
                </div>
                {annual && <p className="mt-0.5 text-[10.5px] text-accent-600">Two months free, billed yearly</p>}
                <ul className="mt-4 flex-1 space-y-1.5">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-1.5 text-[12px] leading-relaxed text-slate-600">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" /> {f}
                    </li>
                  ))}
                </ul>
                <Button className="mt-5 w-full" variant={plan.popular ? 'default' : 'outline'} asChild>
                  <Link href="/login">Start with {plan.name}</Link>
                </Button>
              </motion.div>
            );
          })}
        </div>

        <p className="mt-4 text-center text-[11px] text-slate-500">
          Prices in Egyptian pounds, per workspace. Every plan starts with a 14-day trial and no card.
        </p>

        <section className="mt-14 grid gap-4 lg:grid-cols-3">
          {[
            ['Set up in minutes', 'Create a workspace, import a CSV and your pipeline is live the same afternoon.'],
            ['Your data stays yours', 'Tenant isolation enforced in Postgres with row-level security, plus CSV export at any time.'],
            ['Built for follow-up', 'Automatic reminders when a lead goes quiet, so nothing sits unanswered.'],
          ].map(([title, body], i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + i * 0.05 }}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <h3 className="text-[13px] font-semibold text-navy-800">{title}</h3>
              <p className="mt-1 text-[12px] leading-relaxed text-slate-500">{body}</p>
            </motion.div>
          ))}
        </section>

        <section className="mt-14">
          <h2 className="text-lg font-semibold text-navy-800">Questions people ask before they start</h2>
          <div className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {FAQ.map((item) => (
              <details key={item.q} className="group p-4">
                <summary className="flex cursor-pointer list-none items-center justify-between text-[13px] font-medium text-navy-800">
                  {item.q}
                  <span className="text-slate-400 transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-[12px] leading-relaxed text-slate-500">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-12 rounded-2xl bg-navy-800 p-8 text-center text-white">
          <h2 className="text-xl font-semibold">Ready to see it with your own leads?</h2>
          <p className="mx-auto mt-2 max-w-md text-[12.5px] leading-relaxed text-white/70">
            Open the live demo from the sign-in page, or create a workspace and import your first list in a minute.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button variant="accent" asChild>
              <Link href="/login">Open the demo</Link>
            </Button>
            <Button variant="outline" className="border-white/20 bg-white/5 text-white hover:bg-white/10" asChild>
              <Link href="/login">Create a workspace</Link>
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
