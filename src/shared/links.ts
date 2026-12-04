/** Turns the many forms of WhatsApp link into one description. No Electron imports. */
const WEB = 'https://web.whatsapp.com';

export type Link =
  | { type: 'send'; query: string }
  | { type: 'invite'; query: string }
  /** Short links that only WhatsApp's own web page can resolve. */
  | { type: 'landing'; url: string }
  /** A whatsapp: link with nothing usable in it: just open the app. */
  | { type: 'home' };

function cleanPhone(value: string | null): string {
  const digits = (value ?? '').replace(/[\s+().-]/g, '');
  return /^\d{5,15}$/.test(digits) ? digits : '';
}

function send(phone: string, text: string | null): Link | null {
  const query: string[] = [];
  if (phone) query.push(`phone=${phone}`);
  if (text) query.push(`text=${encodeURIComponent(text)}`);
  return query.length ? { type: 'send', query: query.join('&') } : null;
}

function invite(code: string | null | undefined): Link | null {
  return code && /^[A-Za-z0-9_-]{6,64}$/.test(code) ? { type: 'invite', query: `code=${code}` } : null;
}

/** Returns null when the input is not a WhatsApp link. */
export function parseLink(input: string): Link | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  const param = (name: string) => url.searchParams.get(name);

  if (url.protocol === 'whatsapp:') {
    // Covers both whatsapp://send?... and whatsapp:send?...
    const action = (url.hostname || url.pathname).replace(/\//g, '').toLowerCase();
    if (action === 'send') return send(cleanPhone(param('phone')), param('text')) ?? { type: 'home' };
    if (action === 'chat') return invite(param('code')) ?? { type: 'home' };
    return { type: 'home' };
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const parts = url.pathname.split('/').filter(Boolean);
  const landing: Link = { type: 'landing', url: `https://${url.host}${url.pathname}${url.search}` };

  switch (host) {
    case 'wa.me': {
      if (parts.length === 0) return send('', param('text'));
      const phone = parts.length === 1 ? cleanPhone(parts[0] ?? null) : '';
      return phone ? send(phone, param('text')) : landing;
    }
    case 'api.whatsapp.com':
      if (parts[0] === 'send') return send(cleanPhone(param('phone')), param('text')) ?? landing;
      return parts.length ? landing : null;
    case 'chat.whatsapp.com':
      return invite(parts[0] === 'invite' ? parts[1] : parts[0]);
    case 'web.whatsapp.com':
      if (parts[0] === 'send') return send(cleanPhone(param('phone')), param('text'));
      if (parts[0] === 'accept') return invite(param('code'));
      return null;
    default:
      return null;
  }
}

export function toWebUrl(link: Exclude<Link, { type: 'landing' }>): string {
  if (link.type === 'send') return `${WEB}/send?${link.query}`;
  if (link.type === 'invite') return `${WEB}/accept?${link.query}`;
  return `${WEB}/`;
}

/**
 * The address WhatsApp Web itself would find inside a message. Clicking it in the
 * page opens the chat or invite without reloading.
 */
export function toPageHref(link: Link): string | null {
  const params = new URLSearchParams(link.type === 'send' || link.type === 'invite' ? link.query : '');
  if (link.type === 'invite') return `https://chat.whatsapp.com/${params.get('code')}`;
  if (link.type !== 'send') return null;
  const phone = params.get('phone');
  if (!phone) return `https://api.whatsapp.com/send?${link.query}`;
  const text = params.get('text');
  return `https://wa.me/${phone}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

/** Picks the WhatsApp links out of a command line. */
export function linksIn(argv: readonly string[]): string[] {
  return argv.filter((arg) => /^(whatsapp:|https?:\/\/)/i.test(arg) && parseLink(arg) !== null);
}
