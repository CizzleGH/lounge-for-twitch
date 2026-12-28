const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const origin = 'https://www.twitch.tv';
const catalog = {
  home: origin + '/directory/all',
  location: { origin },
  document: { querySelectorAll: () => [] },
  textOf: (e) => e?.textContent?.trim() || '',
  URL,
};
vm.runInNewContext(readFileSync(join(__dirname, '../src/catalog.js'), 'utf8'), catalog);

test('recognizes channels, broadcasts, and directories without replacing account pages', () => {
  for (const [path, kind] of Object.entries({
    '/directory/all': 'live',
    '/directory': 'categories',
    '/directory/category/minecraft': 'category',
    '/directory/following/live': 'following',
    '/twitch': 'player',
    '/videos/12345': 'player',
    '/login': 'site',
    '/settings': 'site',
    '/subscriptions': 'site',
    '/example/clip/abc': 'site',
  })) assert.equal(catalog.pageType(path), kind, path);
});

test('uses only local Twitch paths for cards and strips queries', () => {
  for (const href of ['https://example.org/video', 'javascript:alert(1)', origin + '//other.net']) {
    assert.equal(catalog.localPath({ href }), '');
  }
  assert.equal(catalog.localPath({ href: '/twitch?referrer=home#abc' }), '/twitch');
});

test('direct search works without suggestions and never treats a link as a channel', () => {
  assert.equal(catalog.suggestions('@Twitch')[0].href, '/twitch');
  for (const q of ['login', '/twitch', 'example.org', 'user/other', '']) {
    assert.equal(catalog.suggestions(q).length, 0);
  }
});

test('live cards separate verification badges and viewer labels from the channel', () => {
  const link = {
    href: '/example',
    textContent: 'LIVE 152 viewers',
    closest: () => link,
    querySelector: () => ({ src: 'preview.jpg' }),
  };
  const article = {
    querySelector(selector) {
      if (selector.includes('preview-card-image-link')) return link;
      if (selector.includes('p[title]')) return { textContent: 'Example' };
      if (selector.includes('channel-link')) return { textContent: 'ExampleVerified' };
    },
  };
  const card = catalog.readCard(article, 'Chess');
  assert.equal(card.channel, 'Example');
  assert.equal(card.viewers, '152 viewers');
  assert.equal(card.game, 'Chess');
  link.href = '/settings';
  assert.equal(catalog.readCard(article, 'Chess'), null);
});
