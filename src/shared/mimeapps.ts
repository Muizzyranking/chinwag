/**
 * Removes our handlers for a scheme from a mimeapps.list file. xdg-mime can set
 * a default but has no way to take one away.
 */
export function withoutHandler(text: string, scheme: string, ids: readonly string[]): string {
  const key = `x-scheme-handler/${scheme}=`;
  return text
    .split('\n')
    .flatMap((line) => {
      if (!line.startsWith(key)) return [line];
      const others = line
        .slice(key.length)
        .split(';')
        .filter((id) => id && !ids.includes(id));
      return others.length ? [`${key}${others.join(';')};`] : [];
    })
    .join('\n');
}
