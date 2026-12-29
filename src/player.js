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
    tick,
    hidden = false;
  const vod = location.pathname.startsWith('/videos/');
  const native = (target) => holder.querySelector('[data-a-target="' + target + '"]');
  const frame = make('section', 'watch');
  const info = make('div', vod ? 'streamInfo replay' : 'streamInfo');
  const name = make('strong'),
    subject = make('div'),
    meta = make('div', 'watchMeta');
  const hint = make('div', 'channelHint');
  info.append(name, subject, meta, hint);
  const avatar = image('', 'streamAvatar');
  const label = make('div', 'liveTag', 'LIVE');
  label.hidden = vod;
  const timeline = make('div', 'timeline'),
    elapsed = make('span'),
    track = make('div', 'track');
  const played = make('div', 'played'),
    duration = make('span');
  track.append(played);
  played.append(elapsed);
  timeline.append(track, duration);
  timeline.hidden = !vod;
  const tools = make('div', 'transport');
  const toast = make('div', 'playerNotice');
  toast.hidden = true;
  frame.append(info, timeline, tools, toast);
  layer.replaceChildren(frame);
  const time = (value) => {
    const t = Math.max(0, Math.floor(value || 0));
    return [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60]
      .slice(t < 3600 ? 1 : 0)
      .map((p, i) => (i ? String(p).padStart(2, '0') : String(p)))
      .join(':');
  };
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
    notice('Volume ' + Math.round(v.volume * 100) + '%');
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
  function add(id, title, icon, handler, parent = frame, withText = false) {
    const b = button(
      title,
      () => {
        handler();
        show();
      },
      'tvControl ' + id,
      icon,
      withText,
    );
    b.dataset.key = id;
    controls[id] = b;
    parent.append(b);
    return b;
  }
  const channelImage = () =>
    document.querySelector(
      'main img[src*="profile_image"], main img[src*="user_pictures"],main .tw-avatar img',
    );
  function profile() {
    const link = localPath(channelImage()?.closest('a')) || (!vod && location.pathname);
    if (link && /^\/[\w]+\/?$/.test(link)) navigate(link.replace(/\/$/, '') + '/videos');
    else siteMode();
  }
  const followTarget = () =>
    document.querySelector('[data-a-target="follow-button"],[data-a-target="unfollow-button"]');
  function follow() {
    if (document.querySelector('[data-a-target=login-button]')) return signIn();
    const target = followTarget();
    if (!target) return siteMode();
    target.click();
  }
  const goBack = add('goBack', 'Go Back', 'left', back, frame, true);
  const channel = add('channel', 'Channel profile', null, profile);
  channel.replaceChildren(avatar, label);
  const followButton = add('follow', 'Follow', 'heart', follow, frame, true);
  const more = add('more', 'More', 'dots', showMore, tools);
  const quality = add('quality', 'Video quality', 'settings', showQuality, tools);
  const sidebar = add('sidebar', 'Show chat', 'sidebar', panel.toggle, tools);
  sidebar.hidden = vod;
  const join = add(
    'join',
    'Join the conversation',
    'mobile',
    () => {
      if (document.querySelector('[data-a-target=login-button]')) return signIn();
      siteMode();
      document.querySelector('[data-a-target=chat-input-text]')?.focus();
    },
    frame,
    true,
  );
  join.hidden = true;
  const playback = add('playback', 'Pause', 'pause', toggle);
  const popup = make('div', 'popup');
  popup.hidden = true;
  frame.append(popup);
  let anchor, qualityTimer, toastTimer;
  const nativeMenu = () => document.querySelector('[data-a-target=player-settings-menu]');
  function closePopup(restore = true) {
    clearTimeout(qualityTimer);
    if (anchor === quality && nativeMenu()) native('player-settings-button')?.click();
    popup.hidden = true;
    popup.replaceChildren();
    const previous = anchor;
    anchor = null;
    if (restore && previous) select(previous);
  }
  function openPopup(control) {
    clearTimeout(timer);
    anchor = control;
    popup.hidden = false;
    popup.classList.toggle('resolutions', control === quality);
  }
  function choice(title, action, icon, stay = false) {
    const b = button(
      title,
      () => {
        if (!stay) closePopup();
        action();
        show();
      },
      'choice',
      icon,
      true,
    );
    popup.append(b);
    return b;
  }
  function showMore() {
    openPopup(more);
    const v = getVideo();
    const first = choice(v.paused ? 'Play' : 'Pause', toggle, v.paused ? 'play' : 'pause');
    if (vod) {
      choice('Back 10 seconds', () => seek(-10), 'rewind');
      choice('Forward 10 seconds', () => seek(10), 'forward');
      choice(chat ? 'Hide replay chat' : 'Show replay chat', panel.toggle, 'sidebar');
    }
    choice(v.muted ? 'Unmute' : 'Mute', mute, v.muted ? 'muted' : 'volume');
    choice('Volume up', () => volume(0.1), 'plus', true);
    choice('Volume down', () => volume(-0.1), 'minus', true);
    choice('Twitch controls', siteMode, 'sliders');
    choice('Lounge settings', settings, 'settings');
    select(first);
  }
  function showQuality() {
    openPopup(quality);
    // Let Twitch supply the actual renditions available for this broadcast.
    const settingsButton = native('player-settings-button');
    if (!nativeMenu()) settingsButton?.click();
    popup.textContent = 'Loading…';
    let entered = false,
      attempts = 0;
    function read() {
      if (anchor !== quality) return;
      const menu = nativeMenu();
      const options = menu?.querySelectorAll(
        '[data-a-target=player-settings-submenu-quality-option]',
      );
      if (options?.length) {
        popup.replaceChildren();
        let selected;
        for (const option of options) {
          const radio = option.querySelector('input');
          const b = choice(
            textOf(option).replace(/\s*\(Source\)$/i, ''),
            () => {
              if (radio?.isConnected) radio.click();
              closePopup();
            },
            null,
            true,
          );
          if (radio?.checked) selected = b;
        }
        select(selected || popup.firstElementChild);
        return;
      }
      const item = menu?.querySelector('[data-a-target=player-settings-menu-item-quality]');
      if (item && !entered) {
        entered = true;
        item.click();
      }
      if (++attempts < 20) qualityTimer = setTimeout(read, 90);
      else {
        popup.replaceChildren();
        select(choice('Twitch controls', siteMode, 'sliders'));
      }
    }
    read();
  }
  function notice(text) {
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast.hidden = true), 1550);
  }
  function refresh() {
    const v = getVideo();
    if (!v || !holder.isConnected) return;
    const pic = channelImage();
    if (pic?.src && avatar.src !== pic.src) {
      avatar.hidden = false;
      avatar.src = pic.src;
    }
    const streamer =
      textOf(document.querySelector('main h1')) ||
      pic?.alt ||
      (!vod ? location.pathname.slice(1) : 'Past broadcast');
    if (name.textContent !== streamer) {
      name.textContent = streamer;
      hint.textContent = 'Go to ' + streamer + "'s profile…";
    }
    const title = vod
      ? document.title.replace(/ - Twitch$/, '')
      : textOf(
          document.querySelector(
            '[data-a-target=stream-title],[data-test-selector=stream-title],main h2',
          ),
        );
    if (subject.textContent !== title) subject.textContent = title;
    const replayGame = vod && document.querySelector('[data-a-target=video-info-game-boxart-link]');
    const count = vod
      ? textOf(replayGame?.parentElement?.lastElementChild)
      : textOf(
          document.querySelector(
            '[data-a-target=animated-channel-viewers-count],[data-test-selector=animated-channel-viewers-count]',
          ),
        );
    const category = textOf(
      document.querySelector(
        '[data-a-target=stream-game-link],main a[href^="/directory/category/"]',
      ),
    );
    const stamp = textOf(
      vod
        ? document.querySelector('.timestamp-metadata__bar')?.parentElement
        : document.querySelector('.live-time [aria-hidden=true]'),
    );
    const details = [category, stamp].filter(Boolean);
    const viewers = vod
      ? count !== category
        ? count
        : ''
      : count && (/view/i.test(count) ? count : count + ' viewers');
    const summary = [...details, viewers].filter(Boolean).join(' | ');
    if (meta.textContent !== summary) {
      meta.textContent = details.join(' | ');
      if (viewers) meta.append(details.length ? ' | ' : '', make('span', 'audience', viewers));
    }
    if (vod && Number.isFinite(v.duration) && v.duration > 0) {
      played.style.width = (100 * v.currentTime) / v.duration + '%';
      elapsed.textContent = time(v.currentTime);
      duration.textContent = time(v.duration);
    }
    const following = followTarget()?.dataset.aTarget === 'unfollow-button';
    followButton.classList.toggle('following', following);
    const followText = following ? 'Following' : 'Follow';
    if (followButton.textContent !== followText) {
      followButton.lastChild.textContent = followText;
      followButton.setAttribute('aria-label', following ? 'Unfollow' : followText);
    }
    const action = v.paused ? 'Play' : 'Pause';
    if (playback.getAttribute('aria-label') !== action) {
      playback.setAttribute('aria-label', action);
      playback.replaceChildren(svg(v.paused ? 'play' : 'pause'));
    }
    playback.classList.toggle('paused', v.paused);
    sidebar.setAttribute('aria-label', chat ? 'Hide chat' : 'Show chat');
    join.hidden = !chat;
    if (!chat && current === join) select(vod ? quality : sidebar);
    info.classList.toggle('profileHint', current === channel);
  }
  function hide() {
    if (dialog || anchor) return;
    hidden = true;
    frame.classList.add('asleep');
  }
  function show() {
    if (dialog || nativeMode) return;
    clearTimeout(timer);
    if (hidden || !frame.contains(current)) select(playback);
    hidden = false;
    frame.classList.remove('asleep');
    refresh();
    if (!getVideo()?.paused && !anchor) timer = setTimeout(hide, 4500);
  }
  function direction(k) {
    if (anchor) {
      if (k === 'up' || k === 'down') move(k, popup);
      else closePopup();
      return;
    }
    if (vod && current === playback && (k === 'left' || k === 'right')) {
      seek(k === 'left' ? -10 : 10);
      return;
    }
    const path = {
      playback: { up: goBack, left: channel, right: followButton, down: more },
      goBack: { down: vod ? playback : channel, right: followButton },
      channel: { up: vod ? playback : goBack, right: followButton, down: more },
      follow: { left: channel, up: vod ? playback : goBack, down: more, right: chat ? join : null },
      more: { left: channel, right: quality, up: followButton },
      quality: { left: more, right: vod ? (chat ? join : null) : sidebar, up: followButton },
      sidebar: { left: quality, right: chat ? join : null, up: followButton },
      join: { left: vod ? quality : sidebar, up: followButton },
    };
    select(path[current?.dataset.key]?.[k]);
  }
  const controller = {
    frame,
    show,
    refresh,
    hidden: () => hidden,
    input(k) {
      if (k === 'back') {
        if (anchor) {
          closePopup();
          show();
        } else if (!hidden) hide();
        else back();
        return;
      }
      if (k === 'menu') {
        if (anchor) closePopup();
        return settings();
      }
      if (k === 'chat' || k === 'play') {
        if (anchor) closePopup();
        if (k === 'chat') panel.toggle();
        else toggle();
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
        if (k === 'ok') return;
      }
      if (k === 'ok') {
        if (!anchor || popup.contains(current)) current?.click();
      } else direction(k);
      show();
    },
    dispose() {
      closePopup(false);
      clearTimeout(toastTimer);
      document.removeEventListener('click', onChatCollapse, true);
      clearInterval(tick);
      clearTimeout(timer);
      rootEl.classList.remove('lt-watch', 'lt-chat');
      frame.remove();
    },
  };
  frame.addEventListener('click', (e) => {
    if (e.target.closest('button,.popup')) return;
    if (anchor) {
      closePopup();
      show();
    } else hidden ? show() : hide();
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
  select(playback);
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
