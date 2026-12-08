/** What the Chinwag pages may ask for. */
import { type AppEntry, checkRules, cleanName, type NewApp } from './apps';
import { schemesOf } from './routing';
import type { Settings } from './settings';

export type AppChange = Partial<Pick<AppEntry, 'name' | 'enabled' | 'hidden' | 'sleep' | 'notifications' | 'webLinks' | 'links'>>;

export type Preference =
  | { key: 'tabPosition'; value: Settings['tabPosition'] }
  | { key: 'display'; value: 'auto' | 'x11' | 'wayland' }
  | { key: 'tabBar' | 'tray' | 'closeToTray' | 'autostart'; value: boolean }
  | { key: 'theme'; value: Settings['theme'] };

export type Action =
  | { do: 'open'; id: string }
  /** Shows Chinwag's own page, optionally at the dialog for adding an app. */
  | { do: 'settings'; add?: boolean }
  | { do: 'mode'; mode: 'tabs' | 'separate' }
  | { do: 'add'; request: NewApp }
  | { do: 'remove'; id: string }
  /** Sets the whole order of the apps. */
  | { do: 'order'; ids: string[] }
  /** Opens a page of the documentation in the browser. */
  | { do: 'help'; topic: string }
  /** Opens a link the way a clicked one would be opened. */
  | { do: 'open-link'; url: string }
  | { do: 'update'; id: string; change: AppChange }
  | { do: 'move'; id: string; by: -1 | 1 }
  | { do: 'set'; preference: Preference }
  /** Makes Chinwag the system's handler for a scheme, or stops it being. */
  | { do: 'claim'; scheme: string; on: boolean }
  | { do: 'target'; key: string; id: string }
  | { do: 'refresh-links' }
  | { do: 'catalog-icons' }
  | { do: 'icon'; id: string; choose: boolean }
  | { do: 'report' }
  | { do: 'restart' }
  /** Clears cached files and Service Worker storage, keeping the app's sign-in. */
  | { do: 'clear-cache'; id: string }
  /** Deletes the app's sign-in and data, but keeps the app in the list. */
  | { do: 'sign-out'; id: string };

/** The answer to an action: empty, or why it could not be done. */
export interface Outcome {
  error?: string;
}

/** Changes one app. Returns false when nothing changed, or why it cannot be. */
export function updateApp(settings: Settings, id: string, change: AppChange): boolean | { error: string } {
  const app = settings.apps.find((a) => a.id === id);
  if (!app) return false;
  let changed = false;
  if (change.links !== undefined) {
    const links = checkRules(app, change.links);
    if ('error' in links) return links;
    changed = JSON.stringify(links) !== JSON.stringify(app.links);
    app.links = links;
  }
  const name = typeof change.name === 'string' ? cleanName(change.name) : '';
  if (name && name !== app.name) {
    app.name = name;
    changed = true;
  }
  for (const key of ['enabled', 'hidden', 'sleep', 'notifications', 'webLinks'] as const) {
    const value = change[key];
    if (typeof value === 'boolean' && value !== app[key]) {
      app[key] = value;
      changed = true;
    }
  }
  return changed;
}

export function moveApp(settings: Settings, id: string, by: number): boolean {
  const from = settings.apps.findIndex((a) => a.id === id);
  const to = from + Math.sign(by);
  if (from < 0 || to === from || to < 0 || to >= settings.apps.length) return false;
  const [app] = settings.apps.splice(from, 1);
  settings.apps.splice(to, 0, app as AppEntry);
  return true;
}

/** Puts the apps in the given order. Every app must be named once. */
export function reorderApps(settings: Settings, ids: readonly string[]): boolean {
  const same = ids.length === settings.apps.length && new Set(ids).size === ids.length && settings.apps.every((a) => ids.includes(a.id));
  if (!same || settings.apps.every((a, i) => a.id === ids[i])) return false;
  settings.apps = ids.map((id) => settings.apps.find((a) => a.id === id) as AppEntry);
  return true;
}

/** True if closing the window leaves Chinwag running. Without a tray there would be no way back. */
export const keepsRunning = (settings: Settings): boolean => settings.tray && settings.closeToTray;

export function setPreference(settings: Settings, preference: Preference): boolean {
  const { key, value } = preference;
  const valid =
    key === 'tabPosition'
      ? ['top', 'left', 'right'].includes(value as string)
      : key === 'display'
        ? ['auto', 'x11', 'wayland'].includes(value as string)
        : key === 'theme'
          ? ['system', 'light', 'dark'].includes(value as string)
          : (key === 'tabBar' || key === 'tray' || key === 'closeToTray' || key === 'autostart') && typeof value === 'boolean';
  if (!valid || settings[key] === value) return false;
  Object.assign(settings, { [key]: value });
  return true;
}

/** Apps with a tab, in order. */
export const tabbed = (settings: Settings): AppEntry[] => settings.apps.filter((a) => a.enabled && !a.hidden);

/** Remembers which app opens a kind of link; an empty id means ask each time. */
export function setTarget(settings: Settings, key: string, id: string): boolean {
  if (!/^[a-z0-9+.-]{1,32}$/.test(key)) return false;
  if (!id) delete settings.linkTargets[key];
  else if (settings.apps.some((a) => a.id === id)) settings.linkTargets[key] = id;
  else return false;
  return true;
}

/** Every scheme some app opens. */
export const allSchemes = (settings: Settings): string[] => [...new Set(settings.apps.flatMap(schemesOf))].sort();

/** Forgets choices and claims that no app needs any more. Returns the schemes let go. */
export function prune(settings: Settings): string[] {
  for (const [key, id] of Object.entries(settings.linkTargets)) {
    if (!settings.apps.some((a) => a.id === id)) delete settings.linkTargets[key];
  }
  const needed = allSchemes(settings);
  const dropped = settings.claimed.filter((s) => !needed.includes(s));
  settings.claimed = settings.claimed.filter((s) => needed.includes(s));
  return dropped;
}
