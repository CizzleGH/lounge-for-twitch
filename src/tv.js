const paths = {
  dots: 'M12 4a1 1 0 1 0 .01 0M12 12a1 1 0 1 0 .01 0M12 20a1 1 0 1 0 .01 0',
  sidebar: 'M3 4h18v16H3zM14 4v16',
  mobile: 'M6 2h12v20H6zM11 19h2',
  logo: 'M4 2h18v12l-6 6h-5l-4 3v-3H2V4zm3 2v13h3v2l2-2h4l4-4V4zM11 7h2v6h-2zm5 0h2v6h-2z',
  home: 'M3 10 12 3l9 7v11h-6v-7H9v7H3z',
  browse: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6',
  heart: 'M12 21C9 18 2 13 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 5-7 10-10 13z',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0zM4 21a8 7 0 1 1 16 0z',
  settings:
    'M9 3l.7-1h4.6L15 5l2 1 3-.4 2 4-2 2.4.1 1.8 1.5 2.5-2.5 3.2-3-.7-1.5.8-.8 2.4H10l-1-2.6-2-1-2.5.5-2.1-3.4 1.6-2.3v-2L2 9l2-3.5 3 .5 2-1zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0z',
  sliders: 'M3 6h5m4 0h9M3 18h10m4 0h4M10 3v6m5 6v6M3 12h13m4 0h1M18 9v6',
  play: 'M6 3.5v17l14-8.5z',
  pause: 'M5 4h5v16H5zM14 4h5v16h-5z',
  volume: 'M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  muted: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
  chat: 'M3 3h18v14H11l-6 4v-4H3zM7 8h10m-10 4h7',
  back: 'M10 4l-8 8 8 8M3 12h19',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  rewind: 'M11 5 2 12l9 7zm11 0-9 7 9 7z',
  forward: 'M2 5l9 7-9 7zm11 0 9 7-9 7z',
  close: 'M5 5l14 14M5 19 19 5',
  right: 'M9 5l7 7-7 7',
  left: 'M15 5l-7 7 7 7',
};
let rootEl;
const textOf = (e) => e?.textContent?.trim() || '';
const send = (msg) => window.ipc?.postMessage(msg);
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
function make(tag, cls = '', text = '') {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  return el;
}
function svg(icon) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', '0 0 24 24');
  el.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(el.namespaceURI, 'path');
  p.setAttribute('d', paths[icon]);
  if (['play', 'pause', 'logo'].includes(icon)) {
    p.setAttribute('fill', 'currentColor');
    p.setAttribute('fill-rule', 'evenodd');
    p.setAttribute('stroke', 'none');
  }
  el.append(p);
  return el;
}
function image(src, cls = '') {
  const i = make('img', cls);
  i.alt = '';
  i.draggable = false;
  i.decoding = 'async';
  if (src) i.src = src;
  i.addEventListener('error', () => {
    i.hidden = true;
  });
  return i;
}
function button(title, action, cls = '', icon, label = false) {
  const b = make('button', cls);
  b.type = 'button';
  b.setAttribute('aria-label', title);
  if (icon) b.append(svg(icon));
  if (label || !icon) b.append(make('span', '', title));
  b.addEventListener('click', action);
  return b;
}
const host = make('lounge-twitch'),
  shadow = host.attachShadow({ mode: 'open' });
const layer = make('div', 'surface'),
  style = make('style');
