/**
 * Chinwag itself: the settings window and link router, and in the tabbed layout
 * the home of every app.
 */

import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { app, BaseWindow, clipboard, dialog, type Input, ipcMain, Menu, nativeTheme, type WebContents, WebContentsView } from 'electron';
import {
  type Action,
  allSchemes,
  keepsRunning,
  moveApp,
  type Outcome,
  prune,
  reorderApps,
  setPreference,
  setTarget,
  tabbed,
  updateApp,
} from '../shared/actions';
import { type AppEntry, createApp, homeUrl, type NewApp } from '../shared/apps';
import { CATALOG, catalogApp } from '../shared/catalog';
import { layout, type Shortcut, shortcut } from '../shared/layout';
import { hungButtons, hungChoice } from '../shared/recovery';
import { choiceKey, destinations, linksIn, schemesOf } from '../shared/routing';
import { applyTemplate } from '../shared/rules';
import type { Mode, Settings } from '../shared/settings';
import { startupQueue } from '../shared/startup';
import type { UiChoice, UiScheme, UiState } from '../shared/ui';
import { syncEntries } from './entries';
import {
  catalogIcon,
  ensureSiteIcon,
  iconData,
  iconImage,
  iconPath,
  isLoading,
  loadCatalogIcons,
  removeIcons,
  resetIcon,
  setIconFrom,
} from './icons';
import { type LinkContext, openLink } from './links';
import { listenForNotifications, stopNotifications } from './notify';
import { AppPage, type PageEvents } from './page';
import { appDir, asset, preload, root } from './paths';
import { command, isRunning, start, stop } from './process';
import { claim, handlerOf, isFree, migrate, release } from './register';
import { recordLaunch, reportText } from './report';
import { pageShortcut } from './shortcuts';
import { saveSettings } from './store';
import { AppTray } from './tray';
import { clearCache, flushBeforeQuit, isOpen, openOutside, sessionFor, wipe } from './web';

const SETTINGS = 'settings';
const IDLE = Number(process.env.CHINWAG_SLEEP_MS) || 10 * 60_000;

const DOCS = 'https://muizzyranking.github.io/chinwag/';

