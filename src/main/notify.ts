/**
 * Shows notifications under each app's own name and icon, through whatever
 * notification daemon the desktop runs.
 */

import { type ChildProcess, execFile, spawn } from 'node:child_process';
import { ipcMain, Notification } from 'electron';
import { type AppEntry, belongsTo } from '../shared/apps';
import { iconPath } from './icons';
import { type AppPage, pageOf } from './page';

const MAX_WAITING = 20;

interface Shown {
  daemonId?: number;
  process?: ChildProcess;
  fallback?: Notification;
}
export interface NotifyOptions {
  /** The launcher entry to credit, when the app has its own. */
  desktopEntry(entry: AppEntry): string | undefined;
  clicked(page: AppPage): void;
}

const shown = new Map<string, Shown>(); // "app id/tag" -> notification
const waiting = new Set<ChildProcess>();
const keys = new Map<string, string>(); // page notification -> slot
let usable = true; // false once notify-send proves to be missing or too old

const text = (value: unknown, limit: number) => (typeof value === 'string' ? value.slice(0, limit) : '');
const markup = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function viaElectron(entry: AppEntry, title: string, body: string, silent: boolean, clicked: () => void): Notification {
  const note = new Notification({ title: `${entry.name}: ${title}`, body, silent, icon: iconPath(entry) });
  note.on('click', clicked);
  note.show();
  return note;
}

function send(
  entry: AppEntry,
  title: string,
  body: string,
  silent: boolean,
  record: Shown,
  replaces: number | undefined,
  desktopEntry: string | undefined,
  clicked: () => void,
): void {
  if (!usable) {
    record.fallback = viaElectron(entry, title, body, silent, clicked);
    return;
  }
  // stdbuf makes notify-send hand over the notification's id at once, instead of
  // holding it until the notification closes.
  const child = spawn(
    'stdbuf',
    [
      '-oL',
      'notify-send',
      `--app-name=${entry.name}`,
      `--icon=${iconPath(entry)}`,
      '--print-id',
      '--action=default=Open',
      ...(replaces ? [`--replace-id=${replaces}`] : []),
      ...(desktopEntry ? [`--hint=string:desktop-entry:${desktopEntry}`] : []),
      ...(silent ? ['--hint=boolean:suppress-sound:true'] : []),
      '--',
      title || entry.name,
      markup(body),
    ],
    { stdio: ['ignore', 'pipe', 'ignore'] },
  );
  record.process = child;
  waiting.add(child);
  if (waiting.size > MAX_WAITING) waiting.values().next().value?.kill();

  const fail = () => {
    if (!usable) return;
    usable = false;
    console.warn('notify-send is unavailable; notifications will show the app name in their title.');
    record.fallback = viaElectron(entry, title, body, silent, clicked);
  };
  let output = '';
  child.stdout.on('data', (chunk: Buffer) => {
    output += chunk.toString();
    const id = /^(\d+)\n/.exec(output)?.[1];
    if (id) record.daemonId = Number(id);
    if (/(^|\n)default\n/.test(output)) {
      output = '';
      clicked();
    }
  });
  child.on('error', fail);
  child.on('close', (code) => {
    waiting.delete(child);
    if (code !== 0 && code !== null && !record.daemonId) fail();
  });
}

function close(record: Shown): void {
  record.fallback?.close();
  if (!record.daemonId) return;
  execFile(
    'gdbus',
    [
      'call',
      '--session',
      '--dest',
      'org.freedesktop.Notifications',
      '--object-path',
      '/org/freedesktop/Notifications',
      '--method',
      'org.freedesktop.Notifications.CloseNotification',
      String(record.daemonId),
    ],
    () => {},
  );
}

export function listenForNotifications(options: NotifyOptions): void {
  ipcMain.on('web:notify', (event, key: unknown, raw: unknown) => {
    const page = pageOf(event.sender);
    // Only the app's own pages, and only while its notifications are on.
    if (!page || typeof key !== 'number' || !page.entry.notifications) return;
    if (!belongsTo(page.entry, event.senderFrame?.url)) return;
    const data = Object(raw) as Record<string, unknown>;
    const tag = text(data.tag, 200);
    const slot = `${page.entry.id}/${tag || `#${event.sender.id}:${key}`}`;
    const record: Shown = {};
    const previous = shown.get(slot);
    previous?.process?.kill();
    shown.set(slot, record);
    if (shown.size > 100) shown.delete(shown.keys().next().value as string);
    send(
      page.entry,
      text(data.title, 200),
      text(data.body, 1000),
      data.silent === true,
      record,
      previous?.daemonId,
      options.desktopEntry(page.entry),
      () => {
        if (event.sender.isDestroyed()) return;
        options.clicked(page);
        event.sender.send('web:notification-clicked', key);
      },
    );
    keys.set(`${event.sender.id}:${key}`, slot);
    if (keys.size > 200) keys.delete(keys.keys().next().value as string);
  });
  ipcMain.on('web:notify-close', (event, key: unknown) => {
    const slot = keys.get(`${event.sender.id}:${String(key)}`);
    const record = slot ? shown.get(slot) : undefined;
    if (record) close(record);
  });
}

export function stopNotifications(): void {
  for (const child of waiting) child.kill();
}