style.textContent = css;
shadow.append(style, layer);
const nativeStyle = make('style');
nativeStyle.textContent =
  'html.lt-watch [data-a-target=video-player]{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;z-index:2147483600!important;background:black!important}' +
  'html.lt-watch.lt-chat{--lt-chat-width:clamp(min(310px,38vw),25vw,720px)}' +
  'html.lt-watch.lt-chat [data-a-target=video-player]{width:calc(100vw - var(--lt-chat-width))!important}' +
  'html.lt-watch [data-a-target=video-player] .video-player__container{max-height:none!important;height:100%!important}' +
  'html.lt-chat :is(div,section,main):has(.right-column){transform:none!important;contain:none!important;isolation:auto!important;z-index:auto!important}' +
  'html.lt-chat .right-column:not(.right-column--collapsed){position:fixed!important;inset:0 0 0 auto!important;width:var(--lt-chat-width)!important;height:100vh!important;z-index:2147483601!important;background:#18181b}' +
  'html.lt-chat .channel-root__right-column{width:100%!important;transform:none!important}' +
  'html.lt-chat .right-column .chat-shell{width:100%!important;min-width:0!important;height:100vh!important}' +
  'html.lt-chat .right-column :is(.stream-chat-header,.chat-input){display:none!important}' +
  'html.lt-chat .right-column .chat-shell{padding-bottom:8.8vh!important;box-sizing:border-box!important}' +
  'html.lt-chat .right-column .chat-line__message{font-size:clamp(15px,1.18vw,32px);line-height:1.26;padding:.25em 1.15em}' +
  'html.lt-watch :is([data-a-target=player-settings-menu],.ReactModal__Overlay:has([data-a-target=player-settings-menu])){visibility:hidden!important;pointer-events:none!important}' +
  'html.lt-watch [data-a-target=video-player] video{object-fit:contain!important}' +
  'html.lt-watch [data-a-target=player-controls]{opacity:0!important}' +
  'html.lt-watch :is(main,div,section):has([data-a-target=video-player]){transform:none!important;contain:none!important;filter:none!important;isolation:auto!important;will-change:auto!important;overflow:visible!important;z-index:auto!important}' +
  'html.lt-watch :is(nav,.side-nav){visibility:hidden!important}' +
  'html.lt-site [data-lt-focus]{outline:3px solid #bf94ff!important;outline-offset:-2px!important}';
let current,
  dialog,
  player,
  nativeMode,
  nativeTarget,
  activePath,
  fallback,
  work,
  cleanup,
  selectHook,
  menuRestore,
  search,
  lastFocus;
const keyOf = () => 'lt-focus:' + location.pathname;
const overlaid = () =>
  document.querySelector(
    '[role=dialog][aria-modal=true],.ReactModal__Content:not([aria-labelledby=active-settings-menu-header]),[data-a-target=consent-banner],[data-a-target=consent-banner-accept]',
  );
