// Replaces the page's notification functions, so Chinwag can show each one under
// the app's own name. Sandboxed preloads cannot load local modules.
import { contextBridge, ipcRenderer } from 'electron';

interface Message {
  title: string;
  body: string;
  tag: string;
  silent: boolean;
}
type Send = (key: number, message: Message | null) => void;
type Subscribe = (listener: (key: number) => void) => void;

const send: Send = (key, message) => {
  if (message) ipcRenderer.send('web:notify', key, message);
  else ipcRenderer.send('web:notify-close', key);
};
const subscribe: Subscribe = (listener) => {
  ipcRenderer.on('web:notification-clicked', (_event, key: number) => listener(key));
};

// This function runs inside the page, so it must not use anything outside itself.
contextBridge.executeInMainWorld({
  func: (send: Send, subscribe: Subscribe) => {
    if (!window.Notification) return;
    const live = new Map<number, Notification>();
    let next = 0;
    const message = (title: unknown, options: NotificationOptions): Message => ({
      title: String(title),
      body: String(options.body ?? ''),
      tag: String(options.tag ?? ''),
      silent: options.silent === true,
    });

    class ChinwagNotification extends EventTarget {
      static get permission(): NotificationPermission {
        return 'granted';
      }
      static requestPermission(done?: (p: NotificationPermission) => void): Promise<NotificationPermission> {
        done?.('granted');
        return Promise.resolve('granted');
      }
      static get maxActions(): number {
        return 0;
      }

      readonly #key: number;
      readonly title: string;
      readonly body: string;
      readonly tag: string;
      readonly icon: string;
      readonly data: unknown;
      readonly silent: boolean;
      onclick: ((event: Event) => unknown) | null = null;
      onclose: ((event: Event) => unknown) | null = null;
      onshow: ((event: Event) => unknown) | null = null;
      onerror: ((event: Event) => unknown) | null = null;

      constructor(title: string, options: NotificationOptions = {}) {
        super();
        next += 1;
        this.#key = next;
        const sent = message(title, options);
        this.title = sent.title;
        this.body = sent.body;
        this.tag = sent.tag;
        this.silent = sent.silent;
        this.icon = String(options.icon ?? '');
        this.data = options.data ?? null;
        for (const type of ['click', 'close', 'show'] as const) {
          this.addEventListener(type, (event) => this[`on${type}`]?.call(this, event));
        }
        live.set(this.#key, this as unknown as Notification);
        if (live.size > 100) live.delete(live.keys().next().value as number);
        send(this.#key, sent);
        queueMicrotask(() => this.dispatchEvent(new Event('show')));
      }

      close(): void {
        if (!live.delete(this.#key)) return;
        send(this.#key, null);
        queueMicrotask(() => this.dispatchEvent(new Event('close')));
      }
    }

    Object.defineProperty(window, 'Notification', { value: ChinwagNotification, writable: true, configurable: true });
    subscribe((key) => {
      window.focus();
      live.get(key)?.dispatchEvent(new Event('click', { cancelable: true }));
    });
    // Pages may also notify through their service worker registration.
    if (window.ServiceWorkerRegistration) {
      ServiceWorkerRegistration.prototype.showNotification = (title, options = {}) => {
        next += 1;
        send(next, message(title, options));
        return Promise.resolve();
      };
    }
  },
  args: [send, subscribe],
});
