'use strict';

/** Normalize a quota percentage to 0-100; return null for unknown values. */
function clampPct(value)
{
  // Reject missing values, booleans and empty text before numeric conversion.
  if (
    value == null ||
    typeof value === 'boolean' ||
    (typeof value === 'string' && !value.trim())
  )
  {
    return null;
  }

  // Convert numeric text, then reject NaN and positive or negative Infinity.
  const percentage = Number(value);
  if (!Number.isFinite(percentage))
  {
    return null;
  }

  // Keep valid numeric values inside the inclusive percentage range.
  return Math.max(0, Math.min(100, percentage));
}

/** Select a color from the REMAINING quota, not the consumed percentage. */
function colorFor(remainingPercentage)
{
  // An unknown percentage has its own neutral color.
  if (remainingPercentage == null) return '#9ca3af';

  // Green: above 40%; yellow: 15-40% inclusive; red: below 15%.
  if (remainingPercentage > 40) return '#34d399';
  if (remainingPercentage >= 15) return '#fbbf24';
  return '#f87171';
}

/** Format time until reset: seconds at the boundary, milliseconds for now. */
function formatReset(resetAtSeconds, nowMilliseconds = Date.now())
{
  // Missing or elapsed reset times are displayed as a em dash.
  if (resetAtSeconds == null)
  {
    return '—';
  }

  // Convert the reset timestamp to milliseconds before subtracting now.
  const remainingMilliseconds = resetAtSeconds * 1000 - nowMilliseconds;
  if (!(remainingMilliseconds > 0))
  {
    return '—';
  }

  // Split complete minutes into days, remaining hours and remaining minutes.
  const totalMinutes = Math.floor(remainingMilliseconds / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  // Use the two largest relevant units; positive times display at least 1 min.
  if (days >= 1) return `${days} d ${hours} h`;
  if (hours >= 1) return `${hours} h ${minutes} min`;
  return `${Math.max(minutes, 1)} min`;
}

/** Normalize a timestamp to whole Unix seconds, measured from 1970-01-01 UTC. */
function toEpochSeconds(value)
{
  // A missing date remains unknown rather than becoming the Unix epoch.
  if (value == null) return null;

  // Numeric input must be finite and positive. Preserve the existing heuristic:
  // values above 1e12 are interpreted as milliseconds, otherwise as seconds.
  if (typeof value === 'number')
  {
    if (!Number.isFinite(value) || value <= 0) return null;
    if (value > 1e12) return Math.floor(value / 1000);
    return Math.floor(value);
  }

  // Numeric text follows the same conversion rules as numeric input.
  if (typeof value === 'string' && /^\d+(?:\.\d+)?$/.test(value.trim()))
  {
    return toEpochSeconds(Number(value));
  }

  // Parse other date input with Date.parse; its numeric result is milliseconds.
  const parsedMilliseconds = Date.parse(value);
  return Number.isFinite(parsedMilliseconds)
    ? Math.floor(parsedMilliseconds / 1000)
    : null;
}

// Preserve these public names: other application modules already import them.
module.exports =
{
  clampPct,
  colorFor,
  formatReset,
  toEpochSeconds,
};
