/**
 * Service layer.
 *
 * The demo runs entirely in the browser: `demoApi` reads and writes a
 * localStorage repository seeded with realistic data. Every screen goes through
 * this module, never through localStorage directly, so the same calls can be
 * pointed at a real NestJS + PostgreSQL API later by swapping this file's
 * implementation (the method signatures already match the REST contract).
 */
import { buildActivitiesAll, buildWorkspace } from '../seed';
import type { Activity, Workspace } from '../types';

export type DemoState = Workspace & { activities: Record<string, Activity[]> };

export const STORAGE_KEY = 'leadflow.demo.v1';

export function seedState(): DemoState {
  const workspace = buildWorkspace();
  return { ...workspace, activities: buildActivitiesAll(workspace.leads) };
}

export const demoApi = {
  async load(): Promise<DemoState> {
    if (typeof window === 'undefined') return seedState();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return seedState();
      const parsed = JSON.parse(raw) as DemoState;
      if (!parsed?.leads?.length) return seedState();
      return parsed;
    } catch {
      return seedState();
    }
  },
  async save(state: DemoState): Promise<void> {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked: the demo keeps working in memory */
    }
  },
  async reset(): Promise<DemoState> {
    if (typeof window !== 'undefined') window.localStorage.removeItem(STORAGE_KEY);
    return seedState();
  },
};
