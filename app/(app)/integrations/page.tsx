'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  Calendar,
  CheckCircle2,
  Globe,
  Hash,
  KeyRound,
  Mail,
  Megaphone,
  MessageCircle,
  Table2,
  Webhook,
  Zap,
} from 'lucide-react';
import { useDemo, useDemoReady } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

const ICONS: Record<string, React.ReactNode> = {
  globe: <Globe className="h-4 w-4" />,
  message: <MessageCircle className="h-4 w-4" />,
  mail: <Mail className="h-4 w-4" />,
  hash: <Hash className="h-4 w-4" />,
  table: <Table2 className="h-4 w-4" />,
  zap: <Zap className="h-4 w-4" />,
  megaphone: <Megaphone className="h-4 w-4" />,
  calendar: <Calendar className="h-4 w-4" />,
};

export default function IntegrationsPage() {
  const { state, toggleIntegration } = useDemo();
  const loading = !useDemoReady();
  const [category, setCategory] = React.useState<'all' | 'Lead capture' | 'Messaging' | 'Email' | 'Data' | 'Automation' | 'Scheduling' | 'Notifications'>('all');

  const list = state.integrations.filter((i) => category === 'all' || i.category === category);
  const connected = state.integrations.filter((i) => i.connected).length;

  return (
    <div>
      <PageHeader
        title="Integrations"
        description="Where leads come from and where notifications go. Each connection maps to a webhook or API key in the production build."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              navigator.clipboard?.writeText('lf_live_9f2c1a7d4b8e6c3a5f0d2e1b');
              toast.success('API key copied', { description: 'Use it for the website form webhook.' });
            }}
          >
            <KeyRound className="h-3.5 w-3.5" /> Copy API key
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={category} onValueChange={(v) => setCategory(v as typeof category)}>
          <TabsList className="flex-wrap">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="Lead capture">Lead capture</TabsTrigger>
            <TabsTrigger value="Messaging">Messaging</TabsTrigger>
            <TabsTrigger value="Email">Email</TabsTrigger>
            <TabsTrigger value="Automation">Automation</TabsTrigger>
            <TabsTrigger value="Scheduling">Scheduling</TabsTrigger>
          </TabsList>
        </Tabs>
        <p className="text-[11px] text-slate-500">
          {connected} of {state.integrations.length} connected
        </p>
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((integration, i) => (
            <motion.div
              key={integration.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04, duration: 0.25 }}
            >
              <Card className={cn('lf-hover flex h-full flex-col p-4', integration.connected && 'border-primary/25')}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        'flex h-9 w-9 items-center justify-center rounded-lg',
                        integration.connected ? 'bg-primary-50 text-primary' : 'bg-slate-100 text-slate-500',
                      )}
                    >
                      {ICONS[integration.logo]}
                    </span>
                    <div>
                      <p className="text-[13px] font-semibold text-navy-800">{integration.name}</p>
                      <p className="text-[10.5px] uppercase tracking-wide text-slate-400">{integration.category}</p>
                    </div>
                  </div>
                  {integration.connected && (
                    <Badge variant="success" className="gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Live
                    </Badge>
                  )}
                </div>
                <p className="mt-2.5 flex-1 text-[11.5px] leading-relaxed text-slate-500">{integration.description}</p>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <span className="truncate text-[10.5px] text-slate-400">{integration.detail}</span>
                  <Button
                    size="sm"
                    variant={integration.connected ? 'outline' : 'default'}
                    onClick={() => {
                      toggleIntegration(integration.id);
                      toast(integration.connected ? 'Disconnected' : 'Connected', {
                        description: integration.connected
                          ? `${integration.name} is no longer sending data.`
                          : `${integration.name} is connected and syncing.`,
                      });
                    }}
                  >
                    {integration.connected ? 'Disconnect' : 'Connect'}
                  </Button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <Webhook className="h-3.5 w-3.5 text-primary" /> Website form webhook
            </CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">Point any form at this endpoint and the lead lands in the New stage</p>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
              <code className="flex-1 truncate text-[11px] text-navy-800">POST https://api.leadflow.app/v1/hooks/forms/eng_ehab</code>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  navigator.clipboard?.writeText('https://api.leadflow.app/v1/hooks/forms/eng_ehab');
                  toast.success('Webhook URL copied');
                }}
              >
                Copy
              </Button>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-500">
              Body: <code className="rounded bg-slate-100 px-1">name, email, phone, company, message, source</code>. Fields are mapped to the lead
              record and the source is kept for reporting.
            </p>
            <div className="rounded-lg border border-slate-200 p-2.5">
              <p className="text-[11px] font-medium text-navy-800">Test payload</p>
              <pre className="mt-1 overflow-x-auto rounded bg-navy-800 p-2 text-[10px] leading-relaxed text-white/90">{`{
  "name": "Ahmed Mostafa",
  "company": "Nile Real Estate",
  "email": "ahmed@nile.example",
  "phone": "+201001234567",
  "source": "website"
}`}</pre>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>API access</CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">For the backend you connect later</p>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <div className="space-y-1">
              <p className="text-[11px] font-medium text-slate-600">Live key</p>
              <div className="flex gap-2">
                <Input readOnly value="lf_live_9f2c1a7d4b8e6c3a5f0d2e1b" className="font-mono text-[11px]" />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    navigator.clipboard?.writeText('lf_live_9f2c1a7d4b8e6c3a5f0d2e1b');
                    toast.success('Key copied');
                  }}
                >
                  Copy
                </Button>
              </div>
            </div>
            <ul className="space-y-1 text-[11px] text-slate-500">
              <li>· Rate limit 600 requests per minute per workspace</li>
              <li>· Webhook events: lead.created, lead.stage_changed, task.overdue</li>
              <li>· Retries with exponential backoff for 24 hours</li>
            </ul>
            <div className="rounded-lg bg-primary-50 p-2.5 text-[11px] leading-relaxed text-primary-700">
              In this demo the endpoints are not live. The service layer in <code>lib/services/api.ts</code> is where a real NestJS API plugs in.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
