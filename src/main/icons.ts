/**
 * App icons. The repository ships none for other companies' apps: each is
 * fetched from the site itself, on your computer.
 */

import fs from 'node:fs';
import path from 'node:path';
import { type NativeImage, nativeImage, type Session, session } from 'electron';
import { type AppEntry, colourOf, homeUrl } from '../shared/apps';
import { CATALOG, catalogApp } from '../shared/catalog';
import { letterIcon } from '../shared/desktop';
import { readIco } from '../shared/ico';
import { type Icon, manifestIcons, pageIcons, ranked } from '../shared/icons';
import { asset, iconDir } from './paths';
import { userAgent } from './web';

const LIMIT = 2_000_000;
const STALE = 30 * 24 * 3600_000;
type Kind = 'png' | 'svg';
const file = (name: string, kind: Kind | 'letter.svg') => path.join(iconDir(), `${name}.${kind}`);
const found = (name: string) => (['png', 'svg'] as const).map((k) => file(name, k)).find((f) => fs.existsSync(f));
const catalogName = (type: string) => `catalog-${type}`;

/** Path of the best icon available, creating a letter icon if there is none. */
export function iconPath(entry: AppEntry): string {
  const own = found(entry.id) ?? (catalogApp(entry.type) ? found(catalogName(entry.type)) : undefined);
  if (own) return own;
  const letter = file(entry.id, 'letter.svg');
  fs.mkdirSync(iconDir(), { recursive: true });
  fs.writeFileSync(letter, letterIcon(entry.name, colourOf(entry)));
  return letter;
}

const encoded = new Map<string, { stamp: number; data: string }>();
export function iconData(source: string | undefined): string {
  if (!source) return '';
  try {
    const stamp = fs.statSync(source).mtimeMs;
    const cached = encoded.get(source);
    if (cached?.stamp === stamp) return cached.data;
    const type = source.endsWith('.svg') ? 'image/svg+xml' : 'image/png';
    const data = `data:${type};base64,${fs.readFileSync(source).toString('base64')}`;
    encoded.set(source, { stamp, data });
    return data;
  } catch {
    return '';
  }
}

export const catalogIcon = (type: string): string => iconData(found(catalogName(type)));

/** A raster image for windows and the tray, which cannot use SVG. */
export function iconImage(entry?: AppEntry): NativeImage {
  const own = entry && file(entry.id, 'png');
  const shared = entry && catalogApp(entry.type) && file(catalogName(entry.type), 'png');
  const pick = [own, shared].find((f) => f && fs.existsSync(f));
  return nativeImage.createFromPath(pick ?? asset('icons/256x256.png'));
}

export function removeIcons(id: string): void {
  for (const kind of ['png', 'svg', 'letter.svg'] as const) fs.rmSync(file(id, kind), { force: true });
}

async function download(from: Session, url: string): Promise<Buffer | null> {
  const response = await from.fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok || Number(response.headers.get('content-length') ?? 0) > LIMIT) return null;
  const body = Buffer.from(await response.arrayBuffer());
  return body.length <= LIMIT ? body : null;
}

/** An image to save: a vector file as it is, anything else as a PNG of at most 256 pixels. */
function decode(body: Buffer, icon: Icon): { kind: Kind; data: Buffer; size: number } | null {
  if (icon.svg) return body.subarray(0, 4000).includes('<svg') ? { kind: 'svg', data: body, size: 512 } : null;
  let image: NativeImage = nativeImage.createFromBuffer(body);
  if (image.isEmpty()) {
    const picture = readIco(body);
    if (!picture) return null;
    image =
      picture.kind === 'png'
        ? nativeImage.createFromBuffer(Buffer.from(picture.data))
        : nativeImage.createFromBitmap(Buffer.from(picture.data), { width: picture.width, height: picture.height });
  }
  if (image.isEmpty()) return null;
  const { width } = image.getSize();
  if (width > 256) image = image.resize({ width: 256, height: 256, quality: 'best' });
  return { kind: 'png', data: image.toPNG(), size: width };
}

/** Icons a page or file offers: its markup, its manifest, then the usual places. */
async function candidates(from: Session, source: string): Promise<Icon[]> {
  const pure = /\.(ico|png|svg)(\?|$)/i.test(source);
  const named = (url: string, sizes: string): Icon | null =>
    pageIcons(`<link rel="icon" href="${url}" sizes="${sizes}">`, source).icons[0] ?? null;
  if (pure) return [named(source, '')].flatMap((i) => i ?? []);
  const icons: Icon[] = [];
  try {
    const html = (await download(from, source))?.toString('utf8') ?? '';
    const page = pageIcons(html, source);
    icons.push(...page.icons);
    if (page.manifest) {
      const json = await download(from, page.manifest).catch(() => null);
      if (json) icons.push(...manifestIcons(json.toString('utf8'), page.manifest));
    }
  } catch {
    // fall back to the usual places
  }
  const root = new URL(source).origin;
  for (const [name, size] of [
    ['apple-touch-icon.png', '180x180'],
    ['favicon.ico', ''],
  ] as const) {
    const guess = named(`${root}/${name}`, size);
    if (guess) icons.push(guess);
  }
  return icons;
}

