/** Decides which app a link goes to. */
import { type BaseWindow, BrowserWindow, dialog, session } from 'electron';
import type { AppEntry } from '../shared/apps';
import { parseLink } from '../shared/links';
import { destinations, serviceFor } from '../shared/routing';
import type { Settings } from '../shared/settings';
import { openOutside, userAgent } from './web';

export interface LinkContext {
  settings(): Settings;
  /** Remembers which app opens this kind of link. */
  remember(key: string, id: string): void;
  open(target: AppEntry, url: string): void;
  /** No app is there to open the link. The name is that of the service, if it is one we know. */
  missing(url: string, service?: string): void;
  parent(): BaseWindow | undefined;
}

async function choose(context: LinkContext, key: string, targets: readonly AppEntry[], preferred?: string): Promise<AppEntry | undefined> {
  const settings = context.settings();
  const fixed = targets.find((a) => a.id === preferred) ?? targets.find((a) => a.id === settings.linkTargets[key]);
  if (fixed) return fixed;
  if (targets.length < 2) return targets[0];
  const options: Electron.MessageBoxOptions = {
    title: 'Chinwag',
    message: 'Which one should open this link?',
    buttons: [...targets.map((a) => a.name), 'Cancel'],
    cancelId: targets.length,
    checkboxLabel: 'Always use this one',
  };
  const parent = context.parent();
  const { response, checkboxChecked } = await (parent ? dialog.showMessageBox(parent, options) : dialog.showMessageBox(options));
  const chosen = targets[response];
  if (chosen && checkboxChecked) context.remember(key, chosen.id);
  return chosen;
}

/** Loads WhatsApp's own page for a short link and catches where it leads. */
function followShortLink(url: string): Promise<string | null> {
  const helper = session.fromPartition('link-helper');
  helper.setUserAgent(userAgent);
  helper.setPermissionRequestHandler((_contents, _permission, done) => done(false));
  const window = new BrowserWindow({
    width: 560,
    height: 640,
    title: 'Opening link',
    autoHideMenuBar: true,
    webPreferences: { session: helper, sandbox: true },
  });
  return new Promise((resolve) => {
    let found: string | null = null;
    const intercept = (target: string): boolean => {
      const link = parseLink(target);
      if (!link || link.type === 'landing') return false;
      found = target;
      setImmediate(() => {
        if (!window.isDestroyed()) window.close();
      });
      return true;
    };
    const guard = (event: { preventDefault(): void }, target: string) => {
      if (intercept(target) || !/^https:/i.test(target)) event.preventDefault();
    };
    window.webContents.on('will-navigate', guard);
    window.webContents.on('will-redirect', guard);
    window.webContents.setWindowOpenHandler(({ url: target }) => {
      if (!intercept(target)) openOutside(target);
      return { action: 'deny' };
    });
    window.on('closed', () => resolve(found));
    void window.loadURL(url).catch(() => {});
  });
}

/** @param preferred the app the link was clicked in, if it was one of ours. */
export async function openLink(context: LinkContext, raw: string, preferred?: string): Promise<void> {
  let url = raw;
  const first = parseLink(url);
  if (first?.type === 'landing') {
    const resolved = await followShortLink(first.url);
    if (!resolved) return;
    url = resolved;
  }
  const { key, apps } = destinations(context.settings().apps, url);
  if (!apps.length) return context.missing(url, serviceFor(url)?.name);
  const target = await choose(context, key, apps, preferred);
  if (target) context.open(target, url);
}
