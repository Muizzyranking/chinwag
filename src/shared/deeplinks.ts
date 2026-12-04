/**
 * What each built-in app should load for a link meant for it. Each function
 * returns null for links that are not that service's.
 */
import { parseLink } from './links';

type Convert = (url: URL, raw: string) => string | null;

const id = (value: string | null): string => (value && /^[A-Za-z0-9_-]{1,64}$/.test(value) ? value : '');
const web = (url: URL): boolean => url.protocol === 'https:' || url.protocol === 'http:';
const bare = (url: URL): string => url.hostname.toLowerCase().replace(/^www\./, '');
const secure = (url: URL): string => `https://${url.host}${url.pathname}${url.search}${url.hash}`;
/** What follows "scheme:" and any slashes. */
const rest = (raw: string): string => raw.replace(/^[a-z][a-z0-9+.-]*:\/*/i, '');

function telegramQuery(url: URL): string | null {
  const parts = url.pathname.split('/').filter(Boolean);
  const [first = '', second = '', third = ''] = parts;
  const extra = url.search.slice(1);
  const link = (action: string, fields: Record<string, string>, keep = true) => {
    const query = [new URLSearchParams(fields).toString(), keep ? extra : ''].filter(Boolean).join('&');
    return `tg://${action}${query ? `?${query}` : ''}`;
  };
  if (['share', 'msg'].includes(first) && url.searchParams.has('url')) return link('msg_url', {});
  if (first === 'joinchat' && id(second)) return link('join', { invite: second });
  if (first.startsWith('+')) {
    const value = first.slice(1);
    if (/^\d{5,15}$/.test(value)) return link('resolve', { phone: value });
    return id(value) ? link('join', { invite: value }) : null;
  }
  if ((first === 'addstickers' || first === 'addemoji') && id(second)) return link(first, { set: second });
  if (first === 'c' && /^\d+$/.test(second) && /^\d+$/.test(third)) return link('privatepost', { channel: second, post: third });
  if (!/^[A-Za-z][A-Za-z0-9_]{3,31}$/.test(first)) return null;
  if (!second) return link('resolve', { domain: first });
  return /^\d+$/.test(second) && parts.length === 2 ? link('resolve', { domain: first, post: second }) : null;
}

const telegram: Convert = (url, raw) => {
  const open = (link: string) => `https://web.telegram.org/a/#?tgaddr=${encodeURIComponent(link)}`;
  if (url.protocol === 'tg:') return open(raw);
  if (!web(url)) return null;
  if (url.hostname === 'web.telegram.org') return secure(url);
  if (!['t.me', 'telegram.me', 'telegram.dog'].includes(bare(url))) return null;
  const link = telegramQuery(url);
  return link ? open(link) : null;
};

const discord: Convert = (url, raw) => {
  const page = /^(channels|invite|users|events)\//;
  if (url.protocol === 'discord:') {
    const path = rest(raw).replace(/^(-|(ptb\.|canary\.)?discord(app)?\.com)\//, '');
    return `https://discord.com/${page.test(path) ? path : 'app'}`;
  }
  if (!web(url)) return null;
  const path = url.pathname.slice(1);
  if (bare(url) === 'discord.gg' && id(path)) return `https://discord.com/invite/${path}${url.search}`;
  return bare(url) === 'discord.com' && page.test(path) ? secure(url) : null;
};

const slack: Convert = (url) => {
  if (url.protocol === 'slack:') {
    const team = id(url.searchParams.get('team'));
    const item = id(url.searchParams.get('id'));
    const action = url.hostname || url.pathname.replace(/\//g, '');
    const client = `https://app.slack.com/client${team ? `/${team}` : ''}`;
    if (item && (action === 'channel' || action === 'app')) {
      return `https://slack.com/app_redirect?${action}=${item}${team ? `&team=${team}` : ''}`;
    }
    return action === 'user' && team && item ? `${client}/${item}` : client;
  }
  if (!web(url) || !/(^|\.)slack\.com$/.test(url.hostname)) return null;
  return /^\/(archives|client|app_redirect|huddle)(\/|$)/.test(url.pathname) ? secure(url) : null;
};

const TEAMS_HOSTS = ['teams.microsoft.com', 'teams.live.com', 'teams.cloud.microsoft'];
const teams: Convert = (url, raw) => {
  if (url.protocol === 'msteams:') {
    const target = rest(raw);
    const host = TEAMS_HOSTS.find((h) => target.startsWith(`${h}/`));
    if (host) return `https://${target}`;
    return `https://teams.microsoft.com/${/^(l\/|meet)/.test(target) ? target : ''}`;
  }
  if (!web(url) || !TEAMS_HOSTS.includes(url.hostname)) return null;
  return /^\/(l\/|meet)/.test(url.pathname) ? secure(url) : null;
};

// Sign-in pages must stay in whichever app or browser asked for them.
const signIn = /^\/(i\/oauth|i\/flow|oauth|uas|login|checkpoint)/;

const linkedin: Convert = (url) => (web(url) && bare(url) === 'linkedin.com' && !signIn.test(url.pathname) ? secure(url) : null);

const x: Convert = (url) => {
  if (url.protocol === 'twitter:') {
    const action = url.hostname || url.pathname.replace(/\//g, '');
    const name = id(url.searchParams.get('screen_name'));
    const post = id(url.searchParams.get('id'));
    if (action === 'user' && name) return `https://x.com/${name}`;
    if (action === 'status' && post) return `https://x.com/i/status/${post}`;
    const message = url.searchParams.get('message');
    return action === 'post' && message ? `https://x.com/intent/post?text=${encodeURIComponent(message)}` : 'https://x.com/home';
  }
  return web(url) && ['x.com', 'twitter.com'].includes(bare(url)) && !signIn.test(url.pathname) ? secure(url) : null;
};

/** WhatsApp links are passed on as they are: the app delivers them itself. */
const whatsapp: Convert = (_url, raw) => (parseLink(raw) ? raw : null);

const converters: Record<string, Convert> = { whatsapp, telegram, discord, slack, teams, linkedin, x };

export function builtInAddress(type: string, link: string): string | null {
  const raw = link.trim();
  try {
    return converters[type]?.(new URL(raw), raw) ?? null;
  } catch {
    return null;
  }
}