function select(b, scroll = true) {
  if (!b || b.disabled || b === current) return;
  current?.classList.remove('focus');
  current = b;
  b.classList.add('focus');
  if (!search) b.focus({ preventScroll: true });
  if (scroll && b.closest('.deck')) {
    const deck = b.closest('.deck'),
      r = b.getBoundingClientRect(),
      a = deck.getBoundingClientRect();
    if (r.bottom > a.bottom - 22 || r.top < a.top + 8 || b.closest('.hero')) {
      const y = b.closest('.hero')
        ? 0
        : Math.max(0, r.top - a.top + deck.scrollTop - innerHeight * 0.12);
      deck.scrollTo({ top: y, behavior: reduced.matches ? 'instant' : 'smooth' });
    }
  }
  if (!dialog) selectHook?.(b);
  player?.refresh();
}
function nearest(list, from, dir) {
  if (!list.length) return;
  if (!list.includes(from)) return list[0];
  const horiz = dir === 'left' || dir === 'right',
    sign = dir === 'left' || dir === 'up' ? -1 : 1;
  const rect = from.getBoundingClientRect();
  let best,
    score = Infinity;
  for (const el of list) {
    if (from === el) continue;
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2 - rect.left - rect.width / 2,
      y = r.top + r.height / 2 - rect.top - rect.height / 2;
    const d = sign * (horiz ? x : y),
      delta = Math.abs(horiz ? y : x);
    if (d <= 3 || d < delta * 0.35) continue;
    const n = d + delta * 2.7;
    if (n < score) {
      score = n;
      best = el;
    }
  }
  return best;
}
function move(dir, parent = dialog || layer) {
  const all = [...parent.querySelectorAll('button:not(:disabled)')].filter((e) => e.offsetWidth);
  if (!dialog && !player) {
    const card = current?.closest('.card');
    if (current?.closest('.nav') && dir === 'down')
      return select(lastFocus?.isConnected ? lastFocus : layer.querySelector('.hero button,.card'));
    if (current?.closest('.hero') && dir === 'up')
      return select(layer.querySelector('.nav .active') || all[0]);
    if (card) {
      const grid = card.parentElement,
        list = [...grid.children],
        idx = list.indexOf(card);
      const cols = parseInt(getComputedStyle(grid).getPropertyValue('--cols'), 10);
      if (dir === 'up' && idx < cols)
        return select(
          layer.querySelector('.hero button') || layer.querySelector('.nav .active') || all[0],
        );
      const step = { left: -1, right: 1, up: -cols, down: cols }[dir];
      if (list[idx + step]) return select(list[idx + step]);
      if (dir === 'down' || dir === 'right') {
        loadMore();
        if (idx < list.length - 1) select(list.at(-1));
      }
      return;
    }
    if (current?.closest('.hero') && dir === 'down') return select(layer.querySelector('.card'));
  }
  select(nearest(all, current, dir));
}
function navigate(href) {
  if (!href || !href.startsWith('/') || href.startsWith('//')) return;
  if (location.pathname === href) {
    reset();
    return;
  }
  sessionStorage.setItem('lt-from:' + href, location.pathname);
  location.assign(href);
}
function back() {
  if (dialog) return closeDialog();
  if (nativeMode && pageType(location.pathname) !== 'site' && !overlaid()) return reset();
  if (location.pathname === livePath || location.pathname === '/') return settings();
  const from = sessionStorage.getItem('lt-from:' + location.pathname);
  if (from && history.length > 1) return history.back();
  location.assign(livePath);
}
function showDialog(cls) {
  if (dialog) closeDialog();
  menuRestore = current;
  dialog = make('div', 'modal ' + cls);
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  shadow.append(dialog);
  layer.inert = true;
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) closeDialog();
  });
  return dialog;
}
function closeDialog() {
  if (!dialog) return;
  dialog.remove();
  dialog = null;
  layer.inert = false;
  if (search) {
    search.stop();
    search = null;
  }
  if (menuRestore?.isConnected) select(menuRestore, false);
  player?.show();
}
function settings() {
  const panel = make('div', 'panel');
  showDialog('settings').append(panel);
  panel.append(make('h2', '', 'Lounge for Twitch'));
  const add = (label, fn) => panel.append(button(label, fn, 'option'));
  add('Return', closeDialog);
  add('Home', () => {
    closeDialog();
    navigate(livePath);
  });
  add(nativeMode ? 'Return to Lounge' : 'Twitch website', () => {
    closeDialog();
    nativeMode ? reset() : siteMode();
  });
  add('Toggle fullscreen', () => send('fullscreen'));
  const graphics = button(
    'Hardware acceleration: ' + (gpu ? 'On' : 'Off'),
    () => send('graphics'),
    'option',
  );
  graphics.dataset.graphics = '';
  panel.append(graphics);
  add('Open in browser', () => send('open'));
  add('Reload', () => location.reload());
  add('Exit Lounge', () => send('close'));
  select(panel.querySelector('button'));
}
window.addEventListener('lounge-gpu', ({ detail }) => {
  const b = dialog?.querySelector('[data-graphics]');
  if (b)
    b.textContent = detail.ok
      ? 'Acceleration ' + (detail.on ? 'on' : 'off') + ' · Restart to apply'
      : 'Could not save setting';
});
function signIn() {
  siteMode();
  const login = document.querySelector('[data-a-target=login-button]');
  if (login) login.click();
  else location.assign('/login');
}
function siteMode() {
  if (dialog) closeDialog();
  clearTimeout(fallback);
  cleanup?.();
  cleanup = null;
  selectHook = null;
  player?.dispose();
  player = null;
  nativeMode = true;
  rootEl.classList.add('lt-site');
  const pill = button('Lounge  ·  F10', settings, 'dock', 'logo', true);
  layer.replaceChildren(pill);
}
function loadMore() {
  const scroller = document.querySelector(
    '.root-scrollable__content,[data-a-target=root-scroller]',
  );
  if (scroller) scroller.scrollTop = scroller.scrollHeight;
}

