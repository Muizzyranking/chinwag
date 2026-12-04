/** The web page of one app, shown in a tab or in a window of its own. */
import { clipboard, type Input, Menu, type WebContents, WebContentsView } from 'electron';
import { type AppEntry, belongsTo, homeUrl, staysInside } from '../shared/apps';
import { unreadFrom } from '../shared/layout';
import { parseLink, toWebUrl } from '../shared/links';
import { addressFor } from '../shared/routing';
import { type ChatLink, deliver, refusedDuringClick } from './deliver';
import { ensureSiteIcon } from './icons';
import { preload } from './paths';
import { sessionFor } from './web';

export interface PageEvents {
  unreadChanged(): void;
  iconChanged(): void;
  /** A link that leaves the app. Chinwag decides where it goes. */
  link(url: string, from: AppEntry): void;
  /** Every key press, so shortcuts work wherever the focus is. */
  input(event: Electron.Event, input: Input): void;
}

const pages = new Map<number, AppPage>();
/** Finds the app a message came from. */
export const pageOf = (contents: WebContents): AppPage | undefined => pages.get(contents.id);

function contextMenu(contents: WebContents): void {
  contents.on('context-menu', (_event, p) => {
    const items: Electron.MenuItemConstructorOptions[] = [];
    if (p.misspelledWord) {
      for (const word of p.dictionarySuggestions) {
        items.push({ label: word, click: () => contents.replaceMisspelling(word) });
      }
      items.push(
        { label: 'Add to dictionary', click: () => contents.session.addWordToSpellCheckerDictionary(p.misspelledWord) },
        { type: 'separator' },
      );
    }
    if (p.isEditable) items.push({ role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' });
    else if (p.selectionText) items.push({ role: 'copy' });
    if (p.linkURL) items.push({ label: 'Copy link', click: () => void clipboard.writeText(p.linkURL) });
    if (p.mediaType === 'image') items.push({ label: 'Copy image', click: () => contents.copyImageAt(p.x, p.y) });
    if (items.length) items.push({ type: 'separator' });
    items.push({ label: 'Reload', click: () => contents.reload() });
    Menu.buildFromTemplate(items).popup();
  });
}

export class AppPage {
  readonly view: WebContentsView;
  unread = 0;
  private retry: NodeJS.Timeout | undefined;
  private fresh = true;
  private closed = false;

  constructor(
    public entry: AppEntry,
    private readonly events: PageEvents,
  ) {
    this.view = new WebContentsView({
      webPreferences: {
        session: sessionFor(entry),
        preload: preload('web'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        spellcheck: true,
        backgroundThrottling: false, // keeps notifications timely while hidden
      },
    });
    const contents = this.view.webContents;
    const id = contents.id;
    pages.set(id, this);
    contents.once('destroyed', () => pages.delete(id));
    this.guard(contents);

    contents.on('page-title-updated', (_event, title) => {
      const unread = unreadFrom(title);
      if (unread === this.unread) return;
      this.unread = unread;
      this.events.unreadChanged();
    });
    contents.on('did-finish-load', () => {
      if (!belongsTo(this.entry, contents.getURL())) return;
      void ensureSiteIcon(this.entry, contents.session).then((added) => {
        if (added) this.events.iconChanged();
      });
    });
    // Some sites only name their icon once the page has loaded.
    contents.on('page-favicon-updated', (_event, favicons) => {
      if (!belongsTo(this.entry, contents.getURL())) return;
      void ensureSiteIcon(this.entry, contents.session, favicons.filter((f) => f.startsWith('https:')).slice(0, 3)).then((added) => {
        if (added) this.events.iconChanged();
      });
    });
    contents.on('did-fail-load', (_event, code, _description, url, isMainFrame) => {
      if (!isMainFrame || code === -3) return; // -3: replaced by another navigation
      clearTimeout(this.retry);
      this.retry = setTimeout(() => {
        if (!this.closed) void contents.loadURL(url).catch(() => {});
      }, 5000);
    });
    // A newer navigation replaces any retry still waiting.
    contents.on('did-start-navigation', (details) => {
      if (details.isMainFrame && !details.isSameDocument) clearTimeout(this.retry);
    });
    contents.on('render-process-gone', (_event, details) => {
      if (details.reason === 'clean-exit') return;
      setTimeout(() => {
        if (!this.closed) contents.reload();
      }, 1000);
    });
  }

  private guard(contents: WebContents): void {
    const outside = (url: string) => this.events.link(url, this.entry);
    contents.on('before-input-event', (event, input) => this.events.input(event, input));
    contextMenu(contents);
    contents.on('will-navigate', (event, url) => {
      if (staysInside(this.entry, url)) return;
      event.preventDefault();
      if (!refusedDuringClick(contents)) outside(url);
    });
    contents.setWindowOpenHandler(({ url }) => {
      if (refusedDuringClick(contents)) return { action: 'deny' };
      // Calls, previews and sign-in windows stay inside the app.
      if (url === 'about:blank' || staysInside(this.entry, url)) return { action: 'allow' };
      outside(url);
      return { action: 'deny' };
    });
    contents.on('did-create-window', (child) => {
      child.setMenuBarVisibility(false);
      this.guard(child.webContents);
    });
  }

  /** Loads the app, optionally at a chat link. */
  load(link?: ChatLink): void {
    // A new page can load a chat address directly. Invites only work as a click.
    const url = link?.type === 'send' ? toWebUrl(link) : homeUrl(this.entry);
    void this.view.webContents.loadURL(url).catch(() => {}); // failures are retried above
    if (link?.type === 'invite') void deliver(this.view.webContents, link, true);
    this.fresh = false;
  }

  /** Opens a link of any kind in this app, loading the page first if need be. */
  open(raw: string): void {
    const link = this.entry.type === 'whatsapp' ? parseLink(raw) : null;
    if (link?.type === 'send' || link?.type === 'invite') {
      this.follow(link);
      return;
    }
    const address = addressFor(this.entry, raw);
    if (!address) {
      if (this.fresh) this.load();
      return;
    }
    const contents = this.view.webContents;
    const here = (value: string) => value.split('#')[0];
    // Pages that read a link from the address bar only do so when they load.
    const reload = !this.fresh && here(contents.getURL()) === here(address);
    this.fresh = false;
    void contents
      .loadURL(address)
      .then(() => {
        if (reload) contents.reload();
      })
      .catch(() => {});
  }

  /** Opens a WhatsApp chat link, loading the page first if need be. */
  follow(link: ChatLink): void {
    if (this.fresh) this.load(link);
    else void deliver(this.view.webContents, link, this.view.webContents.isLoadingMainFrame());
  }

  destroy(): void {
    this.closed = true;
    clearTimeout(this.retry);
    this.view.webContents.close();
  }
}
