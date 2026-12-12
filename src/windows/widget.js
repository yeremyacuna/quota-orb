'use strict';
const fs = require('node:fs');
const path = require('node:path');
const
{
  BrowserWindow,
  screen
} = require('electron');
const
{
  secureWebPreferences,
  harden,
  clampBounds
} = require('./common');

// Calculate enough space for every provider, even at large text/scale settings.
function dimensions(
  settings,
  providerCount = 2,
  area = {
    width: 1920,
    height: 1080
  },
)
{
  const scale = settings.appearance.widgetScale;
  const textExtra = Math.max(0, settings.appearance.fontScale - 1);
  const cardWidth = (128 + textExtra * 80) * scale;
  const columns =
    settings.appearance.orientation === 'vertical' ?
    1 :
    Math.max(
      1,
      Math.min(providerCount, Math.floor((area.width - 24) / cardWidth)),
    );
  const rows = Math.ceil(providerCount / columns);
  return {
    width: Math.min(area.width - 16, Math.round(columns * cardWidth)),
    height: Math.min(
      area.height - 16,
      Math.round((rows * (112 + textExtra * 50) + 24) * scale),
    ),
  };
}

const EDGE_GAP = 2; // Approximately 0.5 mm at the standard 96-DPI logical scale.
function visiblePosition(pos, size)
{
  if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y)) return null;
  const bounds = {
    ...pos,
    ...size
  };
  return clampBounds(
    bounds,
    screen.getDisplayMatching(bounds).workArea,
    EDGE_GAP,
  );
}

function popupBounds(base, area, requestedHeight)
{
  const above = Math.max(0, base.y - area.y - EDGE_GAP * 2);
  const below = Math.max(
    0,
    area.y + area.height - base.y - base.height - EDGE_GAP * 2,
  );
  const upward = below < requestedHeight && above > below;
  const height = Math.min(
    requestedHeight,
    Math.max(80, upward ? above : below),
  );
  const desired = {
    x: base.x,
    y: upward ? base.y - height - EDGE_GAP : base.y + base.height + EDGE_GAP,
    width: base.width,
    height,
  };
  return clampBounds(desired, area, EDGE_GAP);
}

