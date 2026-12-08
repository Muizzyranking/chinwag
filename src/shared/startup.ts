/** Which tabs load when the hub starts: one now, the rest one at a time. */
import type { AppEntry } from './apps';

type Loadable = Pick<AppEntry, 'id' | 'enabled' | 'sleep'>;

/**
 * Picks the tab to load straight away and the tabs to load afterwards.
 * The tab being shown loads even when it is set to sleep; the rest wait.
 */
export function startupQueue(apps: readonly Loadable[], active: string | undefined): { now: string[]; later: string[] } {
  const enabled = apps.filter((a) => a.enabled);
  const chosen = enabled.find((a) => a.id === active) ?? enabled.find((a) => !a.sleep);
  const now = chosen ? [chosen.id] : [];
  return { now, later: enabled.filter((a) => !a.sleep && a.id !== now[0]).map((a) => a.id) };
}
