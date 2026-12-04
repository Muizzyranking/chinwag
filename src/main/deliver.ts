/** Hands a link to a WhatsApp page that already exists, avoiding a reload when possible. */
import type { WebContents } from 'electron';
import { type Link, toPageHref, toWebUrl } from '../shared/links';

export type ChatLink = Extract<Link, { type: 'send' | 'invite' }>;

const attempts = new WeakMap<WebContents, number>(); // newest request wins
const clicking = new WeakMap<WebContents, { refused: boolean }>();
const ready = (contents: WebContents) => contents.getURL().startsWith('https://web.whatsapp.com/') && !contents.isLoadingMainFrame();
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Called when the page tries to leave or open a window. During an in-page click
 * that means the page did not handle the link itself.
 */
export function refusedDuringClick(contents: WebContents): boolean {
  const click = clicking.get(contents);
  if (click) click.refused = true;
  return click !== undefined;
}

async function clickInPage(contents: WebContents, href: string): Promise<boolean> {
  const click = { refused: false };
  clicking.set(contents, click);
  try {
    // Handled means something in the page cancelled the browser's default action.
    const handled: unknown = await contents.executeJavaScript(
      `(async () => {
      const a = document.createElement('a');
      a.href = ${JSON.stringify(href)};
      a.style.display = 'none';
      document.body.appendChild(a);
      let handled = true;
      const last = (event) => {
        if (event.target !== a) return;
        handled = event.defaultPrevented;
        event.preventDefault();
      };
      window.addEventListener('click', last);
      a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
      window.removeEventListener('click', last);
      a.remove();
      await new Promise((resolve) => setTimeout(resolve, 300));
      return handled;
    })()`,
      true,
    );
    return handled === true && !click.refused;
  } catch {
    return false;
  } finally {
    clicking.delete(contents);
  }
}

/**
 * @param starting true if the page was only just created. It then needs time
 * before it can react to clicks.
 */
export async function deliver(contents: WebContents, link: ChatLink, starting: boolean): Promise<void> {
  const attempt = (attempts.get(contents) ?? 0) + 1;
  attempts.set(contents, attempt);
  const stale = () => contents.isDestroyed() || attempts.get(contents) !== attempt;
  const href = toPageHref(link);
  const tries = starting ? 30 : 1;

  for (let i = 0; href && i < tries; i += 1) {
    if (starting) await pause(1000);
    if (stale()) return;
    if (ready(contents) && (await clickInPage(contents, href))) return;
  }
  if (!stale()) void contents.loadURL(toWebUrl(link)).catch(() => {});
}
