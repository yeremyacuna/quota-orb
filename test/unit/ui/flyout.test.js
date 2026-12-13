'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const
{
  EventEmitter
} = require('node:events');
const
{
  clampBounds
} = require("../../../src/windows/common");

test('flyout respects two seconds outside, ignores focus changes, and cancels its fade on reopen',
  async () =>
  {
    let clock = 1,
      cursor = {
        x: 0,
        y: 0
      },
      nextId = 0;
    const intervals = new Map(),
      timeouts = new Map();
    const area = {
      x: 0,
      y: 0,
      width: 1280,
      height: 720
    };
    class Window extends EventEmitter
    {
      constructor(options)
      {
        super();
        this.bounds = {
          x: 0,
          y: 0,
          ...options
        };
        this.messages = [];
        this.webContents = {
          send: (channel) => this.messages.push(channel)
        };
      }
      loadURL()
      {
        return Promise.resolve();
      }
      isDestroyed()
      {
        return !!this.destroyed;
      }
      getBounds()
      {
        return this.bounds;
      }
      setBounds(bounds)
      {
        this.bounds = bounds;
      }
      show()
      {}
      focus()
      {}
      close()
      {
        this.destroyed = true;
        this.emit('closed');
      }
    }
    const context = {
      module:
      {
        exports:
        {}
      },
      Date:
      {
        now: () => clock
      },
      setInterval: (fn) =>
      {
        intervals.set(++nextId, fn);
        return nextId;
      },
      clearInterval: (id) => intervals.delete(id),
      setTimeout: (fn) =>
      {
        timeouts.set(++nextId, fn);
        return nextId;
      },
      clearTimeout: (id) => timeouts.delete(id),
      require: (id) =>
        id === 'electron' ?
        {
          BrowserWindow: Window,
          screen:
          {
            getDisplayNearestPoint: () => (
            {
              workArea: area
            }),
            getDisplayMatching: () => (
            {
              workArea: area
            }),
            getCursorScreenPoint: () => cursor,
          },
        } :
        {
          clampBounds,
          harden: (win) => win,
          secureWebPreferences: () => (
          {}),
        },
    };
    vm.runInNewContext(
      fs.readFileSync(path.join(__dirname, "../../../src/windows/flyout.js"), 'utf8'),
      context,
    );
    const flyout = context.module.exports.createFlyout(0);
    const tray = {
      x: 1270,
      y: 718,
      width: 8,
      height: 2
    };
    await flyout.showNear(tray);
    const win = flyout.win;
    const bounds = win.getBounds();
    assert.ok(
      bounds.x >= 2 &&
      bounds.y >= 2 &&
      bounds.x + bounds.width <= 1278 &&
      bounds.y + bounds.height <= 718,
    );
    const bottom = bounds.y + bounds.height;
    assert.equal(bounds.width, 320);
    flyout.fitHeight(620);
    assert.equal(win.getBounds().y + win.getBounds().height, bottom);
    flyout.fitHeight(260);
    assert.equal(win.getBounds().y + win.getBounds().height, bottom);
    cursor = {
      x: win.getBounds().x + 1,
      y: win.getBounds().y + 1
    };
    clock += 2000;
    for (const tick of intervals.values()) tick();
    assert.equal(timeouts.size, 0);
    cursor = {
      x: -100,
      y: -100
    };
    for (const tick of intervals.values()) tick();
    clock += 1999;
    for (const tick of intervals.values()) tick();
    assert.equal(timeouts.size, 0);
    clock += 2;
    for (const tick of [...intervals.values()]) tick();
    assert.equal(timeouts.size, 1);
    assert.equal(win.messages.at(-1), 'flyout:closing');
    await flyout.showNear(tray);
    assert.equal(timeouts.size, 0);
    assert.ok(win.messages.includes('flyout:opened'));
    win.emit('blur');
    assert.equal(timeouts.size, 0);
    flyout.keepOpen();
    for (const tick of intervals.values()) tick();
    clock += 1999;
    for (const tick of intervals.values()) tick();
    assert.equal(timeouts.size, 0);
    clock += 2;
    for (const tick of [...intervals.values()]) tick();
    assert.equal(timeouts.size, 1);
    for (const close of [...timeouts.values()]) close();
    assert.equal(flyout.win, null);
    assert.equal(intervals.size, 0);
  });
