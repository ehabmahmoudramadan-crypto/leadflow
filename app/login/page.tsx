'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { ArrowRight, Loader2, Lock, Mail, PlayCircle } from 'lucide-react';
import { Logo } from '@/components/logo';
import { useDemo } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

// The demo workspace is a real tenant holding sample data. Its credentials are
// build-time configuration so the password never sits in the repository.
const DEMO_EMAIL = process.env.NEXT_PUBLIC_DEMO_EMAIL ?? '';
const DEMO_PASSWORD = process.env.NEXT_PUBLIC_DEMO_PASSWORD ?? '';
const DEMO_READY = Boolean(DEMO_EMAIL && DEMO_PASSWORD);

export default function LoginPage() {
  const router = useRouter();
  const { signIn, signUp, session, resetPassword } = useDemo();
  const [mode, setMode] = React.useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [name, setName] = React.useState('');
  const [company, setCompany] = React.useState('');
  const [busy, setBusy] = React.useState(false);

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

  const openDemo = async () => {
    setBusy(true);
    const { error } = await signIn(DEMO_EMAIL, DEMO_PASSWORD);
    setBusy(false);
    if (error) {
      toast.error('Could not open the demo', { description: error });
      return;
    }
    router.push('/');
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-5 py-12">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }} className="w-full max-w-sm">
        <div className="mb-6">
          <Logo />
        </div>
        <h1 className="text-xl font-semibold text-navy-800">{mode === 'signin' ? 'Sign in to LeadFlow' : 'Create your workspace'}</h1>
        <p className="mt-1 text-[12.5px] text-slate-500">
          {mode === 'signin' ? 'Use your work email and password.' : 'One account per organisation. You will be the owner.'}
        </p>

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
                  {mode === 'signin' && (
                    <button type="button" className="text-[11px] text-primary hover:underline" onClick={forgot}>
                      Forgot?
                    </button>
                  )}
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

        {DEMO_READY && (
          <>
            <div className="mt-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-slate-200" />
              <span className="text-[11px] text-slate-400">or</span>
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <Button variant="outline" className="mt-5 w-full" onClick={openDemo} disabled={busy}>
              <PlayCircle className="h-3.5 w-3.5" />
              Open the demo workspace
            </Button>
          </>
        )}

        <p className="mt-6 text-center text-[11px] text-slate-500">
          <Link href="/pricing" className="font-medium text-primary hover:underline">
            See pricing
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
