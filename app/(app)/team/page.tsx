'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Check, History, Mail, Minus, Plus, Shield, Trash2, UserPlus } from 'lucide-react';
import { useDemo, useDemoReady } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ROLE_LABELS, type Role } from '@/lib/types';
import { cn, formatCurrency, initials, timeAgo } from '@/lib/utils';

const CAPABILITIES: { label: string; roles: Record<Role, boolean> }[] = [
  { label: 'View all leads', roles: { owner: true, admin: true, manager: true, agent: true } },
  { label: 'Create and edit leads', roles: { owner: true, admin: true, manager: true, agent: true } },
  { label: 'Move deals between stages', roles: { owner: true, admin: true, manager: true, agent: true } },
  { label: 'Delete leads and export data', roles: { owner: true, admin: true, manager: false, agent: false } },
  { label: 'Manage automation rules', roles: { owner: true, admin: true, manager: true, agent: false } },
  { label: 'View team performance', roles: { owner: true, admin: true, manager: true, agent: false } },
  { label: 'Invite and remove members', roles: { owner: true, admin: true, manager: false, agent: false } },
  { label: 'Change roles and permissions', roles: { owner: true, admin: false, manager: false, agent: false } },
  { label: 'Billing and subscription', roles: { owner: true, admin: false, manager: false, agent: false } },
];

export default function TeamPage() {
  const { state, inviteMember, updateMemberRole, removeMember } = useDemo();
  const loading = !useDemoReady();
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({ name: '', email: '', role: 'agent' as Role });

  const invite = () => {
    if (!form.name.trim() || !form.email.trim()) {
      toast.error('Name and email are required');
      return;
    }
    inviteMember({ name: form.name.trim(), email: form.email.trim(), role: form.role });
    setOpen(false);
    toast.success('Invitation sent', { description: `${form.email} · ${ROLE_LABELS[form.role]}` });
    setForm({ name: '', email: '', role: 'agent' });
  };

  return (
    <div>
      <PageHeader
        title="Team & permissions"
        description="Roles decide what each person can see and change. Every sensitive action is written to the audit log."
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <UserPlus className="h-3.5 w-3.5" /> Invite member
          </Button>
        }
      />

      <Card className="overflow-hidden">
        {loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="hidden sm:table-cell">Status</TableHead>
                <TableHead className="hidden md:table-cell text-right">Leads</TableHead>
                <TableHead className="hidden lg:table-cell text-right">Won value</TableHead>
                <TableHead className="hidden xl:table-cell">Last active</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.members.map((member, i) => {
                const owned = state.leads.filter((l) => l.ownerId === member.id);
                const wonValue = owned.filter((l) => l.stage === 'won').reduce((s, l) => s + l.value, 0);
                return (
                  <motion.tr
                    key={member.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    className="group border-b border-slate-100 last:border-0 hover:bg-slate-50/70"
                  >
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback style={{ backgroundColor: member.color }}>{initials(member.name)}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-medium text-navy-800">{member.name}</p>
                          <p className="truncate text-[11px] text-slate-500">{member.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="w-[140px]">
                        <Select
                          value={member.role}
                          onValueChange={(v) => {
                            updateMemberRole(member.id, v as Role);
                            toast.success('Role updated', { description: `${member.name} is now ${ROLE_LABELS[v as Role]}` });
                          }}
                          disabled={member.role === 'owner'}
                        >
                          <SelectTrigger className="h-10 text-[12px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {(['admin', 'manager', 'agent'] as Role[]).map((r) => (
                              <SelectItem key={r} value={r}>
                                {ROLE_LABELS[r]}
                              </SelectItem>
                            ))}
                            {member.role === 'owner' && <SelectItem value="owner">Owner</SelectItem>}
                          </SelectContent>
                        </Select>
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Badge variant={member.status === 'active' ? 'success' : 'warning'}>{member.status}</Badge>
                    </TableCell>
                    <TableCell className="hidden text-right text-[12px] md:table-cell">{owned.length}</TableCell>
                    <TableCell className="hidden text-right text-[12px] font-medium text-success-600 lg:table-cell">
                      {formatCurrency(wonValue, state.settings.currency, true)}
                    </TableCell>
                    <TableCell className="hidden text-[11px] text-slate-500 xl:table-cell">{timeAgo(member.lastActiveAt)}</TableCell>
                    <TableCell>
                      {member.role !== 'owner' && (
                        <button
                          onClick={() => {
                            removeMember(member.id);
                            toast('Member removed', { description: member.name });
                          }}
                          aria-label={`Remove ${member.name}`}
                          className="rounded p-1 text-slate-300 opacity-0 transition-all hover:bg-danger-50 hover:text-danger group-hover:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </TableCell>
                  </motion.tr>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-primary" /> Permission matrix
            </CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">What each role can do in this workspace</p>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500">
                  <th className="py-2 text-left font-medium">Capability</th>
                  <th className="py-2 text-center font-medium">Owner</th>
                  <th className="py-2 text-center font-medium">Admin</th>
                  <th className="py-2 text-center font-medium">Manager</th>
                  <th className="py-2 text-center font-medium">Agent</th>
                </tr>
              </thead>
              <tbody>
                {CAPABILITIES.map((cap) => (
                  <tr key={cap.label} className="border-b border-slate-50 last:border-0">
                    <td className="py-1.5 pr-2 text-slate-600">{cap.label}</td>
                    {(['owner', 'admin', 'manager', 'agent'] as Role[]).map((role) => (
                      <td key={role} className="py-1.5 text-center">
                        {cap.roles[role] ? (
                          <Check className="mx-auto h-3.5 w-3.5 text-success" />
                        ) : (
                          <Minus className="mx-auto h-3.5 w-3.5 text-slate-300" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <History className="h-3.5 w-3.5 text-navy-800" /> Audit log
            </CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">Every change, who made it and when</p>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading && <Skeleton className="h-40 w-full" />}
            {!loading &&
              state.audit.slice(0, 10).map((entry, i) => {
                const actor = state.members.find((m) => m.id === entry.actorId);
                return (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="flex gap-2.5 border-b border-slate-50 pb-2.5 last:border-0 last:pb-0"
                  >
                    <Avatar className="h-6 w-6">
                      <AvatarFallback style={{ backgroundColor: actor?.color ?? '#64748B' }} className="text-[8px]">
                        {initials(actor?.name ?? 'LF')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] leading-snug text-navy-800">
                        <span className="font-medium">{actor?.name ?? 'System'}</span>{' '}
                        <span className="text-slate-600">{entry.action.toLowerCase()}</span>{' '}
                        <span className="font-medium">{entry.target}</span>
                      </p>
                      {entry.detail && <p className="text-[10.5px] text-slate-500">{entry.detail}</p>}
                      <p className="text-[10px] text-slate-400">{timeAgo(entry.at)}</p>
                    </div>
                  </motion.div>
                );
              })}
          </CardContent>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-primary" /> Invite a member
            </DialogTitle>
            <DialogDescription>They get an email invitation and land in the role you pick.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="invite-name">Name</Label>
              <Input id="invite-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Hala Mounir" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="invite-email">Work email</Label>
              <Input id="invite-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="hala@company.com" />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v as Role })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="agent">Sales Agent</SelectItem>
                  <SelectItem value="manager">Sales Manager</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={invite}>
              <Plus className="h-3.5 w-3.5" /> Send invite
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
