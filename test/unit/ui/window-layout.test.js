'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const
{
  clampBounds
} = require("../../../src/windows/common");

test('window clamps keep every edge inside work area including negative monitor origins', () =>
{
  for (const area of [
    {
      x: 0,
      y: 0,
      width: 1366,
      height: 728
    },
    {
      x: -1920,
      y: -200,
      width: 1920,
      height: 1040
    },
    {
      x: 0,
      y: 0,
      width: 320,
      height: 240
    }, ])
  {
    for (const bounds of [
      {
        x: 9999,
        y: 9999,
        width: 120,
        height: 128
      },
      {
        x: -9999,
        y: -9999,
        width: 360,
        height: 500
      },
      {
        x: 0,
        y: 0,
        width: 4000,
        height: 4000
      }, ])
    {
      const actual = clampBounds(bounds, area);
      assert.ok(actual.x >= area.x && actual.y >= area.y);
      assert.ok(actual.x + actual.width <= area.x + area.width);
      assert.ok(actual.y + actual.height <= area.y + area.height);
    }
  }
});

test('widget dimensions account for provider count, scale, and small displays', () =>
{
  const context = {
    module:
    {
      exports:
      {}
    },
    require(id)
    {
      if (id === 'electron') return {};
      if (id === './common') return require("../../../src/windows/common");
      return require(id);
    },
  };
  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, "../../../src/windows/widget.js"), 'utf8'),
    context,
  );
  for (const count of [1, 2, 8])
    for (const orientation of ['horizontal', 'vertical'])
    {
      const area = {
        width: 640,
        height: 480
      };
      const size = context.module.exports.dimensions(
        {
          appearance:
          {
            widgetScale: 2,
            fontScale: 1.5,
            orientation
          }
        },
        count,
        area,
      );
      assert.ok(size.width <= area.width && size.height <= area.height);
      assert.ok(size.width > 0 && size.height > 0);
    }
});

test('details preserve compact width and orb screen position at every screen corner', () =>
{
  const context = {
    module:
    {
      exports:
      {}
    },
    require(id)
    {
      if (id === 'electron') return {};
      if (id === './common') return require("../../../src/windows/common");
      return require(id);
    },
  };
  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, "../../../src/windows/widget.js"), 'utf8'),
    context,
  );
  const
  {
    popupBounds
  } = context.module.exports;
  const area = {
    x: -1280,
    y: -100,
    width: 1280,
    height: 720
  };
  for (const width of [96, 256, 512])
    for (const bottom of [false, true])
    {
      const base = {
        x: area.x + area.width - width,
        y: bottom ? area.y + area.height - 128 : area.y,
        width,
        height: 128,
      };
      base.x -= 2;
      base.y += bottom ? -2 : 2;
      const plan = popupBounds(base, area, 260);
      assert.equal(plan.width, base.width);
      assert.equal(plan.x, base.x);
      assert.ok(plan.y >= area.y + 2);
      assert.ok(plan.y + plan.height <= area.y + area.height - 2);
      assert.equal(
        bottom ? plan.y + plan.height + 2 : base.y + base.height + 2,
        bottom ? base.y : plan.y,
      );
    }
});

