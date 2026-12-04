import assert from 'node:assert';
import test from 'node:test';
import { type Link, linksIn, parseLink, toPageHref, toWebUrl } from '../src/shared/links';

const web = (input: string) => {
  const link = parseLink(input);
  assert.ok(link && link.type !== 'landing', input);
  return toWebUrl(link as Exclude<Link, { type: 'landing' }>);
};
const W = 'https://web.whatsapp.com';

test('chat links', () => {
  for (const input of [
    'whatsapp://send?phone=2348012345678&text=Hi%20there',
    'whatsapp://send/?phone=%2B2348012345678&text=Hi%20there',
    'whatsapp:send?phone=2348012345678&text=Hi%20there',
    'https://wa.me/2348012345678?text=Hi%20there',
    'https://wa.me/+2348012345678/?text=Hi+there',
    'https://api.whatsapp.com/send/?phone=2348012345678&text=Hi+there&type=phone_number',
    'https://web.whatsapp.com/send?phone=2348012345678&text=Hi%20there',
  ])
    assert.equal(web(input), `${W}/send?phone=2348012345678&text=Hi%20there`, input);
});

test('special characters stay inside the text', () => {
  assert.equal(web('https://wa.me/?text=a%26b%3Dc'), `${W}/send?text=a%26b%3Dc`);
});

test('group invites', () => {
  for (const input of [
    'https://chat.whatsapp.com/AbCd1234EfGh',
    'https://chat.whatsapp.com/invite/AbCd1234EfGh',
    'whatsapp://chat?code=AbCd1234EfGh',
    'whatsapp://chat/?code=AbCd1234EfGh',
  ])
    assert.equal(web(input), `${W}/accept?code=AbCd1234EfGh`, input);
});

test('short links need the web page', () => {
  assert.equal(parseLink('https://wa.me/message/ABC123XYZ')?.type, 'landing');
});

test('other links are ignored', () => {
  for (const input of [
    'https://example.com',
    'https://wa.me.evil.com/123456',
    'https://evil.com/?u=https://wa.me/1',
    'file:///etc/passwd',
    'not a link',
    `${W}/`,
    'https://chat.whatsapp.com/',
  ])
    assert.equal(parseLink(input), null, input);
});

test('bad input cannot add parameters', () => {
  assert.deepEqual(parseLink('whatsapp://send?phone=abc'), { type: 'home' });
  assert.deepEqual(parseLink('whatsapp://chat?code=x%26y%3D1'), { type: 'home' });
});

test('links are picked out of a command line', () => {
  assert.deepEqual(linksIn(['/opt/chinwag/chinwag', '--hidden', 'https://example.com', 'whatsapp://send?text=a']), [
    'whatsapp://send?text=a',
  ]);
});

test('links clicked inside the page', () => {
  const href = (input: string) => toPageHref(parseLink(input) as Link);
  assert.equal(href('whatsapp://send?phone=2348012345678&text=a%26b%20c'), 'https://wa.me/2348012345678?text=a%26b%20c');
  assert.equal(href('whatsapp://send?text=hi'), 'https://api.whatsapp.com/send?text=hi');
  assert.equal(href('whatsapp://chat?code=AbCd1234'), 'https://chat.whatsapp.com/AbCd1234');
  assert.equal(href('whatsapp://other'), null);
});
