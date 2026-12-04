import assert from 'node:assert';
import test from 'node:test';
import { type AppEntry, createApp } from '../src/shared/apps';
import { builtInAddress } from '../src/shared/deeplinks';
import { readIco } from '../src/shared/ico';
import { withoutHandler } from '../src/shared/mimeapps';
import { addressFor, destinations, linksIn, schemeOf, serviceFor } from '../src/shared/routing';
import { applyTemplate, cleanScheme } from '../src/shared/rules';

const make = (request: Parameters<typeof createApp>[0], taken: AppEntry[] = []): AppEntry => {
  const app = createApp(request, taken, [], () => 'ab12');
  assert.ok(!('error' in app), JSON.stringify(app));
  return app;
};

test('schemes are cleaned and web schemes refused', () => {
  assert.equal(cleanScheme(' Mail:// '), 'mail');
  for (const bad of ['http', 'https:', 'javascript', 'a', '1x', 'has space', '']) assert.equal(cleanScheme(bad), null, bad);
});

test('templates fill in the link', () => {
  const link = 'my://open/chat?id=42&n=a b';
  assert.equal(applyTemplate('https://x.com/{path}', link), 'https://x.com/open/chat');
  assert.equal(applyTemplate('https://x.com/?{query}', link), 'https://x.com/?id=42&n=a b');
  assert.equal(applyTemplate('https://x.com/?i={param:id}', link), 'https://x.com/?i=42');
  assert.equal(applyTemplate('https://x.com/?u={url}', link), `https://x.com/?u=${encodeURIComponent(link)}`);
});

test('built-in services turn their links into web addresses', () => {
  assert.equal(schemeOf('TG://resolve?domain=x'), 'tg');
  assert.match(builtInAddress('telegram', 'tg://resolve?domain=durov') ?? '', /^https:\/\/web\.telegram\.org\/a\/#\?tgaddr=/);
  assert.equal(builtInAddress('discord', 'https://discord.gg/abc'), 'https://discord.com/invite/abc');
  assert.equal(builtInAddress('slack', 'https://evil.example/x'), null);
  assert.equal(builtInAddress('x', 'https://x.com/login'), null);
  assert.equal(serviceFor('https://web.telegram.org/k/')?.type, 'telegram');
});

test('a custom app opens its own rules and its own site only', () => {
  const mail = make({
    type: 'custom',
    name: 'Mail',
    url: 'https://mail.example.com',
    links: [{ scheme: 'mymail', template: 'https://mail.example.com/compose?to={path}' }],
  });
  assert.equal(addressFor(mail, 'mymail:ada@example.com'), 'https://mail.example.com/compose?to=ada@example.com');
  assert.equal(addressFor(mail, 'https://mail.example.com/inbox?x=1'), 'https://mail.example.com/inbox?x=1');
  assert.equal(addressFor(mail, 'https://other.example.com/'), null);
  assert.equal(addressFor(mail, 'other:thing'), null);
  assert.equal(addressFor({ ...mail, webLinks: false }, 'https://mail.example.com/'), null);
});

test('two accounts share one choice, and disabled apps are skipped', () => {
  const one = make({ type: 'telegram' });
  const two = make({ type: 'telegram' }, [one]);
  const found = destinations([one, two], 'tg://resolve?domain=x');
  assert.deepEqual([found.key, found.apps.length], ['telegram', 2]);
  assert.equal(destinations([one, { ...two, enabled: false }], 'tg://resolve?domain=x').apps.length, 1);
  assert.deepEqual(linksIn(['/usr/bin/x', '--app=a', 'tg://resolve?domain=x', 'file:///etc/passwd'], [one]), ['tg://resolve?domain=x']);
});

test('mimeapps entries are removed without touching others', () => {
  const text = 'a=b\nx-scheme-handler/tg=chinwag-links.desktop;other.desktop;\nx-scheme-handler/z=chinwag-links.desktop;\nq=r';
  assert.equal(
    withoutHandler(withoutHandler(text, 'tg', ['chinwag-links.desktop']), 'z', ['chinwag-links.desktop']),
    'a=b\nx-scheme-handler/tg=other.desktop;\nq=r',
  );
});

test('an .ico holding a PNG is unpacked', () => {
  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4]);
  const header = new Uint8Array(22);
  const view = new DataView(header.buffer);
  view.setUint16(2, 1, true);
  view.setUint16(4, 1, true);
  header[6] = 32;
  header[7] = 32;
  view.setUint32(14, png.length, true);
  view.setUint32(18, 22, true);
  const file = new Uint8Array([...header, ...png]);
  const picture = readIco(file);
  assert.equal(picture?.kind, 'png');
  assert.equal(readIco(new Uint8Array(5)), null);
});