function createWidget(
{
  port,
  settingsStore,
  userData
})
{
  const posFile = path.join(userData, 'window-position.json');
  const initial = settingsStore.get();
  let providerCount = 2;
  const size = dimensions(
    initial,
    providerCount,
    screen.getPrimaryDisplay().workArea,
  );
  let saved = null;
  try
  {
    saved = visiblePosition(JSON.parse(fs.readFileSync(posFile, 'utf8')), size);
  }
  catch
  {}
  const win = harden(
    new BrowserWindow(
    {
      ...size,
      ...(saved ||
      {}),
      useContentSize: true,
      frame: false,
      transparent: true,
      backgroundColor: '#00000000',
      hasShadow: false,
      alwaysOnTop: initial.behavior.alwaysOnTop,
      skipTaskbar: true,
      resizable: false,
      maximizable: false,
      fullscreenable: false,
      show: false,
      webPreferences: secureWebPreferences(),
    }),
  );
  let detailsWin = null,
    fadeTimer = null,
    detailsDuration = 220,
    pointerTimer = null,
    closeTimer = null,
    hideTimer = null,
    readyTimer = null,
    saveTimer = null,
    drag = null;

  function save()
  {
    if (!settingsStore.get().behavior.rememberPosition || win.isDestroyed())
      return;
    const
    {
      x,
      y
    } = win.getBounds();
    try
    {
      fs.writeFileSync(posFile, JSON.stringify(
      {
        x,
        y
      }));
    }
    catch
    {}
  }

  function updateBounds(bounds)
  {
    const next = clampBounds(
      bounds,
      screen.getDisplayMatching(bounds).workArea,
      EDGE_GAP,
    );
    const current = win.getBounds();
    if (['x', 'y', 'width', 'height'].some((key) => current[key] !== next[key]))
      win.setBounds(next);
  }

  function sendLayout()
  {
    const scale = settingsStore.get().appearance.widgetScale;
    const bounds = win.getBounds();
    win.webContents.send('widget:expanded',
    {
      phase: 'compact',
      compactWidth: bounds.width / scale,
      compactHeight: bounds.height / scale,
    });
  }

  function contains(bounds, point)
  {
    return (
      point.x >= bounds.x &&
      point.y >= bounds.y &&
      point.x < bounds.x + bounds.width &&
      point.y < bounds.y + bounds.height
    );
  }

  function pointerInside()
  {
    const point = screen.getCursorScreenPoint();
    return (
      contains(win.getBounds(), point) ||
      (detailsWin &&
        !detailsWin.isDestroyed() &&
        contains(detailsWin.getBounds(), point))
    );
  }

  function fadeDetails(current, target)
  {
    clearInterval(fadeTimer);
    if (!detailsDuration)
    {
      current.setOpacity?.(target);
      return;
    }
    const start = current.getOpacity?.() ?? 1;
    const began = Date.now();
    fadeTimer = setInterval(() =>
    {
      if (current.isDestroyed())
      {
        clearInterval(fadeTimer);
        return;
      }
      const progress = Math.min(1, (Date.now() - began) / detailsDuration);
      const eased = progress * progress * (3 - 2 * progress);
      current.setOpacity?.(start + (target - start) * eased);
      if (progress === 1) clearInterval(fadeTimer);
    }, 16);
  }

  function closeDetails(immediate = false)
  {
    clearInterval(pointerTimer);
    clearTimeout(readyTimer);
    clearTimeout(closeTimer);
    const current = detailsWin;
    if (!current || current.isDestroyed()) return;
    if (immediate)
    {
      current.destroy();
      return;
    }
    fadeDetails(current, 0);
    closeTimer = setTimeout(() =>
    {
      if (!current.isDestroyed()) current.destroy();
    }, detailsDuration);
  }

  function monitorPointer()
  {
    clearInterval(pointerTimer);
    let leftAt = null;
    pointerTimer = setInterval(() =>
    {
      if (pointerInside())
      {
        leftAt = null;
        return;
      }
      leftAt = leftAt || Date.now();
      if (Date.now() - leftAt >= 600) closeDetails();
    }, 100);
  }

  function detailsReady(senderId, reducedMotion = false)
  {
    if (
      !detailsWin ||
      detailsWin.isDestroyed() ||
      detailsWin.webContents.id !== senderId
    )
      return;
    clearTimeout(readyTimer);
    clearTimeout(closeTimer);
    detailsDuration = reducedMotion ? 0 : 220;
    detailsWin.setOpacity?.(0);
    detailsWin.showInactive();
    detailsWin.webContents.send('widget:visibility', true);
    fadeDetails(detailsWin, 1);
    monitorPointer();
  }

  function hover(value, requestedHeight)
  {
    if (!value)
    {
      if (!pointerInside()) closeDetails();
      return;
    }
    const settings = settingsStore.get();
    if (settings.behavior.clickThrough || !win.isVisible()) return;
    if (detailsWin && !detailsWin.isDestroyed())
    {
      clearTimeout(closeTimer);
      detailsWin.webContents.send('widget:visibility', true);
      fadeDetails(detailsWin, 1);
      monitorPointer();
      return;
    }
    const compact = win.getBounds();
    const area = screen.getDisplayMatching(compact).workArea;
    const height =
      (Number.isFinite(requestedHeight) ?
        Math.max(48, Math.min(1600, requestedHeight)) :
        44 + providerCount * 112) * settings.appearance.widgetScale;
    // Never resize the orb window: Windows cannot briefly paint its old surface at a new size.
    const current = harden(
      new BrowserWindow(
      {
        ...popupBounds(compact, area, Math.ceil(height)),
        parent: win,
        frame: false,
        transparent: true,
        backgroundColor: '#00000000',
        hasShadow: false,
        skipTaskbar: true,
        resizable: false,
        maximizable: false,
        fullscreenable: false,
        show: false,
        alwaysOnTop: settings.behavior.alwaysOnTop,
        webPreferences:
        {
          ...secureWebPreferences(),
          backgroundThrottling: false,
        },
      }),
    );
    detailsWin = current;
    current.setAlwaysOnTop(settings.behavior.alwaysOnTop, 'screen-saver');
    current.on('closed', () =>
    {
      if (detailsWin === current) detailsWin = null;
      clearInterval(fadeTimer);
      clearInterval(pointerTimer);
      clearTimeout(closeTimer);
      clearTimeout(readyTimer);
    });
    current.webContents.on?.('render-process-gone', () => closeDetails(true));
    current.loadURL('http://127.0.0.1:' + port + '/widget/?details=1');
    readyTimer = setTimeout(() =>
    {
      if (detailsWin === current && !current.isVisible()) closeDetails(true);
    }, 10000);
  }

  function anchor(corner)
  {
    closeDetails(true);
    const bounds = win.getBounds(),
      area = screen.getDisplayMatching(bounds).workArea;
    updateBounds(
    {
      ...bounds,
      x: corner.endsWith('right') ?
        area.x + area.width - bounds.width - EDGE_GAP :
        area.x + EDGE_GAP,
      y: corner.startsWith('bottom') ?
        area.y + area.height - bounds.height - EDGE_GAP :
        area.y + EDGE_GAP,
    });
  }

  function apply(next)
  {
    if (win.isDestroyed()) return;
    closeDetails(true);
    win.setAlwaysOnTop(next.behavior.alwaysOnTop, 'screen-saver');
    win.setIgnoreMouseEvents(next.behavior.clickThrough,
    {
      forward: true
    });
    const bounds = win.getBounds(),
      area = screen.getDisplayMatching(bounds).workArea;
    updateBounds(
    {
      ...bounds,
      ...dimensions(next, providerCount, area)
    });
    if (next.behavior.anchor !== 'none') anchor(next.behavior.anchor);
    sendLayout();
  }

  function setProviderCount(count)
  {
    const next = Math.max(1, Math.min(8, Math.round(count) || 1));
    if (next === providerCount)
    {
      sendLayout();
      return;
    }
    providerCount = next;
    apply(settingsStore.get());
  }

  function show()
  {
    clearTimeout(hideTimer);
    closeDetails(true);
    apply(settingsStore.get());
    win.show();
    win.webContents.send('widget:visibility', true);
  }

  function hide()
  {
    clearTimeout(hideTimer);
    closeDetails();
    win.webContents.send('widget:visibility', false);
    hideTimer = setTimeout(() =>
    {
      if (!win.isDestroyed()) win.hide();
    }, 220);
  }

  function recover()
  {
    const next = settingsStore.get();
    next.behavior.anchor = 'none';
    next.behavior.clickThrough = false;
    settingsStore.set(next);
    const area = screen.getDisplayNearestPoint(
      screen.getCursorScreenPoint(),
    ).workArea;
    const size = dimensions(next, providerCount, area);
    updateBounds(
    {
      ...size,
      x: area.x + (area.width - size.width) / 2,
      y: area.y + (area.height - size.height) / 2,
    });
    show();
    save();
  }

  function dragStart(x, y)
  {
    if (settingsStore.get().behavior.lockPosition) return;
    closeDetails(true);
    drag = {
      x,
      y,
      bounds: win.getBounds()
    };
  }

  function dragMove(x, y)
  {
    if (!drag) return;
    if (Math.hypot(x - drag.x, y - drag.y) >= 3)
    {
      const next = settingsStore.get();
      if (next.behavior.anchor !== 'none')
      {
        next.behavior.anchor = 'none';
        settingsStore.set(next);
      }
    }
    const area = screen.getDisplayNearestPoint(
    {
      x: Math.round(x),
      y: Math.round(y),
    }).workArea;
    win.setBounds(
      clampBounds(
        {
          ...drag.bounds,
          x: drag.bounds.x + x - drag.x,
          y: drag.bounds.y + y - drag.y,
        },
        area,
        EDGE_GAP,
      ),
    );
  }

  function dragEnd()
  {
    drag = null;
    save();
  }
  win.once('ready-to-show', () => win.show());
  win.on('moved', () =>
  {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 400);
  });
  const reflow = () => apply(settingsStore.get());
  screen.on('display-removed', reflow);
  screen.on('display-metrics-changed', reflow);
  win.on('closed', () =>
  {
    closeDetails(true);
    clearTimeout(saveTimer);
    clearTimeout(hideTimer);
    screen.removeListener('display-removed', reflow);
    screen.removeListener('display-metrics-changed', reflow);
  });
  settingsStore.onChanged(apply);
  win.loadURL('http://127.0.0.1:' + port + '/widget/');
  apply(initial);
  return {
    win,
    get detailsWin()
    {
      return detailsWin;
    },
    show,
    hide,
    recover,
    apply,
    anchor,
    hover,
    closeDetails,
    detailsReady,
    dragStart,
    dragMove,
    dragEnd,
    setProviderCount,
    save,
    dimensions,
  };
}
module.exports = {
  createWidget,
  dimensions,
  visiblePosition,
  popupBounds,
  EDGE_GAP,
};
