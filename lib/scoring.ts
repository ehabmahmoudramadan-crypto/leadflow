import type { Lead } from './types';

export interface ScoreFactor {
  label: string;
  points: number;
  reason: string;
}

export interface LeadScore {
  score: number;
  band: 'hot' | 'warm' | 'cold';
  factors: ScoreFactor[];
}

const SOURCE_WEIGHT: Record<Lead['source'], { points: number; reason: string }> = {
  referral: { points: 18, reason: 'Referred leads close far more often than cold ones' },
  website: { points: 12, reason: 'Came in through your own website form' },
  whatsapp: { points: 10, reason: 'Started the conversation directly on WhatsApp' },
  linkedin: { points: 8, reason: 'Came from a professional network touch' },
  event: { points: 6, reason: 'Met in person at an event' },
  instagram: { points: 4, reason: 'Social inbound, usually lower intent' },
  cold_call: { points: 2, reason: 'Outbound contact, no expressed interest yet' },
  import: { points: 0, reason: 'Imported list, intent unknown' },
};

/**
 * Smart lead scoring: a transparent 0-100 priority score.
 * Every factor carries the reason behind its points, so the number is
 * explainable instead of a black box.
 */
export function scoreLead(lead: Lead, activityCount: number): LeadScore {
  const factors: ScoreFactor[] = [];

  const source = SOURCE_WEIGHT[lead.source];
  factors.push({ label: 'Lead source', points: source.points, reason: source.reason });

  const engagementPoints = Math.min(24, activityCount * 4);
  factors.push({
    label: 'Engagement',
    points: engagementPoints,
    reason: `${activityCount} logged interaction${activityCount === 1 ? '' : 's'} on the timeline`,
  });

  const days = Math.floor((Date.now() - lead.lastContactAt) / 86_400_000);
  let recency: { points: number; reason: string };
  if (days <= 2) recency = { points: 14, reason: 'Contacted in the last 48 hours' };
  else if (days <= 5) recency = { points: 10, reason: `Last contact ${days} days ago` };
  else if (days <= 10) recency = { points: 6, reason: `Last contact ${days} days ago` };
  else if (days <= 21) recency = { points: 2, reason: `Last contact ${days} days ago, cooling off` };
  else recency = { points: -6, reason: `No contact for ${days} days` };
  factors.push({ label: 'Recency', points: recency.points, reason: recency.reason });

  let valuePoints: number;
  if (lead.value >= 400_000) valuePoints = 18;
  else if (lead.value >= 200_000) valuePoints = 14;
  else if (lead.value >= 100_000) valuePoints = 10;
  else if (lead.value >= 50_000) valuePoints = 6;
  else valuePoints = 2;
  factors.push({
    label: 'Deal value',
    points: valuePoints,
    reason: `${new Intl.NumberFormat('en-US').format(lead.value)} EGP potential`,
  });

  const priorityPoints = lead.priority === 'high' ? 12 : lead.priority === 'medium' ? 6 : 0;
  factors.push({
    label: 'Priority tag',
    points: priorityPoints,
    reason: `Marked ${lead.priority} priority by the team`,
  });

  const stagePoints: Record<Lead['stage'], number> = {
    new: 0,
    contacted: 3,
    qualified: 7,
    proposal: 11,
    negotiation: 15,
    won: 20,
    lost: -25,
  };
  factors.push({
    label: 'Pipeline stage',
    points: stagePoints[lead.stage],
    reason: `Currently in ${lead.stage.replace('_', ' ')}`,
  });

  if (lead.firstResponseHours === null) {
    factors.push({ label: 'First response', points: -8, reason: 'Nobody has replied yet' });
  } else if (lead.firstResponseHours <= 4) {
    factors.push({ label: 'First response', points: 8, reason: `Replied within ${lead.firstResponseHours}h` });
  } else if (lead.firstResponseHours <= 24) {
    factors.push({ label: 'First response', points: 4, reason: `Replied within ${lead.firstResponseHours}h` });
  } else {
    factors.push({
      label: 'First response',
      points: -4,
      reason: `Took ${lead.firstResponseHours}h to reply, over the 24h SLA`,
    });
  }

  const tagPoints = Math.min(6, lead.tags.length * 2);
  factors.push({
    label: 'Fit tags',
    points: tagPoints,
    reason: lead.tags.length ? `Tagged ${lead.tags.join(', ')}` : 'No fit tags set',
  });

  const raw = factors.reduce((sum, f) => sum + f.points, 0);
  const score = Math.max(0, Math.min(100, raw + 20));
  const band: LeadScore['band'] = score >= 70 ? 'hot' : score >= 45 ? 'warm' : 'cold';
  return { score, band, factors: factors.sort((a, b) => b.points - a.points) };
}

export function scoreBandLabel(band: LeadScore['band']) {
  return band === 'hot' ? 'Hot' : band === 'warm' ? 'Warm' : 'Cold';
}
