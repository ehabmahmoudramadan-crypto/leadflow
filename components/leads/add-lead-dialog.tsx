'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Plus, TriangleAlert } from 'lucide-react';
import { useDemo } from '@/lib/store';
import { SOURCE_LABELS, type LeadSource, type Priority } from '@/lib/types';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export function AddLeadDialog({ trigger }: { trigger: React.ReactNode }) {
  const { state, addLead } = useDemo();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    source: 'website' as LeadSource,
    value: '',
    priority: 'medium' as Priority,
    interest: '',
    tags: '',
    ownerId: state.members.find((m) => m.role === 'agent')?.id ?? 'm_agent1',
    city: 'Cairo',
  });

  const duplicate = React.useMemo(() => {
    const email = form.email.trim().toLowerCase();
    const phone = form.phone.replace(/\s+/g, '');
    if (!email && !phone) return null;
    return (
      state.leads.find(
        (l) => (email && l.email.toLowerCase() === email) || (phone && l.phone.replace(/\s+/g, '') === phone),
      ) ?? null
    );
  }, [form.email, form.phone, state.leads]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.company.trim()) {
      toast.error('Name and company are required');
      return;
    }
    if (state.settings.duplicateCheck && duplicate) {
      toast.error('That lead already exists', {
        description: `${duplicate.name} at ${duplicate.company} already has this ${
          duplicate.email.toLowerCase() === form.email.trim().toLowerCase() ? 'email' : 'phone'
        }. Open that lead, or turn off duplicate detection in Settings to add it anyway.`,
      });
      return;
    }
    const lead = addLead({
      name: form.name.trim(),
      company: form.company.trim(),
      email: form.email.trim() || `${form.name.trim().split(' ')[0].toLowerCase()}@example.com`,
      phone: form.phone.trim() || '+20 100 000 0000',
      source: form.source,
      value: Number(form.value.replace(/[^0-9]/g, '')) || 0,
      priority: form.priority,
      interest: form.interest.trim() || 'Inbound enquiry',
      tags: form.tags
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
      ownerId: form.ownerId,
      city: form.city,
    });
    setOpen(false);
    toast.success('Lead added', {
      description: `${lead.company} is in the New Lead stage and assigned to ${state.members.find((m) => m.id === lead.ownerId)?.name}.`,
    });
    setForm({ ...form, name: '', company: '', email: '', phone: '', value: '', interest: '', tags: '' });
    router.push(`/leads/detail?id=${lead.id}`);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-2xl">
        <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.18 }}>
          <DialogHeader>
            <DialogTitle>Add a lead</DialogTitle>
            <DialogDescription>
              Manual entry. Website forms, WhatsApp and Excel imports land here the same way, with the source attached.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={submit} className="mt-4 space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="lead-name">Full name *</Label>
                <Input id="lead-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ahmed Mostafa" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lead-company">Company *</Label>
                <Input id="lead-company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Nile Real Estate" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lead-email">Email</Label>
                <Input id="lead-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="ahmed@company.com" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lead-phone">Phone</Label>
                <Input id="lead-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+20 100 123 4567" />
              </div>
              <div className="space-y-1.5">
                <Label>Source</Label>
                <Select value={form.source} onValueChange={(v) => setForm({ ...form, source: v as LeadSource })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(SOURCE_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Assigned to</Label>
                <Select value={form.ownerId} onValueChange={(v) => setForm({ ...form, ownerId: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {state.members
                      .filter((m) => m.status === 'active')
                      .map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lead-value">Deal value (EGP)</Label>
                <Input id="lead-value" inputMode="numeric" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} placeholder="120000" />
              </div>
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as Priority })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lead-interest">What are they interested in?</Label>
              <Textarea id="lead-interest" rows={2} value={form.interest} onChange={(e) => setForm({ ...form, interest: e.target.value })} placeholder="Sales pipeline for 40 agents, needs WhatsApp follow-ups" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lead-tags">Tags (comma separated)</Label>
              <Input id="lead-tags" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="real-estate, enterprise" />
            </div>

            {duplicate && (
              <div className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-50 p-2.5">
                <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning-600" />
                <p className="text-[11px] leading-relaxed text-warning-600">
                  Possible duplicate: <span className="font-semibold">{duplicate.name}</span> at {duplicate.company} already exists with this
                  {duplicate.email.toLowerCase() === form.email.trim().toLowerCase() ? ' email' : ' phone'}. You can still add it.
                </p>
              </div>
            )}

            <DialogFooter className="pt-1">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                <Plus className="h-3.5 w-3.5" /> Add lead
              </Button>
            </DialogFooter>
          </form>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
}
