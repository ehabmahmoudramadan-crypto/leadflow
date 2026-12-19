'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ArrowRight, CheckCircle2, Loader2, Lock } from 'lucide-react';
import { Logo } from '@/components/logo';
import { useDemo } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';

export default function ResetPasswordPage() {
  const router = useRouter();
  const { session, ready, updatePassword } = useDemo();
  const [password, setPassword] = React.useState('');
  const [confirm, setConfirm] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [waited, setWaited] = React.useState(false);

  React.useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => setWaited(true), 4000);
    return () => clearTimeout(t);
  }, [ready]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (password !== confirm) {
      toast.error('The two passwords do not match');
      return;
    }
    setBusy(true);
    const { error } = await updatePassword(password);
    setBusy(false);
    if (error) {
      toast.error('Could not set the new password', { description: error });
      return;
    }
    setDone(true);
    toast.success('Password updated', { description: 'You are signed in with the new password.' });
    setTimeout(() => router.push('/'), 1200);
  };

  const linkReady = Boolean(session);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
          <Link href="/login" className="flex items-center gap-2">
            <Logo />
          </Link>
          <Link href="/login" className="text-[13px] text-muted hover:text-foreground">
            Back to sign in
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-12">
        <h1 className="font-display text-2xl font-semibold text-navy-900">Set a new password</h1>
        <p className="mt-1 text-[13px] text-muted">
          Choose a new password for your LeadFlow account. You will stay signed in on this device.
        </p>

        {done ? (
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-success/30 bg-success/5 p-4">
            <CheckCircle2 className="mt-0.5 h-4 w-4 text-success" />
            <div>
              <p className="text-[13px] font-medium text-navy-900">Password updated</p>
              <p className="text-[12px] text-muted">Opening your workspace…</p>
            </div>
          </div>
        ) : !linkReady && waited ? (
          <div className="mt-6 rounded-xl border border-warning/40 bg-warning/5 p-4">
            <p className="text-[13px] font-medium text-navy-900">This link is no longer valid</p>
            <p className="mt-1 text-[12px] text-muted">
              Reset links expire after a while and only work once. Request a new one from the sign-in page.
            </p>
            <Button className="mt-3" size="sm" onClick={() => router.push('/login')}>
              Request a new link
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="password">New password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9"
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm">Repeat the password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <Input
                  id="confirm"
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="pl-9"
                  placeholder="Type it again"
                  autoComplete="new-password"
                />
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={busy || !linkReady}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save the new password
              {!busy && <ArrowRight className="h-3.5 w-3.5" />}
            </Button>
            {!linkReady && (
              <p className="text-center text-[11px] text-muted">Checking your reset link…</p>
            )}
          </form>
        )}
      </main>
    </div>
  );
}
