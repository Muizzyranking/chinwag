import type { WebContents } from 'electron';
import type { Shortcut } from '../shared/layout';

/** Shortcuts that act on a single page. */
export function pageShortcut(action: Shortcut['action'], contents: WebContents): void {
  if (action === 'reload') contents.reload();
  else if (action === 'devtools') {
    if (contents.isDevToolsOpened()) contents.closeDevTools();
    else contents.openDevTools({ mode: 'detach' });
  } else if (action === 'zoom-reset') contents.setZoomLevel(0);
  else if (action === 'zoom-in' || action === 'zoom-out') {
    contents.setZoomLevel(contents.getZoomLevel() + (action === 'zoom-in' ? 0.5 : -0.5));
  }
}
