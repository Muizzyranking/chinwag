import path from 'node:path';
import { app } from 'electron';
import { resolveDisplay } from '../shared/display';
import { validId } from '../shared/settings';
import { mainEntry } from './entries';
import { runHub } from './hub';
import { root, runtimeDir } from './paths';
import { parentCommand, reportText, STARTED_BY } from './report';
import { runStandalone } from './standalone';
import { loadSettings, saveSettings } from './store';
import { userAgent } from './web';

function main(): void {
  if (process.argv.includes('--report')) {
    process.stdout.write(`${reportText()}\n`);
    app.exit(0);
    return;
  }
  const requested = process.argv.find((a) => a.startsWith('--app='))?.slice(6);
  const quit = process.argv.includes('--quit');
  // A message for one app's process, which may by now be turned off in settings.
  // The single instance lock delivers it; there is nothing else to do here.
  if (validId(requested) && (quit || process.argv.includes('--reload'))) {
    app.setPath('userData', runtimeDir(requested));
    app.requestSingleInstanceLock();
    app.quit();
    return;
  }
  const settings = loadSettings();
  // In the separate layout, each app runs as its own process.
  const alone = settings.mode === 'separate' ? settings.apps.find((a) => a.id === requested && a.enabled) : undefined;

  // Both must be set before the app is ready. The desktop name becomes the
  // window class, so each separate app gets its own.
  app.setPath('userData', alone ? runtimeDir(alone.id) : path.join(root(), 'hub'));
  app.setDesktopName(alone ? `chinwag-${alone.id}.desktop` : `${mainEntry()}.desktop`);
  app.userAgentFallback = userAgent;

  if (!app.requestSingleInstanceLock()) {
    app.quit(); // the running copy gets our arguments
    return;
  }
  if (quit && (alone || settings.mode !== 'separate')) {
    app.quit(); // nothing was running
    return;
  }

  const display = resolveDisplay(process.argv, settings.display);
  if (display.save && !alone) {
    settings.display = display.save;
    saveSettings(settings);
  }
  if (display.restartWith.length && !quit) {
    // The display system is chosen before any of our code runs, so start again.
    app.releaseSingleInstanceLock();
    process.env[STARTED_BY] = parentCommand(); // for the diagnostic report
    app.relaunch({ args: [...process.argv.slice(1), ...display.restartWith] });
    app.exit(0);
    return;
  }

  if (alone) runStandalone(settings, alone);
  else runHub(settings);
}

main();
