/** Starting, finding and stopping other Chinwag processes. */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { app } from 'electron';
import { displayArgs } from '../shared/display';
import type { Settings } from '../shared/settings';
import { runtimeDir } from './paths';

/** The command that starts Chinwag again, whether run from source or packaged. */
export function command(settings: Settings): string[] {
  return [process.env.APPIMAGE ?? process.execPath, ...(app.isPackaged ? [] : [app.getAppPath()]), ...displayArgs(settings.display)];
}

export function start(settings: Settings, extra: string[]): void {
  const [program, ...args] = command(settings);
  const child = spawn(program as string, [...args, ...extra], { detached: true, stdio: 'ignore' });
  child.on('error', (error) => console.error('Could not start Chinwag:', error));
  child.unref();
}

/** Chromium keeps a "host-pid" symlink in the data folder while it runs. */
export function isRunning(id: string): boolean {
  try {
    const target = fs.readlinkSync(path.join(runtimeDir(id), 'SingletonLock'));
    process.kill(Number(target.slice(target.lastIndexOf('-') + 1)), 0);
    return true;
  } catch {
    return false;
  }
}

/** Asks an app to quit and waits until it has let go of its sign-in data. */
export async function stop(settings: Settings, id: string): Promise<boolean> {
  if (!isRunning(id)) return true;
  start(settings, [`--app=${id}`, '--quit']);
  for (let i = 0; i < 100; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    if (!isRunning(id)) return true;
  }
  return false;
}