const anonymous = (): Session => {
  const s = session.fromPartition('icons'); // kept in memory, no sign-ins
  s.setUserAgent(userAgent);
  return s;
};

/** Finds the best icon among the sources, preferring ones that are large enough to look sharp. */
async function best(from: Session, sources: readonly string[]): Promise<{ kind: Kind; data: Buffer } | null> {
  let fallback: { kind: Kind; data: Buffer; size: number } | null = null;
  for (const source of sources) {
    const list = ranked(await candidates(from, source).catch(() => []));
    for (const candidate of list.slice(0, 5)) {
      const body = await download(from, candidate.url).catch(() => null);
      const icon = body && decode(body, candidate);
      if (!icon) continue;
      if (icon.size >= 96) return icon;
      if (!fallback || icon.size > fallback.size) fallback = icon;
    }
  }
  return fallback;
}

function save(name: string, icon: { kind: Kind; data: Buffer }): void {
  fs.mkdirSync(iconDir(), { recursive: true });
  fs.rmSync(file(name, icon.kind === 'png' ? 'svg' : 'png'), { force: true });
  fs.writeFileSync(file(name, icon.kind), icon.data);
}

const busy = new Set<string>();
const failed = new Map<string, number>();
/** A site that gave nothing is not asked again for a while. */
const recentlyFailed = (key: string) => Date.now() - (failed.get(key) ?? 0) < 10 * 60_000;

/**
 * Saves the app's icon if it has none of its own. It looks at the catalog's
 * addresses, the site's home page, and any icons the open page announced.
 * @returns true if one was added
 */
export async function ensureSiteIcon(entry: AppEntry, from?: Session, announced: readonly string[] = []): Promise<boolean> {
  if (found(entry.id) || busy.has(entry.id)) return false;
  if (!announced.length && recentlyFailed(entry.id)) return false;
  busy.add(entry.id);
  try {
    const known = catalogApp(entry.type);
    const shared = known && found(catalogName(known.type));
    if (shared) {
      fs.copyFileSync(shared, file(entry.id, shared.endsWith('.svg') ? 'svg' : 'png'));
      return true;
    }
    const sources = [...announced, ...(known?.icons ?? [homeUrl(entry)])];
    const result = await best(announced.length && from ? from : anonymous(), sources);
    if (result) {
      save(entry.id, result);
      return true;
    }
    failed.set(entry.id, Date.now());
  } catch (error) {
    failed.set(entry.id, Date.now());
    console.warn(`No icon for ${entry.name} yet:`, error instanceof Error ? error.message : error);
  } finally {
    busy.delete(entry.id);
  }
  return false;
}

/** Uses an image file chosen by the person, replacing whatever icon there was. */
export function setIconFrom(entry: AppEntry, source: string): boolean {
  try {
    let image = nativeImage.createFromPath(source);
    if (image.isEmpty()) return false;
    if (image.getSize().width > 256) image = image.resize({ width: 256, height: 256, quality: 'best' });
    removeIcons(entry.id);
    save(entry.id, { kind: 'png', data: image.toPNG() });
    return true;
  } catch {
    return false;
  }
}

/** Forgets an app's saved icon, so the next lookup starts again. */
export function resetIcon(entry: AppEntry): void {
  removeIcons(entry.id);
  failed.delete(entry.id);
}

const loading = new Set<string>();
export const isLoading = (type: string): boolean => loading.has(type);

let catalogRun: Promise<void> | undefined;
/** Fetches the icons shown on the Add dialog, once each, in the background. */
export function loadCatalogIcons(changed: () => void, force = false): void {
  if (catalogRun) return;
  const todo = CATALOG.filter((c) => {
    const have = found(catalogName(c.type));
    if (have && !force && Date.now() - fs.statSync(have).mtimeMs < STALE) return false;
    return force || !recentlyFailed(catalogName(c.type));
  });
  if (!todo.length) return;
  const from = anonymous();
  const queue = [...todo];
  for (const c of todo) loading.add(c.type);
  const worker = async () => {
    for (let c = queue.shift(); c; c = queue.shift()) {
      const result = await best(from, c.icons).catch(() => null);
      if (result) save(catalogName(c.type), result);
      else failed.set(catalogName(c.type), Date.now());
      loading.delete(c.type);
      changed();
    }
  };
  catalogRun = Promise.all([worker(), worker(), worker()]).then(() => {
    catalogRun = undefined;
  });
}
