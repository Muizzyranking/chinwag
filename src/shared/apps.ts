/** An app the user has added. The same catalog app can be added more than once. */
import { CATALOG, CUSTOM, catalogApp, SIGN_IN_HOSTS } from './catalog';
import { checkRule, type LinkRule, MAX_RULES } from './rules';

export { CUSTOM };
export const MAX_NAME = 40;

export interface AppEntry {
  id: string;
  /** A catalog type, or "custom". */
  type: string;
  name: string;
  /** Only used by custom apps. */
  url: string;
  hosts: string[];
  /** Disabled apps are not loaded at all. Their sign-in is kept. */
  enabled: boolean;
  /** Hidden apps keep running but have no tab or launcher entry. */
  hidden: boolean;
  /** May be unloaded when idle, to save memory. It cannot notify while asleep. */
  sleep: boolean;
  notifications: boolean;
  /** Whether web links to this service, clicked in another app, open here. */
  webLinks: boolean;
  /** Link schemes added by hand. */
  links: LinkRule[];
}

export const cleanName = (name: string): string => name.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);

const defaults = () => ({ enabled: true, hidden: false, sleep: false, notifications: true, webLinks: true, links: [] });

export const homeUrl = (app: AppEntry): string => catalogApp(app.type)?.url ?? app.url;
export const colourOf = (app: AppEntry): string => catalogApp(app.type)?.colour ?? '#5b2152';
const ownHosts = (app: AppEntry): readonly string[] => catalogApp(app.type)?.hosts ?? app.hosts;

export function matchesHost(pattern: string, host: string): boolean {
  return pattern.startsWith('*.') ? host.endsWith(pattern.slice(1)) : host === pattern;
}

function secureHost(url: string | undefined): string | null {
  try {
    const parsed = new URL(url ?? '');
    return parsed.protocol === 'https:' ? parsed.hostname : null;
  } catch {
    return null;
  }
}

/** The app's own pages: these may use the camera, notifications and so on. */
export function belongsTo(app: AppEntry, url: string | undefined): boolean {
  const host = secureHost(url);
  return host !== null && ownHosts(app).some((p) => matchesHost(p, host));
}

/** Pages that may be shown inside the app, including sign-in providers. */
export function staysInside(app: AppEntry, url: string | undefined): boolean {
  const host = secureHost(url);
  return host !== null && (belongsTo(app, url) || SIGN_IN_HOSTS.includes(host));
}

/** Accepts "example.com" or "*.example.com"; returns null for anything else. */
export function cleanHost(value: string): string | null {
  const host = value.trim().toLowerCase();
  return /^(\*\.)?([a-z0-9-]+\.)+[a-z0-9-]{2,}$/.test(host) || host === 'localhost' ? host : null;
}

function freeId(type: string, taken: readonly string[], random: () => string): string {
  if (type !== CUSTOM && !taken.includes(type)) return type;
  let id = `${type}-${random()}`;
  while (taken.includes(id)) id = `${type}-${random()}`;
  return id;
}

function freeName(base: string, apps: readonly AppEntry[]): string {
  let name = base;
  for (let n = 2; apps.some((a) => a.name === name); n += 1) name = `${base} ${n}`;
  return name;
}

/** Checks a list of link rules for one app. Blank rows are ignored. */
export function checkRules(app: AppEntry, value: unknown): LinkRule[] | { error: string } {
  const rules: LinkRule[] = [];
  for (const item of Array.isArray(value) ? value : []) {
    const raw = Object(item) as { scheme?: unknown; template?: unknown };
    if (!String(raw.scheme ?? '').trim() && !String(raw.template ?? '').trim()) continue;
    const rule = checkRule(raw, (url) => belongsTo(app, url));
    if ('error' in rule) return rule;
    if (rules.some((r) => r.scheme === rule.scheme)) return { error: `${rule.scheme} is listed twice.` };
    rules.push(rule);
  }
  return rules.length > MAX_RULES ? { error: `No more than ${MAX_RULES} link rules per app.` } : rules;
}

export interface NewApp {
  type: string;
  name?: string;
  url?: string;
  /** Extra domains for a custom app, separated by spaces or commas. */
  domains?: string;
  links?: unknown;
}

/** Builds a new entry, or explains why the request is not usable. */
export function createApp(
  request: NewApp,
  apps: readonly AppEntry[],
  reserved: readonly string[],
  random: () => string,
): AppEntry | { error: string } {
  const known = CATALOG.find((a) => a.type === request.type);
  const taken = [...apps.map((a) => a.id), ...reserved];
  if (known) {
    return {
      ...defaults(),
      id: freeId(known.type, taken, random),
      type: known.type,
      name: freeName(known.name, apps),
      url: '',
      hosts: [],
    };
  }
  if (request.type !== CUSTOM) return { error: 'Unknown app.' };

  const name = cleanName(request.name ?? '');
  if (!name) return { error: 'Give the app a name.' };
  let url: URL;
  try {
    const typed = (request.url ?? '').trim();
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(typed) ? typed : `https://${typed}`);
  } catch {
    return { error: 'That web address is not valid.' };
  }
  if (url.protocol !== 'https:' || !cleanHost(url.hostname)) return { error: 'Use an https:// web address.' };
  const bare = url.hostname.replace(/^www\./, '');
  const extra = (request.domains ?? '').split(/[\s,]+/).filter(Boolean);
  const invalid = extra.find((d) => !cleanHost(d));
  if (invalid) return { error: `Not a domain: ${invalid}` };
  const entry: AppEntry = {
    ...defaults(),
    id: freeId(CUSTOM, taken, random),
    type: CUSTOM,
    name: freeName(name, apps),
    url: url.href,
    hosts: [...new Set([url.hostname, bare, `www.${bare}`, ...extra.map((d) => cleanHost(d) as string)])],
  };
  const links = checkRules(entry, request.links);
  return 'error' in links ? links : { ...entry, links };
}
