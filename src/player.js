// Live chat is opt-out. Replay chat has its own availability and stays manual.
function sideChat(vod, render) {
  const key = 'lounge-twitch:live-chat';
  let wanted = !vod;
  try {
    if (!vod) wanted = localStorage.getItem(key) !== 'hidden';
  } catch {
    // The current player remains usable if browser storage is disabled.
  }
  let visible = false;
  let requestedColumn;
  function sync() {
    const column = wanted && document.querySelector('.right-column');
    const collapsed = column && column.classList.contains('right-column--collapsed');
    if (collapsed && column !== requestedColumn) {
      const expand = document.querySelector('[data-a-target=right-column__toggle-collapse-btn]');
      if (expand) {
        requestedColumn = column;
        expand.click();
      }
    }
    // Reserve space only after Twitch has mounted and expanded the panel.
    const next = !!column && !column.classList.contains('right-column--collapsed');
    if (!column || next) requestedColumn = undefined;
    if (next !== visible) {
      visible = next;
      render(visible);
    }
  }
  function set(open) {
    wanted = open;
    requestedColumn = undefined;
    try {
      if (!vod) localStorage.setItem(key, open ? 'shown' : 'hidden');
    } catch {
      // Keep the in-memory choice for the rest of this stream.
    }
    sync();
  }
  return { sync, toggle: () => set(!visible), hide: () => set(false) };
}

