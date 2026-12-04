/** Launcher entries in your home folder. */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { app } from 'electron';
import { entry, LINKS_MARK, MARK, quote } from '../shared/desktop';
import type { Settings } from '../shared/settings';
import { iconPath } from './icons';
import { asset, dataHome } from './paths';
import { command } from './process';

/** The entry for Chinwag itself. Packages install theirs system-wide. */
export const mainEntry = (): string => (app.isPackaged ? 'chinwag' : 'chinwag-dev');
/** The entry the system sends links to. It lists only the schemes you chose. */
export const handlerEntry = (): string => `${mainEntry()}-links`;
/** Entries earlier versions registered for links. */
export const OLD_HANDLERS = ['chinwag.desktop', 'chinwag-dev.desktop'];

const directory = () => path.join(dataHome(), 'applications');

function write(name: string, content: string): void {
  const file = path.join(directory(), `${name}.desktop`);
  try {
    if (fs.readFileSync(file, 'utf8') === content) return; // launchers reload on every write
  } catch {
    // not there yet
  }
  fs.mkdirSync(directory(), { recursive: true });
  fs.writeFileSync(file, content);
}

const autostartFile = () =>
  path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'autostart', `${mainEntry()}.desktop`);

/**
 * Starting at login uses the standard autostart folder, which most desktops read.
 * Window managers without a session manager need a line in their own config instead.
 */
function syncAutostart(settings: Settings): void {
  const file = autostartFile();
  if (!settings.autostart) {
    fs.rmSync(file, { force: true });
    return;
  }
  const content = [
    '[Desktop Entry]',
    'Type=Application',
    'Name=Chinwag',
    'Comment=Starts Chinwag in the background',
    `Exec=${[...command(settings), '--hidden'].map(quote).join(' ')}`,
    `Icon=${asset('icons/512x512.png')}`,
    'Terminal=false',
    'X-GNOME-Autostart-enabled=true',
    '',
  ].join('\n');
  try {
    if (fs.readFileSync(file, 'utf8') === content) return;
  } catch {
    // not there yet
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

/** Makes the launcher match the settings. */
export function syncEntries(settings: Settings): void {
  try {
    syncAutostart(settings);
    if (!app.isPackaged) {
      write(
        mainEntry(),
        entry({
          id: mainEntry(),
          name: 'Chinwag (dev)',
          command: command(settings),
          icon: asset('icons/512x512.png'),
        }),
      );
    }
    if (settings.claimed.length) {
      write(
        handlerEntry(),
        entry({
          id: mainEntry(),
          name: 'Chinwag links',
          command: command(settings),
          icon: asset('icons/512x512.png'),
          schemes: settings.claimed,
          hidden: true,
          mark: LINKS_MARK,
        }),
      );
    } else {
      fs.rmSync(path.join(directory(), `${handlerEntry()}.desktop`), { force: true });
    }
    const wanted = new Set<string>();
    for (const item of settings.mode === 'separate' ? settings.apps.filter((a) => a.enabled) : []) {
      const id = `chinwag-${item.id}`;
      wanted.add(`${id}.desktop`);
      write(
        id,
        entry({
          id,
          name: item.name,
          command: [...command(settings), `--app=${item.id}`],
          icon: iconPath(item),
          hidden: item.hidden,
          mark: MARK,
        }),
      );
    }
    if (!fs.existsSync(directory())) return;
    for (const name of fs.readdirSync(directory())) {
      if (!/^chinwag-.*\.desktop$/.test(name) || wanted.has(name)) continue;
      const file = path.join(directory(), name);
      if (fs.readFileSync(file, 'utf8').split('\n').includes(MARK)) fs.rmSync(file);
    }
  } catch (error) {
    console.error('Could not update launcher entries:', error);
  }
}
