import assert from 'node:assert';
import test from 'node:test';
import { entry, letterIcon, quote } from '../src/shared/desktop';
import { displayArgs, resolveDisplay } from '../src/shared/display';
import { manifestIcons, pageIcons, ranked } from '../src/shared/icons';
import { layout, shortcut, unreadFrom } from '../src/shared/layout';
import { graphicsEnvironment } from '../src/shared/report';

test('the tab bar never overlaps the page', () => {
  assert.deepEqual(layout(1000, 700, 'left', true).page, { x: 60, y: 0, width: 940, height: 700 });
  assert.equal(layout(1000, 700, 'right', true).bar.x, 940);
  assert.equal(layout(1000, 700, 'top', true).page.y, 52);
  assert.equal(layout(1000, 700, 'left', false).page.width, 1000);
});

test('shortcuts', () => {
  const press = (key: string, shift = false, control = true) => shortcut({ type: 'keyDown', key, shift, control, alt: false, meta: false });
  assert.deepEqual(press('2'), { action: 'select', index: 1 });
  assert.deepEqual(press('B', true), { action: 'toggle-bar' });
  assert.deepEqual(press('I', true), { action: 'devtools' });
  assert.deepEqual(press('Tab', true), { action: 'previous' });
  assert.equal(press('b'), null);
  assert.equal(press('i'), null);
  assert.equal(press('1', false, false), null);
});

test('unread counts', () => {
  assert.equal(unreadFrom('(3) WhatsApp'), 3);
  assert.equal(unreadFrom('(99+) Chat'), 99);
  assert.equal(unreadFrom('Discord (2)'), 0);
});

test('the saved display setting applies however the app is started', () => {
  assert.deepEqual(displayArgs(null), ['--ozone-platform-hint=auto']);
  assert.deepEqual(displayArgs('auto'), ['--ozone-platform-hint=auto']);
  assert.deepEqual(displayArgs('wayland'), ['--ozone-platform=wayland']);
  assert.deepEqual(resolveDisplay(['app'], 'x11'), { save: null, restartWith: ['--ozone-platform=x11'] });
  assert.deepEqual(resolveDisplay(['app', '--ozone-platform=x11'], null), { save: 'x11', restartWith: [] });
  assert.deepEqual(resolveDisplay(['app', '--ozone-platform=wayland'], 'x11'), { save: null, restartWith: [] });
  assert.deepEqual(resolveDisplay(['app'], null), { save: null, restartWith: ['--ozone-platform-hint=auto'] });
  assert.deepEqual(resolveDisplay(['app'], 'auto'), { save: null, restartWith: ['--ozone-platform-hint=auto'] });
  assert.deepEqual(resolveDisplay(['app', '--ozone-platform-hint=auto'], 'auto'), { save: null, restartWith: [] });
  assert.deepEqual(resolveDisplay(['app', '--ozone-platform-hint=auto'], 'x11'), { save: null, restartWith: ['--ozone-platform=x11'] });
});

test('launcher entries are escaped', () => {
  assert.equal(quote('/home/a b/app'), '"/home/a b/app"');
  const text = entry({ id: 'chinwag-x', name: 'A\nExec=bad', command: ['c', '--app=x'], icon: 'i' });
  assert.equal(text.match(/^Exec=/gm)?.length, 1);
  assert.ok(!letterIcon('<x', '#000').includes('><x'));
});

test('the report leaves out unrelated variables', () => {
  assert.deepEqual(graphicsEnvironment({ DISPLAY: ':0', API_TOKEN: 'secret', HOME: '/h' }), { DISPLAY: ':0' });
});

test("the site's best usable icon is chosen", () => {
  const { icons, manifest } = pageIcons(
    `<link rel="shortcut icon" href="/favicon.ico"><link rel=icon sizes=32x32 href=/s.png>
     <link rel="apple-touch-icon" href="/touch.png?a=1&amp;b=2"><link rel="mask-icon" href="/mono.svg">
     <link rel="icon" href="http://insecure.test/x.png"><link rel="manifest" href="/m.json">`,
    'https://a.test/app/',
  );
  assert.equal(manifest, 'https://a.test/m.json');
  assert.deepEqual(
    ranked(icons).map((i) => i.url),
    ['https://a.test/touch.png?a=1&b=2', 'https://a.test/favicon.ico', 'https://a.test/s.png'],
  );
  const more = manifestIcons(
    '{"icons":[{"src":"256.png","sizes":"256x256"},{"src":"m.png","sizes":"512x512","purpose":"maskable"}]}',
    'https://a.test/m.json',
  );
  assert.equal(ranked([...icons, ...more])[0]?.url, 'https://a.test/256.png');
  assert.deepEqual(manifestIcons('not json', 'https://a.test/'), []);
});
