/** Who the system sends links to. xdg-mime works on any desktop or window manager. */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { withoutHandler } from '../shared/mimeapps';
import type { UiScheme } from '../shared/ui';
import { handlerEntry, OLD_HANDLERS } from './entries';
import { dataHome } from './paths';

const run = promisify(execFile);
const mime = (scheme: string) => `x-scheme-handler/${scheme}`;
const ours = (): string[] => [`${handlerEntry()}.desktop`, ...OLD_HANDLERS];

const configHome = () => process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');

/** The entry that opens a scheme at the moment, or null if none does. */
async function defaultFor(scheme: string): Promise<string | null> {
  try {
    const { stdout } = await run('xdg-mime', ['query', 'default', mime(scheme)]);
    return stdout.trim() || null;
  } catch {
    return null;
  }
}

/** Reads a desktop entry's name, so "who opens this" can be shown in words. */
function nameOf(id: string): string {
  for (const dir of [path.join(dataHome(), 'applications'), '/usr/share/applications', '/usr/local/share/applications']) {
    try {
      const name = /^Name=(.+)$/m.exec(fs.readFileSync(path.join(dir, id), 'utf8'))?.[1];
      if (name) return name;
    } catch {
      // try the next folder
    }
  }
  return id.replace(/\.desktop$/, '');
}

export async function handlerOf(scheme: string): Promise<UiScheme['handler']> {
  const id = await defaultFor(scheme);
  return id ? { ours: ours().includes(id), name: ours().includes(id) ? 'Chinwag' : nameOf(id) } : null;
}

/** True if no program is set to open the scheme. */
export const isFree = async (scheme: string): Promise<boolean> => (await defaultFor(scheme)) === null;

/** The entry has to be written before this is called. */
export async function claim(schemes: readonly string[]): Promise<boolean> {
  let all = true;
  for (const scheme of schemes) {
    try {
      await run('xdg-mime', ['default', `${handlerEntry()}.desktop`, mime(scheme)]);
    } catch (error) {
      console.error(`Could not take over ${scheme} links:`, error);
    }
    if ((await defaultFor(scheme)) !== `${handlerEntry()}.desktop`) all = false;
  }
  return all;
}

/** xdg-mime can set a default but not remove one, so the file is edited. */
export function release(schemes: readonly string[]): void {
  const file = path.join(configHome(), 'mimeapps.list');
  try {
    let text = fs.readFileSync(file, 'utf8');
    for (const scheme of schemes) text = withoutHandler(text, scheme, ours());
    fs.writeFileSync(file, text);
  } catch {
    // no file, nothing to release
  }
}

/** Claims that an earlier version made under another entry name move to the new one. */
export async function migrate(schemes: readonly string[]): Promise<void> {
  const old = schemes.filter(Boolean);
  const moved: string[] = [];
  for (const scheme of old) {
    const current = await defaultFor(scheme);
    if (current && current !== `${handlerEntry()}.desktop` && OLD_HANDLERS.includes(current)) moved.push(scheme);
  }
  if (moved.length) await claim(moved);
}
