/** Finds a site's own icons in its page and web app manifest. */
export interface Icon {
  url: string;
  size: number;
  svg: boolean;
  maskable: boolean;
  ico?: boolean;
}

function resolve(href: string | undefined, base: string): string | null {
  try {
    const url = new URL((href ?? '').replace(/&amp;/g, '&'), base);
    return href && url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

const largest = (sizes: string): number => Math.max(0, ...sizes.split(/\s+/).map((s) => Number(/^(\d+)x\d+$/i.exec(s)?.[1] ?? 0)));

function icon(url: string, sizes: string, type: string, fallback: number, purpose = ''): Icon | null {
  const path = new URL(url).pathname.toLowerCase();
  const ico = path.endsWith('.ico') || (!path.endsWith('.png') && /x-icon|microsoft\.icon/.test(type));
  const svg = !ico && (type.includes('svg') || path.endsWith('.svg'));
  return { url, svg, ico, size: largest(sizes) || fallback, maskable: purpose !== '' && !/\bany\b/.test(purpose) };
}

export function pageIcons(html: string, base: string): { icons: Icon[]; manifest: string | null } {
  const icons: Icon[] = [];
  let manifest: string | null = null;
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
    const attributes: Record<string, string> = {};
    for (const m of tag.matchAll(/([a-z-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
      attributes[(m[1] as string).toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
    }
    const rel = (attributes.rel ?? '').toLowerCase().split(/\s+/);
    const url = resolve(attributes.href, base);
    if (!url) continue;
    if (rel.includes('manifest')) manifest = url;
    const touch = rel.some((r) => r.startsWith('apple-touch-icon'));
    if (!touch && !rel.includes('icon')) continue;
    const found = icon(url, attributes.sizes ?? '', (attributes.type ?? '').toLowerCase(), touch ? 180 : 32);
    if (found) icons.push(found);
  }
  return { icons, manifest };
}

export function manifestIcons(json: string, base: string): Icon[] {
  let list: unknown;
  try {
    list = (JSON.parse(json) as { icons?: unknown }).icons;
  } catch {
    return [];
  }
  if (!Array.isArray(list)) return [];
  return list.flatMap((item: unknown) => {
    const raw = Object(item) as Record<string, unknown>;
    const text = (value: unknown) => (typeof value === 'string' ? value : '');
    const url = resolve(text(raw.src), base);
    return (url && icon(url, text(raw.sizes), text(raw.type), 64, text(raw.purpose))) || [];
  });
}

/** Best first: ordinary raster icons of a useful size, then vector, .ico, the rest. */
export function ranked(icons: readonly Icon[]): Icon[] {
  const score = (i: Icon) => {
    if (i.maskable) return i.size / 10_000; // padded for masks, so a last resort
    if (i.svg) return 3;
    if (i.ico) return 2; // usually small, but often the only one
    return i.size >= 64 ? 4 + Math.min(i.size, 256) / 1000 - Math.max(0, i.size - 256) / 100_000 : 1 + i.size / 1000;
  };
  return [...icons].sort((a, b) => score(b) - score(a));
}
