const DAY_MS = 24 * 60 * 60 * 1000;

export function deriveWindow(args) {
  if (args.since || args.until) {
    const start = args.since ? parseDateInput(args.since) : new Date(Date.now() - 30 * DAY_MS);
    const end = args.until ? parseUntil(args.until) : new Date();
    assertValidDate(start, "--since");
    assertValidDate(end, "--until");
    if (start.getTime() > end.getTime()) {
      throw new Error("--since must be on or before --until");
    }
    return { start, end };
  }

  if (!args.trainingDate) {
    const end = new Date();
    const start = new Date(end.getTime() - 30 * DAY_MS);
    return { start, end };
  }

  const training = parseDateInput(args.trainingDate);
  assertValidDate(training, "--training-date");
  const period = String(args.period || "m1").toLowerCase();
  if (period === "m0") {
    return {
      start: new Date(training.getTime() - 30 * DAY_MS),
      end: new Date(training.getTime() - 1)
    };
  }
  const match = period.match(/^m([1-3])$/);
  if (!match) throw new Error("--period must be one of m0, m1, m2, m3");
  const month = Number(match[1]);
  return {
    start: new Date(training.getTime() + (month - 1) * 30 * DAY_MS),
    end: new Date(training.getTime() + month * 30 * DAY_MS - 1)
  };
}

/**
 * A date-only --until (YYYY-MM-DD) covers that whole local day; an explicit
 * timestamp (e.g. 2026-11-30T12:00) is honored as given.
 */
function parseUntil(value) {
  const date = parseDateInput(value);
  return isDateOnly(value) ? endOfDay(date) : date;
}

function isDateOnly(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value).trim());
}

function endOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

function parseDateInput(value) {
  const text = String(value).trim();
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
    const date = new Date(year, month - 1, day);
    // new Date(2026, 1, 31) silently rolls over to March 3: treat it as invalid instead.
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
      return new Date(Number.NaN);
    }
    return date;
  }
  return new Date(text);
}

function assertValidDate(date, label) {
  if (Number.isNaN(date.getTime())) throw new Error(`Invalid date for ${label}`);
}

export function inWindow(ts, window) {
  return ts >= window.start.getTime() && ts <= window.end.getTime();
}

export function iso(date) {
  return date.toISOString();
}
