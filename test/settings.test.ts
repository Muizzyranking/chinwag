import assert from 'node:assert';
import test from 'node:test';
import { keepsRunning, moveApp, prune, reorderApps, setPreference, setTarget, tabbed, updateApp } from '../src/shared/actions';
import { defaultSettings, parseSettings } from '../src/shared/settings';

test('broken or old files fall back to defaults', () => {
  for (const json of ['', 'null', '[]', '{"accounts":[]}', '{"version":1}']) assert.deepEqual(parseSettings(json), defaultSettings(), json);
});

test('unsafe, duplicate and unknown entries are dropped', () => {
  const settings = parseSettings(
    JSON.stringify({
      version: 2,
      mode: 'sideways',
      tabPosition: 'right',
      linkTargets: { whatsapp: 'gone', tg: 'whatsapp' },
      apps: [
        { id: '../x', type: 'x' },
        { id: 'whatsapp', type: 'whatsapp' },
        { id: 'whatsapp', type: 'discord' },
        { id: 'c1', type: 'custom', url: 'http://insecure', hosts: ['insecure.com'] },
        { id: 'z', type: 'unknown' },
      ],
      pendingDelete: ['whatsapp', 'old', '../../home'],
    }),
  );
  assert.deepEqual(
    settings.apps.map((a) => a.id),
    ['whatsapp'],
  );
  assert.equal(settings.mode, null);
  assert.equal(settings.tabPosition, 'right');
  assert.deepEqual(settings.linkTargets, { tg: 'whatsapp' });
  assert.deepEqual(settings.pendingDelete, ['old']);
});

test('changes are checked before they apply', () => {
  const settings = parseSettings(
    JSON.stringify({
      version: 2,
      apps: [
        { id: 'whatsapp', type: 'whatsapp' },
        { id: 'x', type: 'x' },
      ],
    }),
  );
  assert.equal(updateApp(settings, 'x', { name: '   ' }), false);
  assert.ok(updateApp(settings, 'x', { hidden: true, name: 'Birds' }));
  assert.deepEqual(
    tabbed(settings).map((a) => a.id),
    ['whatsapp'],
  );
  assert.equal(moveApp(settings, 'whatsapp', -1), false);
  assert.ok(moveApp(settings, 'whatsapp', 1));
  assert.equal(settings.apps[1]?.id, 'whatsapp');
  assert.equal(setPreference(settings, { key: 'theme', value: 'purple' as 'dark' }), false);
  assert.equal(setPreference(settings, { key: 'display', value: 'vulkan' as 'x11' }), false);
  assert.equal(setPreference(settings, { key: 'apps' as 'tabBar', value: false }), false);
  assert.ok(setPreference(settings, { key: 'theme', value: 'dark' }));
});

test('version 1.1 settings carry over', () => {
  const settings = parseSettings(
    JSON.stringify({
      version: 2,
      registered: true,
      linkTarget: 'whatsapp',
      apps: [{ id: 'whatsapp', type: 'whatsapp' }],
    }),
  );
  assert.deepEqual(settings.claimed, ['whatsapp']);
  assert.deepEqual(settings.linkTargets, { whatsapp: 'whatsapp' });
});

test('link rules are checked, kept per app and pruned with the app', () => {
  const settings = parseSettings(
    JSON.stringify({
      version: 2,
      claimed: ['mine', 'gone', 'http'],
      apps: [
        {
          id: 'c1',
          type: 'custom',
          url: 'https://mail.example.com/',
          hosts: ['mail.example.com'],
          links: [
            { scheme: 'mine', template: 'https://mail.example.com/open?u={url}' },
            { scheme: 'bad', template: 'https://evil.example.org/{url}' },
            { scheme: 'http', template: 'https://mail.example.com/' },
          ],
        },
      ],
    }),
  );
  assert.deepEqual(
    settings.apps[0]?.links.map((r) => r.scheme),
    ['mine'],
  );
  assert.ok(updateApp(settings, 'c1', { links: [{ scheme: 'mine:', template: 'https://mail.example.com/{path}' }] }));
  assert.equal(settings.apps[0]?.links[0]?.scheme, 'mine');
  const refused = updateApp(settings, 'c1', { links: [{ scheme: 'x1', template: 'https://elsewhere.org/' }] });
  assert.ok(typeof refused === 'object' && 'error' in refused);
  assert.ok(setTarget(settings, 'mine', 'c1'));
  assert.equal(setTarget(settings, 'mine', 'nobody'), false);
  assert.deepEqual(prune(settings).sort(), ['gone']);
  assert.deepEqual(settings.claimed, ['mine']);
});

test('apps can be put in a new order, and nothing else', () => {
  const settings = parseSettings(
    JSON.stringify({
      version: 2,
      apps: [
        { id: 'whatsapp', type: 'whatsapp' },
        { id: 'telegram', type: 'telegram' },
        { id: 'discord', type: 'discord' },
      ],
    }),
  );
  assert.ok(reorderApps(settings, ['discord', 'whatsapp', 'telegram']));
  assert.deepEqual(
    settings.apps.map((a) => a.id),
    ['discord', 'whatsapp', 'telegram'],
  );
  assert.equal(reorderApps(settings, ['discord', 'whatsapp', 'telegram']), false);
  assert.equal(reorderApps(settings, ['discord', 'whatsapp']), false);
  assert.equal(reorderApps(settings, ['discord', 'discord', 'whatsapp']), false);
  assert.equal(reorderApps(settings, ['discord', 'whatsapp', 'nope']), false);
});

test('tray and startup settings', () => {
  const settings = parseSettings('{}');
  assert.deepEqual([settings.tray, settings.closeToTray, settings.autostart], [true, true, false]);
  assert.equal(keepsRunning(settings), true);
  assert.ok(setPreference(settings, { key: 'tray', value: false }));
  assert.equal(keepsRunning(settings), false, 'no tray, so closing must quit');
  assert.ok(setPreference(settings, { key: 'autostart', value: true }));
  assert.equal(setPreference(settings, { key: 'autostart', value: 'yes' as unknown as boolean }), false);
  assert.equal(parseSettings(JSON.stringify({ version: 2, tray: false, autostart: true })).autostart, true);
});
