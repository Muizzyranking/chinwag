/** Text of launcher entries. */

/** Quotes one argument for a desktop entry Exec line. */
export function quote(argument: string): string {
  const percent = argument.replace(/%/g, '%%');
  if (/^[A-Za-z0-9_\-./=:%]+$/.test(percent)) return percent;
  // Two layers of escaping: the quoted argument, then the desktop file string.
  const quoted = percent.replace(/(["`$\\])/g, '\\$1');
  return `"${quoted.replace(/\\/g, '\\\\')}"`;
}

/** Marks the per-app entries Chinwag wrote, so it only ever removes its own. */
export const MARK = 'X-Chinwag=app';
export const LINKS_MARK = 'X-Chinwag=links';

export function entry(options: {
  id: string;
  name: string;
  command: readonly string[];
  icon: string;
  hidden?: boolean;
  /** Receives links for these schemes. */
  schemes?: readonly string[];
  /** The line that marks the file as ours. */
  mark?: string;
}): string {
  const line = (value: string) => value.replace(/\\/g, '\\\\').replace(/[\r\n]/g, ' ');
  const { schemes = [] } = options;
  return [
    '[Desktop Entry]',
    'Type=Application',
    `Name=${line(options.name)}`,
    `Exec=${options.command.map(quote).join(' ')}${schemes.length ? ' %u' : ''}`,
    `Icon=${line(options.icon)}`,
    `StartupWMClass=${options.id}`,
    'Terminal=false',
    'Categories=Network;',
    ...(schemes.length ? [`MimeType=${schemes.map((s) => `x-scheme-handler/${s};`).join('')}`] : []),
    ...(options.hidden ? ['NoDisplay=true'] : []),
    ...(options.mark ? [options.mark] : []),
    '',
  ].join('\n');
}

const escapeXml = (text: string) => text.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function letterIcon(name: string, colour: string): string {
  const letter = escapeXml(([...name.trim()][0] ?? '?').toUpperCase());
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">` +
    `<rect width="128" height="128" rx="30" fill="${colour}"/>` +
    `<text x="64" y="90" font-family="sans-serif" font-size="76" font-weight="700" ` +
    `text-anchor="middle" fill="#fff">${letter}</text></svg>\n`
  );
}
