'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { ArrowRight, Check, Loader2, Lock, Mail, Sparkles } from 'lucide-react';
import { Logo } from '@/components/logo';
import { useDemo } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function LoginPage() {
  const router = useRouter();
  const { signIn, signUp, session, resetPassword } = useDemo();
  const [mode, setMode] = React.useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [name, setName] = React.useState('');
  const [company, setCompany] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [demoBusy, setDemoBusy] = React.useState(false);
  const demoEmail = process.env.NEXT_PUBLIC_DEMO_EMAIL ?? '';
  const demoPassword = process.env.NEXT_PUBLIC_DEMO_PASSWORD ?? '';

  const openDemo = async () => {
    if (!demoEmail || !demoPassword) {
      toast('The demo account is not configured in this build');
      return;
    }
    setDemoBusy(true);
    const { error } = await signIn(demoEmail, demoPassword);
    setDemoBusy(false);
    if (error) {
      toast.error('Could not open the demo', { description: error });
      return;
    }
    toast.success('Opening the demo workspace', { description: 'Shared sandbox: changes anyone makes are visible to everyone.' });
    router.push('/');
  };

  React.useEffect(() => {
    if (session) router.replace('/');
  }, [session, router]);

  const forgot = async () => {
    if (!email.includes('@')) {
      toast.error('Type your work email first', { description: 'We send the reset link to the address in that field.' });
      return;
    }
    setBusy(true);
    const { error } = await resetPassword(email);
    setBusy(false);
    if (error) {
      toast.error('Could not send the reset link', { description: error });
      return;
    }
    toast.success('Reset link sent', { description: `Check ${email} for a link to set a new password.` });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) {
      toast.error('Enter a valid email');
      return;
    }
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setBusy(true);
    if (mode === 'signin') {
      const { error } = await signIn(email, password);
      setBusy(false);
      if (error) {
        toast.error('Could not sign in', { description: error });
        return;
      }
      toast.success('Welcome back', { description: 'Opening your workspace…' });
      router.push('/');
      return;
    }
    const { error, needsConfirm } = await signUp({ name: name || email.split('@')[0], email, password, company: company || 'My workspace' });
    setBusy(false);
    if (error) {
      toast.error('Could not create the account', { description: error });
      return;
    }
    if (needsConfirm) {
      toast.success('Check your email', { description: `We sent a confirmation link to ${email}. Confirm it, then sign in.` });
      setMode('signin');
      return;
    }
    toast.success('Account created', { description: 'Let us set up your company.' });
    router.push('/onboarding');
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-navy-800 p-10 text-white lg:flex">
        <div className="lf-grid-bg absolute inset-0 opacity-20" />
        <div className="relative">
          <Logo tone="dark" />
        </div>
        <div className="relative max-w-md">
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-3xl font-semibold leading-tight tracking-tight"
          >
            Every lead, every follow-up, one clear pipeline.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-3 text-sm leading-relaxed text-white/70"
          >
            LeadFlow replaces the spreadsheet, the WhatsApp thread and the notebook with one workspace your sales team actually keeps up to date.
          </motion.p>
          <div className="mt-8 grid grid-cols-3 gap-4">
            {[
              ['+38%', 'more follow-ups made on time'],
              ['4 days', 'faster average close'],
              ['1 place', 'for leads, deals and reports'],
            ].map(([stat, label], i) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.08 }}
                className="rounded-lg border border-white/10 bg-white/5 p-3"
              >
                <p className="text-lg font-semibold">{stat}</p>
                <p className="mt-0.5 text-[10.5px] leading-snug text-white/60">{label}</p>
              </motion.div>
            ))}
          </div>
        </div>
        <div className="relative flex items-center gap-2 text-[11px] text-white/50">
          <Sparkles className="h-3.5 w-3.5" /> Built for real estate, training, agencies and service teams in Egypt
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-12">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="w-full max-w-sm">
          <div className="mb-6 lg:hidden">
            <Logo />
          </div>
          <h2 className="text-xl font-semibold text-navy-800">Sign in to LeadFlow</h2>
          <p className="mt-1 text-[12.5px] text-slate-500">Sign in to your workspace, or create a new one in a few seconds.</p>

          <Tabs value={mode} onValueChange={(v) => setMode(v as typeof mode)} className="mt-5">
            <TabsList className="w-full">
              <TabsTrigger value="signin" className="flex-1">
                Sign in
              </TabsTrigger>
              <TabsTrigger value="signup" className="flex-1">
                Create account
              </TabsTrigger>
            </TabsList>

            <TabsContent value={mode}>
              <form onSubmit={submit} className="space-y-3">
                {mode === 'signup' && (
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="name">Full name</Label>
                      <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Salma Fathy" />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="company">Company</Label>
                      <Input id="company" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Nile Real Estate" />
                    </div>
                  </>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="email">Work email</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-9" placeholder="you@company.com" autoComplete="email" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    <button type="button" className="text-[11px] text-primary hover:underline" onClick={forgot}>
                      Forgot?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-9" placeholder="At least 6 characters" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {mode === 'signin' ? 'Sign in' : 'Create account'}
                  {!busy && <ArrowRight className="h-3.5 w-3.5" />}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <div className="my-4 flex items-center gap-2 text-[10.5px] uppercase tracking-wide text-slate-400">
            <span className="h-px flex-1 bg-slate-200" /> or <span className="h-px flex-1 bg-slate-200" />
          </div>

          <Button variant="navy" className="w-full" onClick={openDemo} disabled={demoBusy}>
            {demoBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Explore the live demo
          </Button>
          <p className="mt-1.5 text-center text-[10.5px] leading-relaxed text-slate-400">
            A shared sandbox with realistic data. Anyone who opens it can edit it.
          </p>

          <Button
            variant="outline"
            className="mt-3 w-full"
            onClick={() => toast('Google sign-in is not enabled yet', { description: 'Use email and password for now.' })}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4">
              <path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.6z" />
              <path fill="#34A853" d="M12 23.5c3 0 5.5-1 7.3-2.7l-3.7-2.9c-1 .7-2.3 1.1-3.6 1.1-2.8 0-5.2-1.9-6-4.5H2.2v3a11.5 11.5 0 0 0 9.8 6z" />
              <path fill="#FBBC05" d="M6 14.5a6.9 6.9 0 0 1 0-4.4v-3H2.2a11.5 11.5 0 0 0 0 10.4L6 14.5z" />
              <path fill="#EA4335" d="M12 4.9c1.6 0 3 .6 4.2 1.7l3.2-3.2A11.4 11.4 0 0 0 2.2 7.1L6 10.1c.8-2.6 3.2-4.5 6-4.5z" />
            </svg>
            Continue with Google
          </Button>

          <p className="mt-6 text-center text-[11px] leading-relaxed text-slate-500">
            Your workspace is stored in LeadFlow's Postgres database (Supabase, EU region) and scoped to your organisation by row-level security.
          </p>
          <p className="mt-2 text-center text-[11px] text-slate-500">
            No account yet?{' '}
            <button type="button" onClick={() => setMode('signup')} className="font-medium text-primary hover:underline">
              Create a workspace
            </button>{' '}
            ·{' '}
            <Link href="/pricing" className="font-medium text-primary hover:underline">
              See pricing
            </Link>
          </p>

          <ul className="mt-6 space-y-1.5">
            {['Real accounts, real rows, one tenant per organisation', 'Drag-and-drop pipeline with smart lead scoring', 'Reports, automation and an audit log'].map((f) => (
              <li key={f} className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <Check className="h-3 w-3 text-success" /> {f}
              </li>
            ))}
          </ul>
        </motion.div>
      </div>
    </div>
  );
}
