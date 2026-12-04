/** Decides which apps can open a link, and what each should load for it. */
import { type AppEntry, belongsTo, homeUrl } from './apps';
import { CATALOG, type CatalogApp, CUSTOM, catalogApp } from './catalog';
import { builtInAddress } from './deeplinks';
import { applyTemplate } from './rules';

export const schemeOf = (link: string): string | null => /^([a-z][a-z0-9+.-]+):/i.exec(link.trim())?.[1]?.toLowerCase() ?? null;

const isWeb = (scheme: string | null): boolean => scheme === 'http' || scheme === 'https';

/** Every scheme an app opens: those built in and those added by hand. */
export const schemesOf = (app: AppEntry): string[] => [
  ...new Set([...(catalogApp(app.type)?.schemes ?? []), ...app.links.map((r) => r.scheme)]),
];

/** A web link to a custom app's own site. */
function ownSite(app: AppEntry, link: string): string | null {
  try {
    const url = new URL(link);
    const host = (value: string) => value.replace(/^www\./, '');
    return host(url.hostname) === host(new URL(homeUrl(app)).hostname)
      ? `https://${url.host}${url.pathname}${url.search}${url.hash}`
      : null;
  } catch {
    return null;
  }
}

/** What the app should load for this link, or null if it is not one of its links. */
export function addressFor(app: AppEntry, link: string): string | null {
  const scheme = schemeOf(link);
  if (!scheme) return null;
  if (isWeb(scheme)) {
    if (!app.webLinks) return null;
    return app.type === CUSTOM ? ownSite(app, link.trim()) : builtInAddress(app.type, link);
  }
  const rule = app.links.find((r) => r.scheme === scheme);
  if (rule) {
    const address = applyTemplate(rule.template, link.trim());
    return belongsTo(app, address) ? address : null;
  }
  return catalogApp(app.type)?.schemes.includes(scheme) ? builtInAddress(app.type, link) : null;
}

export interface Destinations {
  /** What a remembered choice is filed under. */
  key: string;
  apps: AppEntry[];
}

/** The key used to remember which of several apps opens links of one kind. */
export const choiceKey = (scheme: string, apps: readonly AppEntry[]): string => {
  const type = apps[0]?.type;
  return type && type !== CUSTOM && apps.every((a) => a.type === type) ? type : scheme;
};

export function destinations(apps: readonly AppEntry[], link: string): Destinations {
  const found = apps.filter((a) => a.enabled && addressFor(a, link) !== null);
  return { key: choiceKey(schemeOf(link) ?? '', found), apps: found };
}

/** The built-in service a link belongs to, whether or not it has been added. */
export function serviceFor(link: string): CatalogApp | undefined {
  return CATALOG.find((c) => builtInAddress(c.type, link) !== null);
}

/** Picks the links out of a command line. */
export function linksIn(argv: readonly string[], apps: readonly AppEntry[]): string[] {
  return argv.filter((argument) => {
    const scheme = schemeOf(argument);
    return (
      scheme !== null &&
      !argument.startsWith('-') &&
      (serviceFor(argument) !== undefined || apps.some((a) => schemesOf(a).includes(scheme) || addressFor(a, argument)))
    );
  });
}
