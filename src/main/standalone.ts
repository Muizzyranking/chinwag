/** "Separate apps": this process is one app with one window. */
import { app, BaseWindow, type Input, Menu, nativeTheme } from 'electron';
import { keepsRunning } from '../shared/actions';
import type { AppEntry } from '../shared/apps';
import { shortcut } from '../shared/layout';
import { addressFor, destinations, linksIn } from '../shared/routing';
import type { Settings } from '../shared/settings';
import { syncEntries } from './entries';
import { iconImage } from './icons';
import { listenForNotifications, stopNotifications } from './notify';
import { AppPage } from './page';
import { start } from './process';
import { recordLaunch } from './report';
import { pageShortcut } from './shortcuts';
import { loadSettings } from './store';
import { AppTray } from './tray';
import { flushBeforeQuit, openOutside } from './web';

export function runStandalone(initial: Settings, first: AppEntry): void {
  let settings = initial;
  let entry = first;
  let window: BaseWindow | undefined;
  let page: AppPage | undefined;
  let tray: AppTray | undefined;
  let quitting = false;
  const queued: string[][] = [];

  /** The newest link in the arguments that this app opens. */
  const linkIn = (argv: readonly string[]): string | undefined =>
    linksIn(argv, [entry])
      .filter((url) => addressFor(entry, url) !== null)
      .at(-1);

  function title(): void {
    const unread = page?.unread ?? 0;
    window?.setTitle(unread ? `(${unread}) ${entry.name}` : entry.name);
    tray?.setUnread(unread);
    app.setBadgeCount(unread);
  }

  function fit(): void {
    if (!window || !page) return;
    const { width, height } = window.getContentBounds();
    page.view.setBounds({ x: 0, y: 0, width, height });
  }

  function create(link?: string): void {
    window = new BaseWindow({
      show: false,
      width: 1200,
      height: 800,
      minWidth: 400,
      minHeight: 400,
      title: entry.name,
      icon: iconImage(entry),
      autoHideMenuBar: true,
      backgroundColor: nativeTheme.shouldUseDarkColors ? '#141416' : '#f6f6f7',
    });
    page = new AppPage(entry, {
      unreadChanged: title,
      iconChanged: () => {
        syncEntries(settings);
        window?.setIcon(iconImage(entry));
        tray?.setImage(iconImage(entry));
      },
      link: (url) => {
        // Rules may have changed since this app started.
        settings = loadSettings();
        const here = settings.apps.find((a) => a.id === entry.id);
        if (here?.enabled && addressFor(here, url)) page?.open(url);
        else if (destinations(settings.apps, url).apps.length)
          start(settings, [url]); // the main process routes it
        else openOutside(url);
      },
      input: onInput,
    });
    window.contentView.addChildView(page.view);
    window.on('resize', fit);
    window.on('close', (event) => {
      // An app that may sleep closes properly, to free its memory.
      if (quitting || !keepsRunning(settings) || entry.sleep) return;
      event.preventDefault();
      window?.hide();
    });
    window.on('closed', () => {
      page?.destroy();
      page = window = undefined;
      app.quit();
    });
    fit();
    if (link) page.open(link);
    else page.load();
  }

  function show(): void {
    window?.show();
    window?.focus();
    page?.view.webContents.focus();
  }

  // Tab shortcuts and Ctrl+, are left to the site, which often uses them itself.
  function onInput(event: Electron.Event, input: Input): void {
    const action = shortcut(input)?.action;
    if (!action || !page || ['select', 'next', 'previous', 'toggle-bar', 'settings'].includes(action)) return;
    event.preventDefault();
    if (action === 'quit') app.quit();
    else if (action === 'close') window?.close();
    else pageShortcut(action, page.view.webContents);
  }

  function refreshTray(): void {
    if (!settings.tray) {
      tray?.destroy();
      tray = undefined;
      return;
    }
    tray ??= new AppTray(entry.name, iconImage(entry), show);
    tray.menu([
      { label: `Show ${entry.name}`, click: show },
      { label: 'Chinwag settings', click: () => start(settings, ['--settings']) },
      { type: 'separator' },
      { label: `Quit ${entry.name}`, click: () => app.quit() },
    ]);
    title();
  }

  function reload(): void {
    settings = loadSettings();
    const next = settings.apps.find((a) => a.id === entry.id);
    if (!next?.enabled || settings.mode !== 'separate') {
      app.quit();
      return;
    }
    entry = next;
    nativeTheme.themeSource = settings.theme;
    if (page) page.entry = next;
    refreshTray();
    title();
    // Nothing would be left to reach a hidden window.
    if (!tray && window && !window.isVisible()) app.quit();
  }

  function handle(argv: readonly string[]): void {
    if (argv.includes('--quit')) {
      app.quit();
      return;
    }
    if (argv.includes('--reload')) {
      reload();
      return;
    }
    settings = loadSettings();
    const found = settings.apps.find((a) => a.id === entry.id);
    if (found) {
      entry = found;
      if (page) page.entry = found;
    }
    const link = linkIn(argv);
    if (link) page?.open(link);
    if (!argv.includes('--hidden')) show();
  }

  flushBeforeQuit();
  app.on('before-quit', () => {
    quitting = true;
  });
  app.on('will-quit', stopNotifications);
  app.on('second-instance', (_event, argv) => {
    if (page) handle(argv);
    else queued.push(argv);
  });
  app.on('window-all-closed', () => app.quit());

  void app
    .whenReady()
    .then(() => {
      recordLaunch(`app ${entry.id}`);
      Menu.setApplicationMenu(null);
      listenForNotifications({
        desktopEntry: (item) => `chinwag-${item.id}`,
        clicked: show,
      });
      nativeTheme.themeSource = settings.theme;
      create(linkIn(process.argv));
      refreshTray();
      if (!process.argv.includes('--hidden')) show();
      queued.splice(0).forEach(handle);
    })
    .catch((error: unknown) => {
      console.error(error);
      app.exit(1);
    });
}
