import assert from 'node:assert';
import test from 'node:test';
import { type AppEntry, belongsTo, createApp, staysInside } from '../src/shared/apps';

let n = 0;
const random = () => {
  n += 1;
  return `r${n}`;
};
const make = (request: Parameters<typeof createApp>[0], apps: AppEntry[] = [], reserved: string[] = []) => {
  const result = createApp(request, apps, reserved, random);
  assert.ok(!('error' in result), JSON.stringify(result));
  return result;
};

test('a second copy gets its own id and name', () => {
  const first = make({ type: 'whatsapp' });
  const second = make({ type: 'whatsapp' }, [first]);
  assert.equal(first.id, 'whatsapp');
  assert.notEqual(second.id, 'whatsapp');
  assert.equal(second.name, 'WhatsApp 2');
});

test('ids of apps awaiting deletion are not reused', () => {
  assert.notEqual(make({ type: 'discord' }, [], ['discord']).id, 'discord');
});

test("only an app's own secure pages get permissions", () => {
  const slack = make({ type: 'slack' });
  assert.ok(belongsTo(slack, 'https://team.slack.com/x'));
  for (const url of ['http://slack.com/', 'https://slack.com.evil.com/', 'https://evilslack.com/', 'nonsense'])
    assert.equal(belongsTo(slack, url), false, url);
  assert.ok(staysInside(slack, 'https://accounts.google.com/o'));
  assert.equal(belongsTo(slack, 'https://accounts.google.com/o'), false);
});

test('custom apps are checked', () => {
  const app = make({ type: 'custom', name: ' My  Mail ', url: 'mail.example.com', domains: '*.login.example.org' });
  assert.equal(app.name, 'My Mail');
  assert.ok(belongsTo(app, 'https://a.login.example.org/'));
  for (const url of ['http://x.com', 'file:///etc/passwd', 'javascript:alert(1)', 'https://', ''])
    assert.ok('error' in createApp({ type: 'custom', name: 'n', url }, [], [], random), url);
  assert.ok('error' in createApp({ type: 'custom', name: 'n', url: 'example.com', domains: 'a/b' }, [], [], random));
  assert.ok('error' in createApp({ type: 'nope' }, [], [], random));
});
