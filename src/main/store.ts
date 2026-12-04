import fs from 'node:fs';
import path from 'node:path';
import { defaultSettings, parseSettings, type Settings } from '../shared/settings';
import { root } from './paths';

const file = () => path.join(root(), 'settings.json');

export function loadSettings(): Settings {
  try {
    return parseSettings(fs.readFileSync(file(), 'utf8'));
  } catch {
    return defaultSettings();
  }
}

/** Only the main Chinwag process writes settings. */
export function saveSettings(settings: Settings): void {
  // Write then rename, so a crash cannot leave a half-written file.
  const temp = `${file()}.tmp`;
  fs.mkdirSync(root(), { recursive: true });
  fs.writeFileSync(temp, JSON.stringify(settings, null, 2));
  fs.renameSync(temp, file());
}
