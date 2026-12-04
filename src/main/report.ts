/** Notes how each launch started, to help explain performance differences. */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { app } from 'electron';
import { graphicsEnvironment } from '../shared/report';
import { root } from './paths';

const KEEP = 8;
const directory = () => path.join(root(), 'reports');

const read = (file: string): string => {
  try {
    return fs.readFileSync(file, 'utf8').replace(/\0/g, ' ').trim();
  } catch {
    return '';
  }
};
// Links can hold phone numbers and message text.
const redact = (text: string) => text.replace(/\b(whatsapp:|https?:\/\/)\S+/gi, '<link>');
/** Carries the original parent across a restart for the display setting. */
export const STARTED_BY = 'CHINWAG_STARTED_BY';
export const parentCommand = (): string => redact(read(`/proc/${process.ppid}/cmdline`)).slice(0, 300);
const memory = () =>
  read('/proc/meminfo')
    .split('\n')
    .filter((l) => /^(MemTotal|MemAvailable|SwapTotal|SwapFree):/.test(l))
    .map((l) => l.replace(/\s+/g, ' '));

export function recordLaunch(role: string): void {
  const file = path.join(directory(), `${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}.json`);
  const original = process.env[STARTED_BY];
  delete process.env[STARTED_BY]; // processes started from here have their own
  const record: Record<string, unknown> = {
    time: new Date().toISOString(),
    role,
    version: app.getVersion(),
    packaged: app.isPackaged,
    electron: process.versions.electron,
    kernel: os.release(),
    arguments: process.argv.map(redact),
    startedBy: original ?? parentCommand(),
    restartedForDisplay: original !== undefined,
    cgroup: read('/proc/self/cgroup'),
    niceness: os.getPriority(),
    environment: graphicsEnvironment(process.env),
    memoryAtStart: memory(),
  };
  const save = () => {
    try {
      fs.mkdirSync(directory(), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(record, null, 2));
      for (const old of fs.readdirSync(directory()).sort().slice(0, -KEEP)) {
        fs.rmSync(path.join(directory(), old), { force: true });
      }
    } catch (error) {
      console.warn('Could not save the launch report:', error);
    }
  };
  save();
  // The graphics process takes a moment to settle.
  setTimeout(
    () =>
      void (async () => {
        record.graphics = app.getGPUFeatureStatus();
        try {
          const info = Object(await app.getGPUInfo('complete')) as Record<string, unknown>;
          record.renderer = Object(info.auxAttributes).glRenderer;
        } catch {
          record.renderer = 'unknown';
        }
        record.usingKilobytes = app.getAppMetrics().map((m) => `${m.type} ${m.memory.workingSetSize}`);
        record.memoryAfter = memory();
        save();
      })(),
    8000,
  ).unref();
}

export function reportText(): string {
  try {
    return fs
      .readdirSync(directory())
      .sort()
      .map((n) => read(path.join(directory(), n)))
      .join('\n');
  } catch {
    return 'No launches recorded yet.';
  }
}