test('dragging detaches an anchor only after actual movement and preserves lock', async () =>
{
  const
  {
    EventEmitter
  } = require('node:events');
  const
  {
    DEFAULTS
  } = require("../../../src/settings");
  const copy = (value) => JSON.parse(JSON.stringify(value));
  const area = {
    x: 0,
    y: 0,
    width: 1280,
    height: 720
  };
  const screen = new EventEmitter();
  screen.getPrimaryDisplay = () => (
  {
    workArea: area
  });
  screen.getDisplayMatching = () => (
  {
    workArea: area
  });
  screen.getDisplayNearestPoint = () => (
  {
    workArea: area
  });
  screen.getCursorScreenPoint = () => (
  {
    x: 640,
    y: 360
  });
  class Window extends EventEmitter
  {
    constructor(options)
    {
      super();
      this.bounds = {
        x: 40,
        y: 40,
        ...options
      };
      this.visible = true;
      this.boundsChanges = 0;
      this.messages = [];
      this.webContents = {
        id: Math.random(),
        send: (channel, value) => this.messages.push(
        {
          channel,
          value
        }),
      };
    }
    setAlwaysOnTop()
    {}
    setIgnoreMouseEvents()
    {}
    loadURL()
    {}
    show()
    {
      this.visible = true;
    }
    hide()
    {
      this.visible = false;
    }
    isVisible()
    {
      return this.visible;
    }
    isDestroyed()
    {
      return !!this.destroyed;
    }
    destroy()
    {
      this.destroyed = true;
      this.emit('closed');
    }
    showInactive()
    {
      this.visible = true;
    }
    getBounds()
    {
      return this.bounds;
    }
    getPosition()
    {
      return [this.bounds.x, this.bounds.y];
    }
    setBounds(bounds)
    {
      this.boundsChanges++;
      this.bounds = {
        ...this.bounds,
        ...bounds
      };
    }
  }
  let current = copy(DEFAULTS);
  current.behavior.anchor = 'top-left';
  const callbacks = [];
  const store = {
    get: () => copy(current),
    set(value)
    {
      current = copy(value);
      callbacks.forEach((fn) => fn(copy(current)));
    },
    onChanged(fn)
    {
      callbacks.push(fn);
    },
  };
  const context = {
    module:
    {
      exports:
      {}
    },
    __dirname: path.join(__dirname, "../../../src/windows"),
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    require(id)
    {
      if (id === 'electron') return {
        BrowserWindow: Window,
        screen
      };
      if (id === './common')
        return {
          clampBounds,
          secureWebPreferences: () => (
          {}),
          harden: (win) => win,
        };
      if (id === 'node:fs')
        return {
          readFileSync()
          {
            throw Error('No saved position');
          },
          writeFileSync()
          {},
        };
      return require(id);
    },
  };
  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, "../../../src/windows/widget.js"), 'utf8'),
    context,
  );
  const widget = context.module.exports.createWidget(
  {
    port: 0,
    settingsStore: store,
    userData: '.local/test-layout',
  });
  widget.dragStart(10, 10);
  widget.dragMove(11, 11);
  assert.equal(current.behavior.anchor, 'top-left');
  widget.dragMove(200, 200);
  widget.dragEnd();
  assert.equal(current.behavior.anchor, 'none');
  const moved = {
    ...widget.win.getBounds()
  };
  callbacks.forEach((fn) => fn(copy(current)));
  assert.equal(widget.win.getBounds().x, moved.x);
  current.behavior.anchor = 'top-left';
  current.behavior.lockPosition = true;
  widget.dragStart(10, 10);
  widget.dragMove(300, 300);
  assert.equal(current.behavior.anchor, 'top-left');
  current.behavior.lockPosition = false;
  current.behavior.anchor = 'none';
  widget.setProviderCount(1);
  const changes = widget.win.boundsChanges;
  for (let index = 0; index < 10; index++) widget.setProviderCount(1);
  assert.equal(widget.win.boundsChanges, changes);
  widget.hide();
  await new Promise((resolve) => setTimeout(resolve, 240));
  assert.equal(widget.win.isVisible(), false);
  widget.show();
  widget.show();
  assert.equal(widget.win.isVisible(), true);
  widget.recover();
  assert.equal(widget.win.isVisible(), true);
  assert.equal(current.behavior.clickThrough, false);
  assert.equal(current.behavior.anchor, 'none');
  const compact = {
    ...widget.win.getBounds()
  };
  widget.hover(true, 240);
  // Hover creates another window; the original never resizes, even for one frame.
  assert.deepEqual(widget.win.getBounds(), compact);
  const popup = widget.detailsWin;
  assert.ok(popup);
  widget.detailsReady(-1);
  assert.equal(popup.messages.length, 0);
  widget.detailsReady(popup.webContents.id);
  assert.equal(popup.messages.at(-1).channel, 'widget:visibility');
  assert.deepEqual(widget.win.getBounds(), compact);
  widget.closeDetails(true);
  assert.equal(widget.detailsWin, null);
  assert.deepEqual(widget.win.getBounds(), compact);
  widget.win.destroy();
});

test('light theme keeps a white logo readable and compact scales remain available', () =>
{
  const
  {
    readableColor
  } = require("../../../src/ui/shared/usage-state");
  const
  {
    validateSettings
  } = require("../../../src/settings");
  assert.notEqual(readableColor('#ffffff', true), '#ffffff');
  assert.equal(readableColor('#ffffff', false), '#ffffff');
  assert.equal(
    validateSettings(
    {
      appearance:
      {
        widgetScale: 0.75,
        fontScale: 0.75
      }
    })
    .appearance.widgetScale,
    0.75,
  );
  assert.equal(
    validateSettings(
    {
      appearance:
      {
        widgetScale: 0.75,
        fontScale: 0.75
      }
    })
    .appearance.fontScale,
    0.75,
  );
});

test('observed fractional quota remains visible and shares the same threshold color', () =>
{
  const
  {
    percentage,
    providerColor,
    statusText,
  } = require("../../../src/ui/shared/usage-state");
  const
  {
    DEFAULTS
  } = require("../../../src/settings");
  const provider = {
    id: 'antigravity',
    metric:
    {
      status: 'ok',
      remaining: 99.8435318
    },
  };
  assert.equal(percentage(provider), '99.8%');
  assert.equal(
    providerColor(provider, DEFAULTS),
    DEFAULTS.appearance.providerColors.antigravity,
  );
  provider.metric.remaining = 10;
  assert.equal(
    providerColor(provider, DEFAULTS),
    DEFAULTS.appearance.colors.critical,
  );
  assert.equal(statusText(
  {
    status: 'noauth',
    stale: true
  }), 'Not connected');
});

test('Spanish window labels distinguish weekly quota from an unreported five-hour window', () =>
{
  const
  {
    windowLabel,
    statusText
  } = require("../../../src/ui/shared/usage-state");
  assert.equal(windowLabel('week', 'es'), 'Semanal');
  assert.equal(windowLabel('5 h', 'es'), '5 h');
  assert.equal(windowLabel('fiveHour', 'es'), '5 h');
  assert.equal(windowLabel('weekly', 'es'), 'Semanal');
  assert.equal(
    statusText(
      {
        status: 'ok',
        metric:
        {
          status: 'nodata',
          label: '5 h'
        },
        weekly:
        {
          status: 'ok',
          remaining: 98
        },
      },
      'es',
    ),
    'Ventana de 5 h no informada',
  );
  assert.equal(
    statusText(
    {
      status: 'missing-cli'
    }, 'es'),
    'Falta instalar el CLI',
  );
});
