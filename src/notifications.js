'use strict';
function crossedLevels(previous, current, levels = [15, 5]) {
  if (!Number.isFinite(previous) || !Number.isFinite(current)) return [];
  return levels.filter((level) => previous > level && current <= level).sort((a, b) => b - a);
}
module.exports = { crossedLevels };
