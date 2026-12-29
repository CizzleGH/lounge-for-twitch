const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const source = readFileSync(join(__dirname, '../src/player.js'), 'utf8');

function fixture(storage = new Map()) {
  const frames = [];
  const state = { mounted: true, collapsed: false, clicks: 0 };
  const column = { classList: { contains: () => state.collapsed } };
  const context = {
    localStorage: {
      getItem: (key) => storage.get(key),
      setItem: (key, value) => storage.set(key, value),
    },
    document: {
      querySelector(selector) {
        if (selector === '.right-column') return state.mounted ? column : null;
        if (selector.includes('toggle-collapse')) return { click: () => state.clicks++ };
        throw new Error(selector);
      },
    },
  };
  vm.runInNewContext(source, context);
  function start(vod = false) {
    const panel = context.sideChat(vod, (visible) => frames.push(visible));
    panel.sync();
    return panel;
  }
  return { state, frames, start };
}

test('live chat opens by default, remembers hiding across launches, and can be restored', () => {
  const storage = new Map();
  const first = fixture(storage);
  first.start().toggle();
  assert.deepEqual(first.frames, [true, false]);
  const second = fixture(storage);
  const panel = second.start();
  assert.deepEqual(second.frames, []);
  panel.toggle();
  assert.deepEqual(second.frames, [true]);
  const third = fixture(storage);
  third.start();
  assert.deepEqual(third.frames, [true]);
});

test('replay chat does not change live chat preferences', () => {
  const { frames, start } = fixture();
  const replay = start(true);
  assert.deepEqual(frames, []);
  replay.toggle();
  replay.hide();
  start();
  assert.deepEqual(frames, [true, false, true]);
});

test('no empty sidebar or repeated clicks while waiting for Twitch to expand chat', () => {
  const { state, frames, start } = fixture();
  state.mounted = false;
  const panel = start();
  state.mounted = true;
  state.collapsed = true;
  panel.sync();
  panel.sync();
  assert.deepEqual(frames, []);
  assert.equal(state.clicks, 1);
  state.collapsed = false;
  panel.sync();
  state.mounted = false;
  panel.sync();
  state.mounted = true;
  panel.sync();
  assert.deepEqual(frames, [true, false, true]);
});

test('chat is still usable with browser storage unavailable', () => {
  const { frames, start } = fixture(null);
  const panel = start();
  panel.toggle();
  panel.toggle();
  assert.deepEqual(frames, [true, false, true]);
});