function watchMode() {
  const holder = document.querySelector('[data-a-target=video-player]');
  const video = holder?.querySelector('video');
  if (!holder || !video || (!video.videoWidth && video.readyState < 2)) return;
  clearTimeout(fallback);
  let chat = false,
    timer,
    hidden = false,
    lastTitle,
    tick,
    focusKey = 'toggle';
  const native = (target) => holder.querySelector('[data-a-target="' + target + '"]');
  const tools = make('div', 'transport');
  const frame = make('section', 'watch');
  const header = make('div', 'watchTitle');
  const name = make('strong'),
    subject = make('div', 'watchSubject');
  const meta = make('div', 'watchMeta');
  const timeline = make('div', 'timeline'),
    elapsed = make('span'),
    track = make('div', 'track');
  const played = make('div', 'played'),
    duration = make('span');
  const caption = make('div', 'actionName');
  track.append(played);
  timeline.append(elapsed, track, duration);
  const label = make('div', 'liveTag', 'LIVE');
  const top = make('div', 'watchName');
  top.append(label, name);
  header.append(top, subject, meta);
  frame.append(header, timeline, tools, caption);
  layer.replaceChildren(frame);
  const time = (value) => {
    const t = Math.max(0, Math.floor(value || 0));
    return [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60]
      .slice(t < 3600 ? 1 : 0)
      .map((p, i) => (i ? String(p).padStart(2, '0') : String(p)))
      .join(':');
  };
  const vod = location.pathname.startsWith('/videos/');
  const getVideo = () => holder.querySelector('video');
  function toggle() {
    const button = native('player-play-pause-button');
    if (button) button.click();
    else if (getVideo()?.paused)
      getVideo()
        .play()
        .catch(() => siteMode());
    else getVideo()?.pause();
  }
  function mute() {
    const button = native('player-mute-unmute-button');
    if (button) button.click();
    else if (getVideo()) getVideo().muted = !getVideo().muted;
  }
  function seek(n) {
    const v = getVideo();
    if (vod && Number.isFinite(v?.duration))
      v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + n));
  }
  function volume(n) {
    const v = getVideo();
    if (!v) return;
    if (v.muted && n > 0) v.muted = false;
    v.volume = Math.max(0, Math.min(1, v.volume + n));
    refresh();
  }
  const panel = sideChat(vod, (visible) => {
    chat = visible;
    rootEl.classList.toggle('lt-chat', chat);
    frame.classList.toggle('withChat', chat);
    refresh();
  });
  function onChatCollapse(event) {
    if (chat && event.target.closest?.('[data-a-target=right-column__toggle-collapse-btn]'))
      panel.hide();
  }
  document.addEventListener('click', onChatCollapse, true);
  const controls = {};
  function add(id, title, icon, handler) {
    const b = button(
      title,
      () => {
        handler();
        show();
      },
      'transportButton',
      icon,
    );
    b.dataset.key = id;
    controls[id] = b;
    tools.append(b);
  }
  add('back', 'Back', 'back', back);
  if (vod) add('prev', 'Back 10 seconds', 'rewind', () => seek(-10));
  add('toggle', 'Pause', 'pause', toggle);
  if (vod) add('next', 'Forward 10 seconds', 'forward', () => seek(10));
  add('mute', 'Mute', 'volume', mute);
  add('less', 'Volume down', 'minus', () => volume(-0.1));
  add('more', 'Volume up', 'plus', () => volume(0.1));
  add('chat', 'Show chat', 'chat', panel.toggle);
  add('web', 'Twitch controls', 'sliders', siteMode);
  add('settings', 'Lounge settings', 'settings', settings);
  function setIcon(b, icon, title) {
    if (b.getAttribute('aria-label') === title) return;
    b.replaceChildren(svg(icon));
    b.setAttribute('aria-label', title);
  }
  function refresh() {
    const v = getVideo();
    if (!v || !holder.isConnected) return;
    const title = textOf(
      document.querySelector('[data-a-target=stream-title],[data-test-selector=stream-title]'),
    );
    if (title !== lastTitle || !name.textContent) {
      lastTitle = title;
      name.textContent =
        textOf(document.querySelector('main h1')) ||
        (vod ? 'Past broadcast' : location.pathname.slice(1));
      subject.textContent = title;
    }
    const count = textOf(
      document.querySelector(
        '[data-a-target=animated-channel-viewers-count],[data-test-selector=animated-channel-viewers-count]',
      ),
    );
    meta.textContent = [
      textOf(document.querySelector('[data-a-target=stream-game-link]')),
      count && (/view/i.test(count) ? count : count + ' viewers'),
    ]
      .filter(Boolean)
      .join('   •   ');
    label.hidden = vod;
    timeline.hidden = !vod;
    if (vod && Number.isFinite(v.duration)) {
      played.style.width = (100 * v.currentTime) / v.duration + '%';
      elapsed.textContent = time(v.currentTime);
      duration.textContent = time(v.duration);
    }
    setIcon(controls.toggle, v.paused ? 'play' : 'pause', v.paused ? 'Play' : 'Pause');
    const silent = v.muted || !v.volume;
    setIcon(controls.mute, silent ? 'muted' : 'volume', silent ? 'Unmute' : 'Mute');
    setIcon(controls.chat, 'chat', chat ? 'Hide chat' : 'Show chat');
    if (tools.contains(current)) focusKey = current.dataset.key;
    caption.textContent =
      controls[focusKey].getAttribute('aria-label') +
      (['more', 'less', 'mute'].includes(focusKey)
        ? '  ·  ' + Math.round(v.volume * 100) + '%'
        : '');
  }
  function hide() {
    if (dialog) return;
    hidden = true;
    frame.classList.add('asleep');
  }
  function show() {
    if (dialog || nativeMode) return;
    clearTimeout(timer);
    if (hidden || !tools.contains(current)) select(controls.toggle);
    hidden = false;
    frame.classList.remove('asleep');
    refresh();
    if (!getVideo()?.paused) timer = setTimeout(hide, 3700);
  }
  const controller = {
    frame,
    show,
    refresh,
    hidden: () => hidden,
    input(k) {
      if (k === 'back') {
        if (!hidden) hide();
        else back();
        return;
      }
      if (k === 'menu') return settings();
      if (k === 'chat') {
        panel.toggle();
        show();
        return;
      }
      if (k === 'play') {
        toggle();
        show();
        return;
      }
      if (k === 'prev' || k === 'next') {
        if (vod) seek(k === 'prev' ? -10 : 10);
        else volume(k === 'prev' ? -0.1 : 0.1);
        show();
        return;
      }
      if (hidden) {
        show();
        return;
      }
      if (k === 'ok') current?.click();
      else if (k === 'up' || k === 'down') volume(k === 'up' ? 0.1 : -0.1);
      else if (k === 'left' || k === 'right') move(k, tools);
      show();
    },
    dispose() {
      document.removeEventListener('click', onChatCollapse, true);
      clearInterval(tick);
      clearTimeout(timer);
      rootEl.classList.remove('lt-watch', 'lt-chat');
      frame.remove();
    },
  };
  frame.addEventListener('click', (e) => {
    if (!e.target.closest('button')) hidden ? show() : hide();
  });
  frame.addEventListener('pointermove', (e) => {
    if (e.movementX || e.movementY) show();
  });
  track.addEventListener('click', (e) => {
    e.stopPropagation();
    const v = getVideo(),
      r = track.getBoundingClientRect();
    if (v && Number.isFinite(v.duration))
      v.currentTime = ((e.clientX - r.left) / r.width) * v.duration;
    show();
  });
  rootEl.classList.add('lt-watch');
  panel.sync();
  select(controls.toggle);
  show();
  tick = setInterval(() => {
    if (!holder.isConnected || !getVideo()) {
      reset();
      return;
    }
    panel.sync();
    if (!hidden && !document.hidden) refresh();
  }, 950);
  return controller;
}