function showSearch() {
  const body = make('div', 'searchBody'),
    left = make('div'),
    results = make('div', 'results');
  showDialog('search').append(body);
  body.append(left, results);
  const box = make('div', 'query'),
    keys = make('div', 'keys');
  left.append(make('h2', '', 'Search Twitch'), box, keys);
  let value = '',
    timeout,
    signature = '';
  function render() {
    const entries = value.trim() ? suggestions(value) : [];
    const sig = JSON.stringify(entries);
    if (signature === sig) return;
    signature = sig;
    const idx = [...results.children].indexOf(current);
    results.replaceChildren();
    if (!entries.length)
      results.append(
        make('p', 'hint', value ? 'Looking for matches…' : 'Find live channels and categories'),
      );
    for (const item of entries) {
      const b = button(
        item.title,
        () => {
          closeDialog();
          navigate(item.href);
        },
        'result',
      );
      if (item.image) b.prepend(image(item.image));
      b.append(make('small', '', item.type));
      results.append(b);
    }
    if (idx >= 0) select(results.querySelectorAll('button')[idx] || keys.firstChild);
  }
  function type(char) {
    value =
      char === 'delete' ? value.slice(0, -1) : char === 'clear' ? '' : (value + char).slice(0, 48);
    box.textContent = value || 'Channel or category';
    box.classList.toggle('empty', !value);
    results.replaceChildren();
    signature = '';
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      if (value.trim()) sendSearch(value);
      render();
    }, 210);
  }
  for (const ch of 'abcdefghijklmnopqrstuvwxyz0123456789_')
    keys.append(button(ch.toUpperCase(), () => type(ch)));
  for (const [label, ch] of [
    ['Space', ' '],
    ['Delete', 'delete'],
    ['Clear', 'clear'],
  ])
    keys.append(button(label, () => type(ch), 'wideKey'));
  keys.append(button('Close', closeDialog, 'wideKey'));
  const interval = setInterval(() => {
    if (!document.hidden) render();
  }, 270);
  search = {
    type,
    stop() {
      clearInterval(interval);
      clearTimeout(timeout);
      document.querySelector('nav input[type=search]')?.blur();
    },
  };
  select(keys.firstChild);
  type('');
}
function catalogue(kind) {
  const view = make('div', 'catalog'),
    nav = make('header', 'nav'),
    deck = make('main', 'deck');
  const cats = kind === 'categories',
    featured = kind === 'live';
  const grid = make('div', cats ? 'grid categories' : 'grid'),
    section = make('section', 'shelf');
  const mark = make('div', 'brand', 'Twitch');
  mark.prepend(svg('logo'));
  nav.append(mark);
  const link = (name, path, active) =>
    nav.append(button(name, () => navigate(path), active ? 'tab active' : 'tab'));
  const guest = () => document.querySelector('[data-a-target=login-button]');
  link('Home', livePath, featured);
  link('Browse', '/directory', cats || kind === 'category');
  nav.append(
    button(
      'Following',
      () => (guest() ? signIn() : navigate('/directory/following/live')),
      kind === 'following' ? 'tab active' : 'tab',
    ),
  );
  const spacer = make('div', 'spacer');
  nav.append(
    spacer,
    button('Search', showSearch, 'navIcon', 'search'),
    button('Settings', settings, 'navIcon', 'settings'),
  );
  const user = button(
    'Account',
    () => {
      if (guest()) return signIn();
      siteMode();
      document.querySelector('[data-a-target=user-menu-toggle]')?.click();
    },
    'navIcon account',
    'user',
  );
  nav.append(user);
  const heading = make(
    'h2',
    '',
    cats ? 'Browse categories' : kind === 'following' ? 'Following' : 'Live channels',
  );
  const state = make('div', 'state', 'Loading Twitch…');
  section.append(heading, grid, state);
  deck.append(section);
  const hero = make('section', 'hero'),
    copy = make('div', 'copy'),
    pages = make('div', 'pages');
  const info = make('div', 'info'),
    watch = button('Watch now', () => openCard(featuredCard), 'primary', 'play', true);
  let featuredCard,
    rotation,
    selectedIndex = 0,
    loaded = false,
    slides = [],
    currentCard;
  const map = new Map();
  if (featured) {
    copy.append(info, watch);
    hero.append(copy, pages);
    hero.hidden = true;
    deck.prepend(hero);
  }
  view.append(nav, deck);
  layer.replaceChildren(view);
  const remembered = sessionStorage.getItem(keyOf());
  const retryKey = 'lt-blank-reload';
  function openCard(card) {
    if (!card) return;
    sessionStorage.setItem(keyOf(), current?.closest('.card') ? card.href : 'hero');
    navigate(card.href);
  }
  function feature(index) {
    selectedIndex = index;
    const item = slides[index];
    if (!item || item === currentCard) return;
    currentCard = item;
    const art = image('', 'featureArt');
    const show = () => {
      if (!view.isConnected || currentCard !== item) return;
      const prev = hero.querySelector('.featureArt');
      hero.prepend(art);
      hero.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => art.classList.add('visible')));
      if (prev) {
        prev.classList.remove('visible');
        setTimeout(() => prev.remove(), 850);
      }
      featuredCard = item;
      const row = make('div', 'eyebrow');
      row.append(make('b', 'liveTag', 'LIVE'), make('span', '', item.viewers));
      info.replaceChildren(
        row,
        make('h1', '', item.channel),
        make('div', 'game', item.game),
        make('p', '', item.title),
      );
      if (!reduced.matches)
        info.animate(
          [
            { opacity: 0, transform: 'translateY(9px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 380, easing: 'ease-out' },
        );
      pages.replaceChildren(...slides.map((_, i) => make('i', index === i ? 'on' : '')));
      if (current === watch) selectHook?.(watch);
    };
    art.onload = show;
    art.onerror = () => {
      if (art.src !== item.thumb) {
        art.hidden = false;
        art.src = item.thumb;
      } else show();
    };
    art.src = item.thumb.replace(/-\d+x\d+\.jpg/, '-1280x720.jpg');
  }
  function rotate(step) {
    if (slides.length) feature((selectedIndex + slides.length + step) % slides.length);
  }
  function tile(card) {
    const b = button(card.channel, () => openCard(card), 'card');
    b.replaceChildren();
    b.dataset.href = card.href;
    const pic = make('div', 'pic'),
      thumb = image(card.thumb);
    thumb.loading = 'lazy';
    pic.append(thumb);
    if (!cats) pic.append(make('b', 'liveTag', 'LIVE'));
    if (card.viewers && !cats) pic.append(make('span', 'viewers', card.viewers));
    const detail = make('div', 'caption'),
      lines = make('div', 'lines');
    if (card.avatar) {
      const avatar = image(card.avatar, 'avatar');
      avatar.loading = 'lazy';
      detail.append(avatar);
    }
    lines.append(
      make('strong', '', card.channel),
      make('span', '', cats ? card.viewers : card.title),
      make('small', '', card.game),
    );
    detail.append(lines);
    b.append(pic, detail);
    return b;
  }
  function sync() {
    const entries = readDirectory(kind);
    const label = guest() ? 'Log in' : 'Account';
    if (user.getAttribute('aria-label') !== label) {
      user.setAttribute('aria-label', label);
      user.replaceChildren(svg('user'));
      if (guest()) user.append(make('span', '', label));
    }
    if (kind === 'category')
      heading.textContent = textOf(document.querySelector('main h1')) || 'Live channels';
    if (!entries.length) return;
    clearTimeout(fallback);
    state.hidden = true;
    for (const c of entries) {
      const old = map.get(c.href);
      if (old) {
        const badge = old.querySelector('.viewers');
        if (badge && c.viewers) badge.textContent = c.viewers;
        continue;
      }
      const b = tile(c);
      map.set(c.href, b);
      grid.append(b);
    }
    if (!loaded) {
      loaded = true;
      sessionStorage.removeItem(retryKey);
      if (featured) {
        slides = entries.slice(0, 5);
        feature(
          Math.max(
            0,
            slides.findIndex((s) => s.title.length > 0 && s.title.length < 80),
          ),
        );
        rotation = setInterval(() => {
          if (
            !dialog &&
            !document.hidden &&
            !reduced.matches &&
            deck.scrollTop < 40 &&
            current !== watch
          )
            rotate(1);
        }, 11000);
      }
      if (!dialog && !view.contains(current)) {
        const b =
          map.get(remembered) || (featured && remembered === 'hero' ? watch : grid.firstChild);
        if (b === watch && hero.hidden) hero.hidden = false;
        select(b, false);
        if (b !== grid.firstChild && b !== watch) b.scrollIntoView({ block: 'center' });
      }
    }
  }
  let debounce = 0;
  const timer = setInterval(() => {
    if (!document.hidden && !dialog) sync();
  }, 2200);
  const observer = new MutationObserver((changes) => {
    if (
      !debounce &&
      changes.some(
        (c) =>
          c.target.closest?.('main,nav,.root-scrollable') ||
          (c.addedNodes.length &&
            [...c.addedNodes].some((n) => n.querySelector?.('article,.game-card'))),
      )
    ) {
      debounce = setTimeout(() => {
        debounce = 0;
        sync();
      }, 180);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
  deck.addEventListener(
    'scroll',
    () => {
      if (deck.scrollHeight - deck.scrollTop - deck.clientHeight < innerHeight * 0.6) loadMore();
    },
    { passive: true },
  );
  selectHook = (b) => {
    if (!nav.contains(b)) lastFocus = b;
    if (grid.contains(b) && grid.children.length - [...grid.children].indexOf(b) <= 8) loadMore();
  };
  cleanup = () => {
    observer.disconnect();
    clearInterval(rotation);
    clearInterval(timer);
    clearTimeout(debounce);
  };
  view.rotate = rotate;
  sync();
  function checkLoading() {
    if (loaded) return;
    if (dialog || document.hidden) {
      fallback = setTimeout(checkLoading, 2000);
      return;
    }
    // On cold starts Twitch can stall on an empty skeleton even after load.
    // Never reload a sign-in flow, populated page or the same stalled page twice.
    if (
      featured &&
      location.pathname === livePath &&
      !document.body.innerText.trim() &&
      !document.querySelector('input, form, video, [role=dialog]') &&
      !sessionStorage.getItem(retryKey)
    ) {
      sessionStorage.setItem(retryKey, '1');
      location.reload();
      return;
    }
    siteMode();
  }
  fallback = setTimeout(checkLoading, 12000);
}
function reset() {
  if (!document.body) return;
  if (dialog) closeDialog();
  clearTimeout(fallback);
  cleanup?.();
  cleanup = null;
  selectHook = null;
  player?.dispose();
  player = null;
  current = lastFocus = null;
  nativeTarget?.removeAttribute('data-lt-focus');
  nativeTarget = null;
  nativeMode = false;
  rootEl.classList.remove('lt-site');
  activePath = location.pathname;
  const kind = pageType(activePath);
  layer.replaceChildren();
  if (kind === 'site' || overlaid()) return siteMode();
  if (kind === 'player') {
    const check = () => {
      if (nativeMode || dialog || player) return;
      player = watchMode();
    };
    const timer = setInterval(check, 350);
    cleanup = () => clearInterval(timer);
    fallback = setTimeout(() => {
      if (!player) siteMode();
    }, 14000);
    check();
  } else catalogue(kind);
}
function nativeInput(k) {
  if (k === 'back') {
    if (overlaid()) {
      const button = document.querySelector(
        '[data-a-target=modal-close-button],button[aria-label="Close"]',
      );
      if (button) button.click();
      else settings();
    } else back();
    return;
  }
  if (k === 'menu') return settings();
  const visible = [
    ...(overlaid()?.closest('[role=dialog]') || document).querySelectorAll(
      'a[href],button:not(:disabled),input,[role=button],[contenteditable=true]',
    ),
  ].filter((e) => {
    const b = e.getBoundingClientRect();
    return (
      b.width > 5 &&
      b.height > 5 &&
      b.top < innerHeight &&
      b.bottom > 0 &&
      b.left < innerWidth &&
      b.right > 0 &&
      getComputedStyle(e).visibility === 'visible'
    );
  });
  if (k === 'ok' && visible.includes(nativeTarget)) return nativeTarget.click();
  const target = nearest(visible, nativeTarget, k);
  if (target) {
    nativeTarget?.removeAttribute('data-lt-focus');
    nativeTarget = target;
    target.dataset.ltFocus = '';
    target.focus({ preventScroll: true });
  }
}
function input(k) {
  activity();
  if (dialog) {
    if (k === 'back' || k === 'menu') return closeDialog();
    if (search && k === 'chat') return search.type('delete');
    if (k === 'ok') return current?.click();
    if (['left', 'right', 'up', 'down'].includes(k)) move(k);
    return;
  }
  if (player) return player.input(k);
  if (k === 'menu') return settings();
  if (nativeMode) return nativeInput(k);
  if (k === 'back') return back();
  if (k === 'search') return showSearch();
  if (k === 'ok') return current?.click();
  if (
    k === 'next' ||
    k === 'prev' ||
    (current?.closest('.hero') && ['left', 'right'].includes(k))
  ) {
    return layer.querySelector('.catalog')?.rotate(k === 'prev' || k === 'left' ? -1 : 1);
  }
  if (['left', 'right', 'up', 'down'].includes(k)) move(k);
}

const keys = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Enter: 'ok',
  Escape: 'back',
  Backspace: 'back',
  F10: 'menu',
  MediaPlayPause: 'play',
};
function keydown(e) {
  if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
  let k = keys[e.key];
  if (
    !dialog &&
    (e.target.isContentEditable || e.target.matches?.('input,textarea,select')) &&
    !['F10', 'F11', 'Escape'].includes(e.key)
  )
    return;
  if (nativeMode && !dialog && !['F10', 'F11'].includes(e.key)) return;
  if (e.key === 'F11') {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) send('fullscreen');
    return;
  }
  if (search && (e.key.length === 1 || e.key === 'Backspace')) {
    e.preventDefault();
    e.stopImmediatePropagation();
    search.type(e.key === 'Backspace' ? 'delete' : e.key);
    return;
  }
  if (!dialog && e.key === ' ') k = player ? 'play' : 'ok';
  if (!dialog && e.key === '/') k = 'search';
  if (player && e.key.toLowerCase() === 'c') k = 'chat';
  if (
    !k ||
    (!dialog &&
      !player &&
      !nativeMode &&
      pageType(location.pathname) === 'player' &&
      k !== 'back' &&
      k !== 'menu')
  )
    return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (!e.repeat || ['up', 'down', 'left', 'right'].includes(k)) input(k);
}
const padKeys = {
  0: 'ok',
  1: 'back',
  2: 'chat',
  3: 'search',
  4: 'prev',
  5: 'next',
  8: 'play',
  9: 'menu',
  12: 'up',
  13: 'down',
  14: 'left',
  15: 'right',
};
const held = new Map();
function poll() {
  const pad =
    !document.hidden &&
    document.hasFocus() &&
    Array.from(navigator.getGamepads?.() || []).find((p) => p?.mapping === 'standard');
  if (pad) {
    const [x, y] = pad.axes,
      now = performance.now();
    const stick =
      Math.max(Math.abs(x), Math.abs(y)) < 0.55
        ? ''
        : Math.abs(x) > Math.abs(y)
          ? x > 0
            ? 'right'
            : 'left'
          : y > 0
            ? 'down'
            : 'up';
    for (const [i, k] of Object.entries(padKeys)) {
      if (!pad.buttons[i]?.pressed && stick !== k) {
        held.delete(k);
        continue;
      }
      if ((held.get(k) || 0) > now) continue;
      held.set(
        k,
        ['up', 'down', 'left', 'right', 'prev', 'next'].includes(k)
          ? now + (held.has(k) ? 145 : 370)
          : Infinity,
      );
      input(k);
    }
    requestAnimationFrame(poll);
  } else {
    held.clear();
    setTimeout(poll, 275);
  }
}
let idle = false,
  last = performance.now();
function activity() {
  if (idle) {
    idle = false;
    send('memory:active');
  }
  last = performance.now();
}
function init() {
  rootEl = document.documentElement;
  if (document.querySelector('lounge-twitch')) return;
  document.head.append(nativeStyle);
  document.body.append(host);
  send('memory:active');
  window.addEventListener('keydown', keydown, true);
  for (const event of [
    'pointerdown',
    'wheel',
    'pointermove',
    'playing',
    'visibilitychange',
    'keydown',
  ]) {
    document.addEventListener(event, activity, { passive: true, capture: true });
  }
  shadow.addEventListener('pointermove', (e) => {
    const b = e.target.closest('button');
    if (b && (e.movementX || e.movementY) && (!dialog || dialog.contains(b))) select(b, false);
  });
  shadow.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button');
    if (b) select(b, false);
  });
  shadow.addEventListener('focusin', (e) => {
    const b = e.target.closest('button');
    if (b && b !== current) select(b, false);
  });
  reset();
  poll();
  setInterval(() => {
    if (document.hidden) return;
    if (activePath !== location.pathname) {
      activity();
      reset();
    }
    if (!nativeMode && overlaid()) siteMode();
    if (
      !idle &&
      !player &&
      !nativeMode &&
      performance.now() - last > 8000 &&
      !Array.from(document.querySelectorAll('video')).some((v) => !v.paused && !v.ended)
    ) {
      idle = true;
      send('memory:idle');
    }
  }, 550);
}
if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', init, { once: true });
else init();