export function runHub(settings: Settings): void {
  const displayAtStart = settings.display;
  const pages = new Map<string, AppPage>();
  const lastUsed = new Map<string, number>();
  let window: BaseWindow | undefined;
  let bar: WebContentsView | undefined;
  let panel: WebContentsView | undefined;
  let tray: AppTray | undefined;
  let active = SETTINGS;
  let notice = { text: '', n: 0 };
  let addRequest = 0;
  const handlers: Record<string, UiScheme['handler']> = {};
  let busy = 0; // links being routed
  let quitting = false;
  let switching = false;
  let ready = false;
  let staggerTimer: NodeJS.Timeout | undefined;
  let hang: { id: number; controller: AbortController } | undefined;
  const queued: string[][] = [];

  const tabs = () => settings.mode === 'tabs';
  const find = (id: string) => settings.apps.find((a) => a.id === id);
  const save = () => saveSettings(settings);

  // ---------- Chinwag's own pages ----------

  const say = (text: string): void => {
    notice = { text, n: notice.n + 1 };
  };
  const iconOf = (a: AppEntry) => iconData(iconPath(a));

  function choices(): UiChoice[] {
    const found = new Map<string, { label: string; apps: AppEntry[] }>();
    const add = (key: string, label: string, owners: AppEntry[]) => {
      const entry = found.get(key) ?? { label, apps: [] };
      for (const a of owners) if (!entry.apps.includes(a)) entry.apps.push(a);
      found.set(key, entry);
    };
    const on = settings.apps.filter((a) => a.enabled);
    for (const scheme of allSchemes(settings)) {
      const owners = on.filter((a) => schemesOf(a).includes(scheme));
      const key = choiceKey(scheme, owners);
      add(key, catalogApp(key)?.name ?? `${scheme}:`, owners);
    }
    for (const c of CATALOG)
      add(
        c.type,
        c.name,
        on.filter((a) => a.type === c.type && a.webLinks),
      );
    return [...found]
      .filter(([, v]) => v.apps.length > 1)
      .map(([key, v]) => ({
        key,
        label: v.label,
        target: settings.linkTargets[key] ?? '',
        apps: v.apps.map((a) => ({ id: a.id, name: a.name, icon: iconOf(a) })),
      }));
  }

  function state(): UiState {
    const { mode, display, tabPosition, tabBar, tray: showTray, closeToTray, autostart, theme } = settings;
    return {
      settings: { mode, display, tabPosition, tabBar, tray: showTray, closeToTray, autostart, theme },
      apps: settings.apps.map((a) => ({
        ...a,
        icon: iconOf(a),
        unread: pages.get(a.id)?.unread ?? 0,
        asleep: tabs() && a.enabled && !pages.has(a.id),
        address: homeUrl(a),
        builtIn: [...(catalogApp(a.type)?.schemes ?? [])],
      })),
      catalog: CATALOG.map(({ type, name, colour }) => ({
        type,
        name,
        colour,
        icon: catalogIcon(type),
        loading: isLoading(type),
      })),
      schemes: allSchemes(settings).map((scheme) => ({
        scheme,
        claimed: settings.claimed.includes(scheme),
        handler: handlers[scheme] ?? null,
        apps: settings.apps
          .filter((a) => a.enabled && schemesOf(a).includes(scheme))
          .map((a) => ({ id: a.id, name: a.name, icon: iconOf(a) })),
      })),
      choices: choices(),
      active,
      addRequest,
      notice,
      restartNeeded: settings.display !== displayAtStart,
      startupHint: !/gnome|kde|plasma|xfce|cinnamon|mate|lxqt|lxde|budgie|pantheon|deepin|cosmic|unity/i.test(
        process.env.XDG_CURRENT_DESKTOP ?? '',
      ),
      version: app.getVersion(),
    };
  }

  async function refreshHandlers(): Promise<void> {
    for (const scheme of allSchemes(settings)) handlers[scheme] = await handlerOf(scheme);
    publish();
  }

  /** The window behind the pages should already match them, or each change flashes. */
  function applyTheme(): void {
    nativeTheme.themeSource = settings.theme;
    window?.setBackgroundColor(background());
  }
  const background = () => (nativeTheme.shouldUseDarkColors ? '#141416' : '#f6f6f7');

  const ownContents = (): WebContents[] => [bar, panel].flatMap((view) => (view ? [view.webContents] : []));
  function publish(): void {
    if (quitting) return;
    const current = state();
    for (const contents of ownContents()) contents.send('ui:state', current);
  }

  function ownView(name: 'bar' | 'home'): WebContentsView {
    const view = new WebContentsView({ webPreferences: { preload: preload('ui'), sandbox: true } });
    view.setBackgroundColor(background());
    const contents = view.webContents;
    contents.on('will-navigate', (event) => event.preventDefault());
    contents.setWindowOpenHandler(({ url }) => {
      openOutside(url);
      return { action: 'deny' };
    });
    contents.on('before-input-event', onInput);
    (window as BaseWindow).contentView.addChildView(view);
    // A newly loaded tab bar must not take the keyboard from the app.
    if (name === 'bar') contents.once('did-finish-load', focusContent);
    void contents.loadFile(asset(`ui/${name}.html`));
    return view;
  }

  function closeView(view: WebContentsView | undefined): undefined {
    if (view) {
      window?.contentView.removeChildView(view);
      view.webContents.close();
    }
    return undefined;
  }

  /**
   * Gives the keyboard to whatever is showing. Hiding or closing a neighbouring
   * view takes the focus away a moment later, so ask again after that.
   */
  function focusContent(): void {
    const focus = () => (pages.get(active)?.view ?? panel)?.webContents.focus();
    focus();
    setTimeout(() => {
      if (!quitting && window?.isVisible()) focus();
    }, 100);
  }

  /** Creates and removes Chinwag's pages as needed, then places everything. */
  function arrange(): void {
    if (!window) return;
    if (tabs() && settings.tabBar) bar ??= ownView('bar');
    else bar = closeView(bar);
    if (active === SETTINGS) panel ??= ownView('home');
    else {
      panel = closeView(panel);
      addRequest = 0;
      notice = { text: '', n: notice.n };
    }

    const { width, height } = window.getContentBounds();
    const boxes = layout(width, height, settings.tabPosition, bar !== undefined);
    bar?.setBounds(boxes.bar);
    panel?.setBounds(boxes.page);
    for (const [id, page] of pages) {
      page.setBounds(boxes.page);
      page.setVisible(id === active);
    }
  }

  // ---------- Apps shown as tabs ----------

  const unreadTotal = () => [...pages.values()].reduce((sum, p) => sum + p.unread, 0);

  const reloadPage = (id: string): void => {
    const page = pages.get(id);
    if (page && !page.view.webContents.isDestroyed()) page.view.webContents.reload();
  };

  /** Loads the other tabs one at a time, so several heavy sites do not start together. */
  function staggerLoad(ids: readonly string[]): void {
    clearTimeout(staggerTimer);
    let at = 0;
    const next = (): void => {
      clearTimeout(staggerTimer);
      if (quitting || !tabs()) return;
      while (at < ids.length) {
        const id = ids[at++];
        if (!id) continue;
        const entry = find(id);
        if (!entry?.enabled || entry.sleep || pages.has(id)) continue;
        const page = ensurePage(entry).page;
        let done = false;
        const step = (): void => {
          if (done) return;
          done = true;
          clearTimeout(staggerTimer);
          page.view.webContents.off('did-finish-load', step);
          next();
        };
        page.view.webContents.once('did-finish-load', step);
        staggerTimer = setTimeout(step, 4000);
        page.load();
        return;
      }
    };
    next();
  }

  /** Offers a way out of a page that Chromium reports as unresponsive. */
  function waitForPage(page: AppPage): void {
    if (hang || page.view.webContents.isDestroyed()) return;
    const id = page.view.webContents.id;
    const controller = new AbortController();
    hang = { id, controller };
    const canSleep = tabs();
    const options: Electron.MessageBoxOptions = {
      type: 'warning',
      title: 'Chinwag',
      message: `${page.entry.name} is not responding`,
      detail: canSleep
        ? 'Wait a little longer, reload the page, or put the tab to sleep to free it.'
        : 'Wait a little longer, or reload the page.',
      buttons: hungButtons(canSleep),
      defaultId: 0,
      cancelId: 0,
      signal: controller.signal,
    };
    const parent = window?.isVisible() ? window : undefined;
    void (parent ? dialog.showMessageBox(parent, options) : dialog.showMessageBox(options))
      .then(({ response }) => {
        if (hang?.controller !== controller) return;
        hang = undefined;
        if (page.view.webContents.isDestroyed()) return;
        const choice = hungChoice(response, canSleep);
        if (choice === 'reload') page.view.webContents.reload();
        else if (choice === 'sleep') {
          dropPage(page.entry.id);
          publish();
        }
      })
      .catch(() => {
        if (hang?.controller === controller) hang = undefined;
      });
  }

  function pageRecovered(page: AppPage): void {
    if (hang?.id !== page.view.webContents.id) return;
    hang.controller.abort();
    hang = undefined;
  }

  function openDevToolsForActive(): void {
    const contents = pages.get(active)?.view.webContents;
    if (!contents || contents.isDestroyed() || contents.isDevToolsOpened()) return;
    contents.openDevTools({ mode: 'detach' });
  }

  function updateTitle(): void {
    const unread = unreadTotal();
    const name = find(active)?.name ?? 'Chinwag';
    window?.setTitle(unread ? `(${unread}) ${name}` : name);
    tray?.setUnread(unread);
    app.setBadgeCount(unread);
  }

  const pageEvents: PageEvents = {
    unreadChanged: () => {
      updateTitle();
      publish();
    },
    iconChanged: () => {
      syncEntries(settings);
      publish();
    },
    link: (url, from) => {
      if (destinations(settings.apps, url).apps.length) void route(url, from.id);
      else openOutside(url);
    },
    input: onInput,
    unresponsive: (page) => waitForPage(page),
    responsive: (page) => pageRecovered(page),
  };

  /** Loads an app into the window if it is not there. */
  function ensurePage(entry: AppEntry): { page: AppPage; created: boolean } {
    const existing = pages.get(entry.id);
    if (existing) return { page: existing, created: false };
    const page = new AppPage(entry, pageEvents);
    pages.set(entry.id, page);
    lastUsed.set(entry.id, Date.now());
    page.setVisible(false);
    page.attach((window as BaseWindow).contentView);
    return { page, created: true };
  }

  function dropPage(id: string): void {
    const page = pages.get(id);
    if (!page) return;
    pages.delete(id);
    if (window) page.detach(window.contentView);
    page.destroy();
    updateTitle();
  }

  function select(id: string, url?: string): void {
    if (!window) return;
    lastUsed.set(active, Date.now());
    const entry = tabs() ? find(id) : undefined;
    if (entry?.enabled) {
      const { page, created } = ensurePage(entry);
      if (url) page.open(url);
      else if (created) page.load();
      active = entry.id;
    } else {
      active = SETTINGS;
    }
    arrange();
    updateTitle();
    publish();
    focusContent();
  }

  function sleepIdle(): void {
    for (const [id, page] of pages) {
      if (id === active && window?.isVisible()) lastUsed.set(id, Date.now());
      else if (page.entry.sleep && !page.view.webContents.isCurrentlyAudible() && Date.now() - (lastUsed.get(id) ?? 0) >= IDLE) {
        dropPage(id);
        publish();
      }
    }
  }

  // ---------- The window and tray ----------

  /** @param linked an app about to receive a link, which then loads straight to it. */
  function createWindow(linked?: string): void {
    if (window) return;
    window = new BaseWindow({
      show: false,
      width: 1200,
      height: 800,
      minWidth: 480,
      minHeight: 400,
      title: 'Chinwag',
      icon: iconImage(),
      autoHideMenuBar: true,
      backgroundColor: background(),
    });
    window.on('resize', arrange);
    window.on('show', () => {
      if (active !== SETTINGS && !pages.has(active)) select(active);
    });
    window.on('close', (event) => {
      if (quitting || !tabs() || !keepsRunning(settings)) return;
      event.preventDefault();
      window?.hide();
    });
    window.on('closed', () => {
      clearTimeout(staggerTimer);
      hang?.controller.abort();
      hang = undefined;
      for (const view of [bar, panel]) view?.webContents.close();
      for (const page of pages.values()) page.destroy();
      pages.clear();
      window = bar = panel = undefined;
      app.quit();
    });

    active = SETTINGS;
    if (tabs()) {
      const first = linked ?? tabbed(settings)[0]?.id;
      const { now, later } = startupQueue(settings.apps, first);
      for (const id of now) {
        if (id === linked) continue; // select() below loads it with its link
        const entry = find(id);
        if (entry) ensurePage(entry).page.load();
      }
      active = tabbed(settings)[0]?.id ?? SETTINGS;
      if (!linked) select(active);
      staggerLoad(later.filter((id) => id !== linked));
    }
    if (!linked && !tabs()) select(active);
  }

  function show(id?: string, url?: string): void {
    createWindow(url ? id : undefined);
    if (id) select(id, url);
    (window as BaseWindow).show();
    (window as BaseWindow).focus();
  }

  function refreshTray(): void {
    if (!tabs() || !settings.tray) {
      tray?.destroy();
      tray = undefined;
      return;
    }
    tray ??= new AppTray('Chinwag', iconImage(), () => show());
    tray.menu([
      { label: 'Show Chinwag', click: () => show() },
      { type: 'separator' },
      ...settings.apps.filter((a) => a.enabled).map((a) => ({ label: a.name, click: () => show(a.id) })),
      { type: 'separator' },
      { label: 'Settings', click: () => show(SETTINGS) },
      { label: 'Quit Chinwag', click: () => app.quit() },
    ]);
    tray.setUnread(unreadTotal());
  }

  function onInput(event: Electron.Event, input: Input): void {
    const found = shortcut(input);
    if (!found) return;
    event.preventDefault();
    // Acting later lets the key event finish before views change.
    setImmediate(() => act(found));
  }

  function act(found: Shortcut): void {
    if (found.action === 'quit') {
      app.quit();
      return;
    }
    if (found.action === 'close') {
      window?.close();
      return;
    }
    if (found.action === 'settings') {
      select(SETTINGS);
      return;
    }
    if (!tabs()) return;
    const order = tabbed(settings);
    if (found.action === 'toggle-bar') {
      void perform({ do: 'set', preference: { key: 'tabBar', value: !settings.tabBar } });
    } else if (found.action === 'select') {
      const entry = order[found.index];
      if (entry) select(entry.id);
    } else if (found.action === 'next' || found.action === 'previous') {
      const at = order.findIndex((a) => a.id === active);
      const step = found.action === 'next' ? 1 : -1;
      const entry = order[at < 0 ? 0 : (at + step + order.length) % order.length];
      if (entry) select(entry.id);
    } else {
      const page = pages.get(active);
      if (page) pageShortcut(found.action, page.view.webContents);
    }
  }

  // ---------- Links ----------

  function openApp(target: AppEntry, url?: string): void {
    if (!target.enabled) return;
    if (tabs()) show(target.id, url);
    else if (settings.mode === 'separate') start(settings, [`--app=${target.id}`, ...(url ? [url] : [])]);
  }

  const links: LinkContext = {
    settings: () => settings,
    remember: (key, id) => {
      setTarget(settings, key, id);
      save();
      publish();
    },
    open: openApp,
    missing: (url, service) => {
      if (!service) return openOutside(url);
      say(`Add ${service} or turn it on, sign in, then open the link again.`);
      show(SETTINGS);
    },
    parent: () => (window?.isVisible() ? window : undefined),
  };

  async function route(url: string, preferred?: string): Promise<void> {
    busy += 1;
    try {
      if (settings.mode === null) {
        say('Choose a layout and add an app, then open the link again.');
        show(SETTINGS);
      } else {
        await openLink(links, url, preferred);
      }
    } finally {
      busy -= 1;
      quitIfIdle();
    }
  }

  /** With separate apps, nothing here needs to run without a window. */
  function quitIfIdle(): void {
    if (settings.mode === 'separate' && !window && busy === 0) app.quit();
  }

  /** Asks the system to send these schemes here. Packages only claim ones nobody has. */
  async function takeOver(schemes: readonly string[], onlyFree: boolean): Promise<string[]> {
    const wanted: string[] = [];
    for (const scheme of schemes) {
      if (!onlyFree || (await isFree(scheme))) wanted.push(scheme);
    }
    if (!wanted.length) return [];
    settings.claimed = [...new Set([...settings.claimed, ...wanted])];
    save();
    syncEntries(settings);
    await claim(wanted);
    await refreshHandlers();
    return wanted;
  }

  /** Lets go of links no app opens any more. */
  async function tidyClaims(): Promise<void> {
    const dropped = prune(settings);
    if (!dropped.length) return;
    save();
    syncEntries(settings);
    release(dropped);
    for (const scheme of dropped) delete handlers[scheme];
  }

  // ---------- Changes ----------

  const running = () => settings.apps.filter((a) => isRunning(a.id));
  const tellRunning = (apps: readonly AppEntry[]) => {
    for (const a of apps) if (isRunning(a.id)) start(settings, [`--app=${a.id}`, '--reload']);
  };

  async function stopApps(): Promise<string | null> {
    for (const a of running()) {
      if (!(await stop(settings, a.id))) return `Close ${a.name} and try again.`;
    }
    return null;
  }

  /** A fresh process releases any data this one was using. */
  function restart(): void {
    app.relaunch({ args: [...command(settings).slice(1), '--settings'] });
    app.quit();
  }

  async function setMode(mode: Mode): Promise<Outcome> {
    if (switching || mode === settings.mode) return {};
    switching = true;
    // Only one process may use an app's data, so close the others first.
    if (settings.mode === 'separate') {
      const error = await stopApps();
      if (error) {
        switching = false;
        return { error };
      }
    }
    const first = settings.mode === null;
    settings.mode = mode;
    save();
    syncEntries(settings);
    if (!first) {
      restart();
      return {};
    }
    switching = false;
    refreshTray();
    select(SETTINGS);
    return {};
  }

  async function addApp(request: NewApp): Promise<Outcome> {
    if (settings.mode === null) return { error: 'Choose a layout first.' };
    const result = createApp(request, settings.apps, settings.pendingDelete, () => randomBytes(2).toString('hex'));
    if ('error' in result) return result;
    settings.apps.push(result);
    save();
    syncEntries(settings);
    say(tabs() ? `${result.name} added.` : `${result.name} is now in your app launcher.`);
    void ensureSiteIcon(result).then((added) => {
      if (!added) return;
      syncEntries(settings);
      refreshTray();
      publish();
    });
    refreshTray();
    if (tabs()) select(result.id);
    else publish();
    // Your own rules are a request. Built-in schemes are only taken when free.
    const own = result.links.map((r) => r.scheme);
    if (own.length) await takeOver(own, false);
    if (app.isPackaged)
      await takeOver(
        schemesOf(result).filter((s) => !own.includes(s)),
        true,
      );
    else void refreshHandlers();
    return {};
  }

  async function removeApp(id: string): Promise<Outcome> {
    const entry = find(id);
    if (!entry) return {};
    if (!(await stop(settings, id))) return { error: `Close ${entry.name} and try again.` };
    const open = isOpen(id);
    dropPage(id);
    settings.apps = settings.apps.filter((a) => a.id !== id);
    // Files in use are cleared now and deleted at the next start.
    if (open) settings.pendingDelete.push(id);
    save();
    if (open) await wipe(id);
    else fs.rmSync(appDir(id), { recursive: true, force: true });
    await tidyClaims();
    syncEntries(settings);
    removeIcons(id);
    refreshTray();
    publish();
    return {};
  }

  async function updateOne(action: Extract<Action, { do: 'update' }>): Promise<Outcome> {
    const current = find(action.id);
    const before = new Set(current ? schemesOf(current) : []);
    const done = updateApp(settings, action.id, Object(action.change));
    if (typeof done === 'object') return done;
    if (!done) return {};
    save();
    const entry = find(action.id) as AppEntry;
    if (tabs()) {
      if (!entry.enabled) dropPage(entry.id);
      else if (!entry.sleep && window && !pages.has(entry.id)) ensurePage(entry).page.load();
      arrange();
    } else if (!entry.enabled) {
      await stop(settings, entry.id);
    } else {
      tellRunning([entry]);
    }
    const added = schemesOf(entry).filter((s) => !before.has(s));
    if (added.length) await takeOver(added, false);
    await tidyClaims();
    syncEntries(settings);
    refreshTray();
    publish();
    return {};
  }

  async function chooseIcon(entry: AppEntry): Promise<Outcome> {
    const parent = window;
    const options: Electron.OpenDialogOptions = {
      title: `Icon for ${entry.name}`,
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'svg', 'webp', 'ico'] }],
    };
    const { canceled, filePaths } = await (parent ? dialog.showOpenDialog(parent, options) : dialog.showOpenDialog(options));
    if (canceled || !filePaths[0]) return {};
    if (!setIconFrom(entry, filePaths[0])) return { error: 'That image could not be read.' };
    syncEntries(settings);
    refreshTray();
    publish();
    return {};
  }

  async function perform(action: Action): Promise<Outcome> {
    switch (action.do) {
      case 'open': {
        const entry = find(action.id);
        if (entry) openApp(entry);
        return {};
      }
      case 'settings':
        if (action.add) addRequest += 1;
        select(SETTINGS);
        return {};
      case 'mode':
        return action.mode === 'tabs' || action.mode === 'separate' ? setMode(action.mode) : {};
      case 'add':
        return addApp(Object(action.request) as NewApp);
      case 'remove':
        return removeApp(action.id);
      case 'order':
        if (Array.isArray(action.ids) && reorderApps(settings, action.ids.map(String))) {
          save();
          refreshTray();
        }
        publish();
        return {};
      case 'help': {
        if (/^[a-z-]{1,24}$/.test(String(action.topic))) openOutside(`${DOCS}${action.topic}`);
        return {};
      }
      case 'open-link': {
        const url = String(action.url).trim().slice(0, 2000);
        if (!url) return {};
        if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) return { error: 'Paste a full link, such as https://x.com/…' };
        await route(url);
        return {};
      }
      case 'update':
        return updateOne(action);
      case 'move':
        if (moveApp(settings, action.id, action.by)) {
          save();
          refreshTray();
        }
        publish();
        return {};
      case 'set': {
        if (!setPreference(settings, Object(action.preference))) return {};
        save();
        syncEntries(settings);
        if (action.preference.key === 'theme') applyTheme();
        if (action.preference.key === 'tray' || action.preference.key === 'closeToTray') {
          refreshTray();
          if (!tabs()) tellRunning(settings.apps);
        }
        arrange();
        focusContent();
        publish();
        return {};
      }
      case 'claim': {
        if (!allSchemes(settings).includes(String(action.scheme))) return {};
        if (action.on) {
          await takeOver([action.scheme], false);
          const mine = handlers[action.scheme]?.ours;
          say(mine ? `Chinwag now opens ${action.scheme}: links.` : 'Could not change it. Is the xdg-utils package installed?');
        } else {
          settings.claimed = settings.claimed.filter((s) => s !== action.scheme);
          save();
          syncEntries(settings);
          release([action.scheme]);
          await refreshHandlers();
        }
        return {};
      }
      case 'target':
        if (setTarget(settings, String(action.key), String(action.id))) {
          save();
          publish();
        }
        return {};
      case 'refresh-links':
        await refreshHandlers();
        return {};
      case 'catalog-icons':
        loadCatalogIcons(publish);
        publish();
        return {};
      case 'icon': {
        const entry = find(action.id);
        if (!entry) return {};
        if (action.choose) return chooseIcon(entry);
        resetIcon(entry);
        syncEntries(settings);
        publish();
        void ensureSiteIcon(entry).then((added) => {
          if (added) syncEntries(settings);
          publish();
        });
        return {};
      }
      case 'report': {
        const text = reportText();
        await clipboard.writeText(text);
        const file = path.join(root(), 'report.txt');
        fs.writeFileSync(file, text);
        say(`Copied. Also saved to ${file}`);
        publish();
        return {};
      }
      case 'restart': {
        if (switching) return {};
        const error = tabs() ? null : await stopApps();
        if (error) return { error };
        restart();
        return {};
      }
      case 'clear-cache': {
        const entry = find(action.id);
        if (!entry) return {};
        let message = `Clearing the cache for ${entry.name}…`;
        if (tabs()) {
          sessionFor(entry);
          await clearCache(entry.id);
          reloadPage(entry.id);
          message = `Cache cleared for ${entry.name}.`;
        } else if (!entry.enabled) {
          return { error: `Turn ${entry.name} on first, then clear its cache.` };
        } else if (isRunning(entry.id)) {
          start(settings, [`--app=${entry.id}`, '--clear-cache']);
        } else {
          start(settings, [`--app=${entry.id}`, '--clear-cache', '--hidden', '--once']);
        }
        say(message);
        publish();
        return {};
      }
      case 'sign-out': {
        const entry = find(action.id);
        if (!entry) return {};
        let message = `Signing out of ${entry.name}…`;
        if (tabs()) {
          sessionFor(entry);
          await wipe(entry.id);
          reloadPage(entry.id);
          message = `Signed out of ${entry.name}.`;
        } else if (isRunning(entry.id)) {
          start(settings, [`--app=${entry.id}`, '--sign-out']);
        } else {
          fs.rmSync(appDir(entry.id), { recursive: true, force: true });
          message = `Signed out of ${entry.name}.`;
        }
        say(message);
        publish();
        return {};
      }
    }
  }

  // ---------- Start-up and later launches ----------

  async function handle(argv: readonly string[], first: boolean): Promise<void> {
    if (argv.includes('--quit')) {
      if (settings.mode === 'separate') await stopApps();
      return app.quit();
    }
    const urls = linksIn(argv, settings.apps);
    const wanted = find(argv.find((a) => a.startsWith('--app='))?.slice(6) ?? '');
    const hidden = argv.includes('--hidden');
    if (urls.length) {
      for (const url of urls) await route(url);
    } else if (argv.includes('--settings') || settings.mode === null) {
      show(SETTINGS);
    } else if (wanted?.enabled) {
      openApp(wanted);
    } else if (hidden && settings.mode === 'separate') {
      for (const a of settings.apps) {
        if (a.enabled && !a.sleep) start(settings, [`--app=${a.id}`, '--hidden']);
      }
    } else if (hidden) {
      createWindow();
      // Without a tray there would be no way back to a hidden window.
      if (!settings.tray) window?.show();
    } else {
      show();
    }
    // Tabbed apps keep notifying whatever Chinwag was started to do.
    if (first && tabs()) createWindow();
    if (first && tabs() && !hidden && urls.length) window?.show();
    if (argv.includes('--devtools')) openDevToolsForActive();
    quitIfIdle();
  }

  flushBeforeQuit();
  app.on('before-quit', () => {
    quitting = true;
    clearTimeout(staggerTimer);
    hang?.controller.abort();
    hang = undefined;
  });
  app.on('will-quit', stopNotifications);
  app.on('window-all-closed', () => quitIfIdle());
  app.on('second-instance', (_event, argv) => {
    if (ready) void handle(argv, false);
    else queued.push(argv);
  });

  void app
    .whenReady()
    .then(async () => {
      recordLaunch(`chinwag (${settings.mode ?? 'first run'})`);
      // Delete data of removed apps before anything can open it again.
      for (const id of settings.pendingDelete) fs.rmSync(appDir(id), { recursive: true, force: true });
      if (settings.pendingDelete.length) {
        settings.pendingDelete = [];
        save();
      }
      Menu.setApplicationMenu(null);
      applyTheme();
      ipcMain.handle('ui:get', (event) => (ownContents().includes(event.sender) ? state() : null));
      ipcMain.handle('ui:act', async (event, action: unknown): Promise<Outcome> => {
        if (!ownContents().includes(event.sender)) return { error: 'Not allowed.' };
        try {
          return await perform(Object(action) as Action);
        } catch (error) {
          console.error(error);
          return { error: 'Something went wrong. Try again.' };
        }
      });
      ipcMain.handle('ui:preview', (event, template: unknown, scheme: unknown) => {
        if (!ownContents().includes(event.sender)) return '';
        return applyTemplate(String(template).slice(0, 500), `${String(scheme).slice(0, 32)}:sample/path?id=42&name=Ada`);
      });
      nativeTheme.on('updated', () => {
        window?.setBackgroundColor(background());
        publish();
      });
      listenForNotifications({
        desktopEntry: () => undefined,
        clicked: (page) => show(page.entry.id),
      });
      syncEntries(settings);
      refreshTray();
      ready = true;
      void migrate(settings.claimed).then(refreshHandlers);
      setInterval(sleepIdle, Math.min(IDLE, 30_000)).unref();
      await handle(process.argv, true);
      for (const argv of queued.splice(0)) await handle(argv, false);
    })
    .catch((error: unknown) => {
      console.error(error);
      app.exit(1);
    });
}
