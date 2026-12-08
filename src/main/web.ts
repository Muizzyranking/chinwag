/** Rules about what web content may do. */
import { app, desktopCapturer, dialog, type Session, session, shell } from 'electron';
import { type AppEntry, belongsTo } from '../shared/apps';
import { profileDir } from './paths';

// Several sites reject unknown browsers, so identify as the bundled Chromium.
export const userAgent =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) ' +
  `Chrome/${process.versions.chrome?.split('.')[0]}.0.0.0 Safari/537.36`;

export function openOutside(url: string): void {
  try {
    if (['http:', 'https:', 'mailto:', 'tel:'].includes(new URL(url).protocol)) {
      void shell.openExternal(url);
    }
  } catch {
    // ignore malformed links
  }
}

const allowed = new Set<string>([
  'notifications',
  'media',
  'fullscreen',
  'clipboard-read',
  'clipboard-sanitized-write',
  'persistent-storage',
  'speaker-selection',
]);
const sessions = new Map<string, Session>();

/** True if this process has opened the app's data. */
export const isOpen = (id: string): boolean => sessions.has(id);

/** The app's own session. Only one process may use it at a time. */
export function sessionFor(entry: AppEntry): Session {
  const existing = sessions.get(entry.id);
  if (existing) return existing;
  const target = session.fromPath(profileDir(entry.id));
  sessions.set(entry.id, target);
  target.setUserAgent(userAgent);

  // Permissions go to the app's own pages only.
  target.setPermissionRequestHandler((contents, permission, done, details) => {
    done(allowed.has(permission) && belongsTo(entry, details.requestingUrl || contents.getURL()));
  });
  target.setPermissionCheckHandler((_contents, permission, origin) => allowed.has(permission) && belongsTo(entry, origin));

  // Screen sharing. On Wayland the desktop portal shows its own picker first
  // and returns only what was chosen; on X11 we have to ask.
  target.setDisplayMediaRequestHandler(async (request, done) => {
    let choice: Electron.DesktopCapturerSource | undefined;
    try {
      if (belongsTo(entry, request.securityOrigin)) {
        const sources = (await desktopCapturer.getSources({ types: ['screen', 'window'] })).slice(0, 8);
        if (sources.length === 1) {
          choice = sources[0];
        } else if (sources.length > 1) {
          const { response } = await dialog.showMessageBox({
            message: `What do you want to share with ${entry.name}?`,
            buttons: [...sources.map((s) => s.name), 'Cancel'],
            cancelId: sources.length,
          });
          choice = sources[response];
        }
      }
    } catch (error) {
      console.error('Screen share failed:', error);
    }
    try {
      done(choice ? { video: choice } : {});
    } catch {
      // Electron throws when a request is rejected this way; nothing to do.
    }
  });
  return target;
}

/** Clears cached files and Service Worker storage, keeping cookies and IndexedDB sign-in. */
export async function clearCache(id: string): Promise<void> {
  const target = sessions.get(id);
  if (!target) return;
  await target.clearStorageData({ storages: ['serviceworkers', 'cachestorage'] });
  await target.clearCache();
}

/** Deletes an app's sign-in from a session this process has open. */
export async function wipe(id: string): Promise<void> {
  const target = sessions.get(id);
  await target?.clearStorageData();
  await target?.clearCache();
}

/** Writes sign-in data to disk before the process ends. */
export function flushBeforeQuit(): void {
  let flushed = false;
  app.on('before-quit', (event) => {
    if (flushed) return;
    event.preventDefault();
    void Promise.all(
      [...sessions.values()].map(async (s) => {
        s.flushStorageData();
        await s.cookies.flushStore();
      }),
    )
      .catch(() => {})
      .finally(() => {
        flushed = true;
        app.quit();
      });
  });
}
