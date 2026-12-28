const livePath = '/directory/all';
function pageType(path) {
  if (path === livePath || path === '/') return 'live';
  if (path === '/directory') return 'categories';
  if (/^\/directory\/category\//.test(path)) return 'category';
  if (/^\/directory\/following(\/live)?\/?$/.test(path)) return 'following';
  if (
    /^\/(videos\/\d+|[a-z0-9_]{1,25})\/?$/i.test(path) &&
    !/^\/(login|signup|activate|settings|search|subscriptions|wallet|inventory|drops|downloads|turbo|friends|prime|jobs|oauth|privacy|checkout|payments|moderator|directory|messages|store|team|videos|clips|p|user)\/?$/i.test(
      path,
    )
  )
    return 'player';
  return 'site';
}
function localPath(link) {
  if (!link) return '';
  const u = new URL(link.href, home);
  return u.origin === location.origin && !u.pathname.startsWith('//') ? u.pathname : '';
}
function readCard(article, category) {
  const image = article
    .querySelector('a[data-a-target=preview-card-image-link],a[href] img[src*="live_user_"]')
    ?.closest('a');
  const href = localPath(image);
  if (!href || pageType(href) !== 'player') return null;
  const thumb = image.querySelector('img')?.src;
  if (!thumb) return null;
  const avatar = article.querySelector('img[src*="user_pictures"],img[src*="profile_image"]');
  const channel =
    textOf(article.querySelector('p[data-a-target=preview-card-channel-link] p[title]')) ||
    avatar?.alt ||
    textOf(article.querySelector('p[data-a-target=preview-card-channel-link]')) ||
    href.split('/')[1];
  const game = textOf(article.querySelector('[data-a-target=preview-card-game-link]')) || category;
  const title = textOf(article.querySelector('[data-a-target=preview-card-title-link],h4,h3'));
  const viewers = textOf(image)
    .replace(/^live\s*/i, '')
    .trim();
  return { href, thumb, avatar: avatar?.src, channel, title, viewers, game };
}
function readCategory(el) {
  const link = el.querySelector('a[data-a-target=tw-box-art-card-link]');
  const href = localPath(link);
  const thumb = link?.querySelector('img')?.src;
  if (!thumb || !href.startsWith('/directory/')) return null;
  const channel =
    textOf(el.querySelector('[data-a-target=tw-card-title],h2,h3')) ||
    link.querySelector('img').alt.replace(/ cover image$/i, '');
  const viewers = textOf(el.querySelectorAll('a')[2]);
  return { href, thumb, channel, viewers };
}
function readDirectory(kind) {
  const categories = kind === 'categories';
  const category = kind === 'category' ? textOf(document.querySelector('main h1')) : '';
  const entries = new Map();
  for (const el of document.querySelectorAll(categories ? '.game-card' : 'article')) {
    const data = categories ? readCategory(el) : readCard(el, category);
    if (data) entries.set(data.href, data);
  }
  return [...entries.values()];
}
function sendSearch(query) {
  const box = document.querySelector(
    'nav input[type=search],input[data-a-target=tw-input][type=search]',
  );
  if (!box) return;
  // Only drive the official search field. Twitch supplies its own live results.
  box.focus({ preventScroll: true });
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(box, query);
  box.dispatchEvent(new Event('input', { bubbles: true }));
}
function suggestions(query) {
  const results = new Map();
  for (const a of document.querySelectorAll(
    'nav [role=row] a[href], [data-a-target=nav-search-item] a[href]',
  )) {
    const href = localPath(a);
    if (!['player', 'category'].includes(pageType(href))) continue;
    const type = href.startsWith('/directory/') ? 'Category' : 'Channel';
    const title =
      textOf(a)
        .replace(/(channel|category)$/i, '')
        .trim() || href.slice(1);
    results.set(href, { href, title, type, image: a.querySelector('img')?.src });
  }
  const direct = query.trim().replace(/^@/, '').toLowerCase();
  if (
    /^\w{1,25}$/.test(direct) &&
    pageType('/' + direct) === 'player' &&
    !results.has('/' + direct)
  ) {
    results.set('/' + direct, { href: '/' + direct, title: direct, type: 'Open channel' });
  }
  return [...results.values()];
}
