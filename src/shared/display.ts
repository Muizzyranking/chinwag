import type { Display } from './settings';

const FLAG = '--ozone-platform=';
const HINT = '--ozone-platform-hint=';
const AUTO_HINT = `${HINT}auto`;

export const displayFromArgs = (argv: readonly string[]): Display | null => {
  const value = argv.find((a) => a.startsWith(FLAG))?.slice(FLAG.length);
  return value === 'x11' || value === 'wayland' ? value : null;
};

export const displayArgs = (display: Display | null): string[] =>
  display === 'x11' || display === 'wayland' ? [`${FLAG}${display}`] : [AUTO_HINT];

/**
 * A flag on the command line applies to that launch, and is remembered if
 * nothing was chosen before. Without a flag, the saved choice applies, which may
 * mean the process has to start again with it.
 */
export function resolveDisplay(argv: readonly string[], saved: Display | null): { save: Display | null; restartWith: string[] } {
  const given = displayFromArgs(argv);
  if (given) return { save: saved === null ? given : null, restartWith: [] };
  if ((saved === null || saved === 'auto') && argv.includes(AUTO_HINT)) {
    return { save: null, restartWith: [] };
  }
  return { save: null, restartWith: displayArgs(saved) };
}
