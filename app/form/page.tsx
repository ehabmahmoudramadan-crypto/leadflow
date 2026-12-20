'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { Logo } from '@/components/logo';
import { getSupabase, supabaseConfigured } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/input';

/**
 * Public lead capture form. One organisation per form key.
 * Submits through the lf_public_lead() function, which creates the lead inside
 * that organisation's pipeline with source "website". No session required.
 */
export default function WebsiteFormPage() {
  const [key, setKey] = React.useState<string | null>(null);
  const [form, setForm] = React.useState({ name: '', company: '', email: '', phone: '', interest: '' });
  const [busy, setBusy] = React.useState(false);
  const [done, setDone] = React.useState(false);

  React.useEffect(() => {
    const k = new URLSearchParams(window.location.search).get('k');
    setKey(k);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Please add your name');
      return;
    }
    if (!form.email.trim() && !form.phone.trim()) {
      toast.error('Add an email or a phone number', { description: 'So the team can reply to you.' });
      return;
    }
    if (!key) {
      toast.error('This form link is not valid', { description: 'Ask the team for a fresh link.' });
      return;
    }
    if (!supabaseConfigured) {
      toast.error('The form is not configured');
      return;
    }
    setBusy(true);
    const { data, error } = await getSupabase().rpc('lf_public_lead', {
      p_key: key,
      p_name: form.name.trim(),
      p_company: form.company.trim(),
      p_email: form.email.trim(),
      p_phone: form.phone.trim(),
      p_interest: form.interest.trim(),
    });
    setBusy(false);
    if (error) {
      toast.error('Could not send your details', { description: error.message });
      return;
    }
    const result = data as { ok?: boolean; error?: string } | null;
    if (!result?.ok) {
      toast.error('Could not send your details', { description: result?.error ?? 'This form link is not valid.' });
      return;
    }
    setDone(true);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-5 py-12">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }} className="w-full max-w-md">
        <div className="mb-6">
          <Logo />
        </div>

        {done ? (
          <div className="rounded-xl border border-success/30 bg-white p-6">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 text-success" />
              <div>
                <h1 className="text-lg font-semibold text-navy-800">Thank you</h1>
                <p className="mt-1 text-[13px] text-slate-600">
                  Your details are with the team. Someone will get back to you shortly.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <>
            <h1 className="text-xl font-semibold text-navy-800">Talk to our team</h1>
            <p className="mt-1 text-[12.5px] text-slate-500">Leave your details and we will be in touch.</p>

            <form onSubmit={submit} className="mt-5 space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="name">Full name *</Label>
                <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ahmed Mostafa" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="company">Company</Label>
                <Input id="company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Nile Real Estate" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@company.com" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+20 100 123 4567" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="interest">What are you looking for?</Label>
                <Textarea
                  id="interest"
                  value={form.interest}
                  onChange={(e) => setForm({ ...form, interest: e.target.value })}
                  placeholder="A CRM for a team of 8"
                  rows={3}
                />
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Send my details
                {!busy && <ArrowRight className="h-3.5 w-3.5" />}
              </Button>
            </form>
          </>
        )}
      </motion.div>
    </div>
  );
}
