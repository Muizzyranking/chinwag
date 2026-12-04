/** Link rules people add themselves: a scheme, and the web address to open for it. */
export interface LinkRule {
  scheme: string;
  /** May contain {url}, {path}, {query} and {param:name}. */
  template: string;
}

export const MAX_RULES = 12;
const RESERVED = new Set([
  'http',
  'https',
  'file',
  'javascript',
  'data',
  'blob',
  'about',
  'chrome',
  'devtools',
  'view-source',
  'ws',
  'wss',
  'ftp',
  'chinwag',
]);

export function cleanScheme(value: string): string | null {
  const scheme = value
    .trim()
    .toLowerCase()
    .replace(/:(\/\/)?$/, '');
  return /^[a-z][a-z0-9+.-]{1,31}$/.test(scheme) && !RESERVED.has(scheme) ? scheme : null;
}

/** Fills a template. Only {url} and {param:…} are encoded again; the rest is as written. */
export function applyTemplate(template: string, link: string): string {
  const body = link.replace(/^[a-z][a-z0-9+.-]*:\/*/i, '').split('#')[0] as string;
  const mark = body.indexOf('?');
  const path = mark < 0 ? body : body.slice(0, mark);
  const query = mark < 0 ? '' : body.slice(mark + 1);
  return template.replace(/\{(url|path|query|param:([^{}]+))\}/g, (_all, name: string, param?: string) => {
    if (name === 'url') return encodeURIComponent(link);
    if (name === 'path') return path;
    if (name === 'query') return query;
    return encodeURIComponent(new URLSearchParams(query).get(param as string) ?? '');
  });
}

/**
 * Checks a rule. The template's host must be written out, so a link can never
 * choose which site gets loaded, and it must be one of the app's own.
 */
export function checkRule(
  rule: { scheme?: unknown; template?: unknown },
  ownsAddress: (url: string) => boolean,
): LinkRule | { error: string } {
  const scheme = cleanScheme(typeof rule.scheme === 'string' ? rule.scheme : '');
  if (!scheme) return { error: 'A scheme is the part before the colon, such as "mailto". Web addresses cannot be used.' };
  const template = typeof rule.template === 'string' ? rule.template.trim() : '';
  if (!/^https:\/\/[A-Za-z0-9.-]+(:\d+)?([/?#]|$)/.test(template) || template.length > 500) {
    return { error: `Give the web address for ${scheme} links, starting with https:// and the app's domain.` };
  }
  if (!ownsAddress(applyTemplate(template, `${scheme}:x`))) {
    return { error: `The address for ${scheme} links must be on one of this app's domains.` };
  }
  return { scheme, template };
}
