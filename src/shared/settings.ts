import { type AppEntry, CUSTOM, checkRules, cleanHost, cleanName } from './apps';
import { catalogApp } from './catalog';
import { cleanScheme } from './rules';

export type Mode = 'tabs' | 'separate';
export type TabPosition = 'top' | 'left' | 'right';
export type Display = 'auto' | 'x11' | 'wayland';
export type Theme = 'system' | 'light' | 'dark';

export interface Settings {
  version: 2;
  /** null until chosen on first run. */
  mode: Mode | null;
  /** null until chosen; then passed to Chromium as --ozone-platform. */
  display: Display | null;
  tabPosition: TabPosition;
  tabBar: boolean;
  /** Whether Chinwag shows a tray icon. */
  tray: boolean;
  /** Closing the window leaves Chinwag running in the tray. Needs the tray. */
  closeToTray: boolean;
  /** Starts Chinwag, hidden, when you log in. */
  autostart: boolean;
  theme: Theme;
  /** Link schemes Chinwag should be the system's handler for. */
  claimed: string[];
  /** Which app opens a kind of link when several could: key to app id. */
  linkTargets: Record<string, string>;
  apps: AppEntry[];
  /** Removed apps whose data still has to be deleted. */
  pendingDelete: string[];
}

export function defaultSettings(): Settings {
  return {
    version: 2,
    mode: null,
    display: null,
    tabPosition: 'left',
    tabBar: true,
    tray: true,
    closeToTray: true,
    autostart: false,
    theme: 'system',
    claimed: [],
    linkTargets: {},
    apps: [],
    pendingDelete: [],
  };
}

/** Ids become folder and file names, so they are kept strict. */
export const validId = (id: unknown): id is string => typeof id === 'string' && /^[a-z0-9-]{1,40}$/.test(id);

const oneOf = <T extends string>(value: unknown, options: readonly T[]): T | null => (options.includes(value as T) ? (value as T) : null);
const flag = (value: unknown, fallback: boolean): boolean => (typeof value === 'boolean' ? value : fallback);
const record = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

function parseApp(value: unknown): AppEntry | null {
  const raw = record(value);
  const type = typeof raw.type === 'string' ? raw.type : '';
  const known = catalogApp(type);
  if (!validId(raw.id) || (!known && type !== CUSTOM)) return null;
  const url = !known && typeof raw.url === 'string' && raw.url.startsWith('https://') ? raw.url : '';
  const hosts = known ? [] : list(raw.hosts).flatMap((h) => (typeof h === 'string' && cleanHost(h)) || []);
  if (!known && (!url || !hosts.length)) return null;
  const app: AppEntry = {
    id: raw.id,
    type,
    url,
    hosts,
    links: [],
    webLinks: flag(raw.webLinks, true),
    name: cleanName(typeof raw.name === 'string' ? raw.name : '') || known?.name || 'App',
    enabled: flag(raw.enabled, true),
    hidden: flag(raw.hidden, false),
    sleep: flag(raw.sleep, false),
    notifications: flag(raw.notifications, true),
  };
  // Rules are checked one by one, so one bad rule does not lose the others.
  for (const rule of list(raw.links)) {
    const checked = checkRules(app, [...app.links, rule]);
    if (!('error' in checked)) app.links = checked;
  }
  return app;
}

/** Reads a settings file, replacing anything missing or invalid with defaults. */
export function parseSettings(json: string): Settings {
  const result = defaultSettings();
  let raw: Record<string, unknown>;
  try {
    raw = record(JSON.parse(json));
  } catch {
    return result;
  }
  if (raw.version !== 2) return result;
  for (const item of list(raw.apps)) {
    const app = parseApp(item);
    if (app && !result.apps.some((a) => a.id === app.id)) result.apps.push(app);
  }
  result.mode = oneOf<Mode>(raw.mode, ['tabs', 'separate']);
  result.display = oneOf<Display>(raw.display, ['auto', 'x11', 'wayland']);
  result.tabPosition = oneOf<TabPosition>(raw.tabPosition, ['top', 'left', 'right']) ?? result.tabPosition;
  result.tabBar = flag(raw.tabBar, result.tabBar);
  result.tray = flag(raw.tray, result.tray);
  result.closeToTray = flag(raw.closeToTray, result.closeToTray);
  result.autostart = flag(raw.autostart, result.autostart);
  result.theme = oneOf<Theme>(raw.theme, ['system', 'light', 'dark']) ?? result.theme;
  const targets = Object.entries(record(raw.linkTargets));
  // Version 1.1 remembered only a WhatsApp, and whether it had registered.
  if (!raw.linkTargets && raw.linkTarget) targets.push(['whatsapp', raw.linkTarget]);
  result.linkTargets = Object.fromEntries(targets.filter((t): t is [string, string] => result.apps.some((a) => a.id === t[1])));
  const claimed = Array.isArray(raw.claimed) ? raw.claimed : raw.registered === true ? ['whatsapp'] : [];
  result.claimed = [...new Set(claimed.flatMap((s) => (typeof s === 'string' && cleanScheme(s)) || []))];
  result.pendingDelete = list(raw.pendingDelete)
    .filter(validId)
    .filter((id) => !result.apps.some((a) => a.id === id));
  return result;
}
