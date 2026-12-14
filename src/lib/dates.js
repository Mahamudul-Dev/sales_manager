// All dates are handled as local 'YYYY-MM-DD' strings to avoid timezone drift.

const pad = (n) => String(n).padStart(2, '0');

export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const parseISO = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const todayISO = () => toISO(new Date());

export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);

export const startOfWeek = (d, weekStart = 1) => {
  const diff = (d.getDay() - weekStart + 7) % 7;
  return addDays(d, -diff);
};

export const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
export const endOfMonth = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0);

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const fmtDate = (iso) => {
  const d = parseISO(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

export const fmtShort = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;

/** Key that identifies the period an ISO date falls in. */
export const periodKey = (iso, mode, weekStart) => {
  if (mode === 'year') return iso.slice(0, 4);
  if (mode === 'month') return iso.slice(0, 7);
  if (mode === 'week') return toISO(startOfWeek(parseISO(iso), weekStart));
  return iso; // day
};

/** First and last ISO day of a period, given its key. */
export const periodRange = (key, mode) => {
  if (mode === 'year') return [`${key}-01-01`, `${key}-12-31`];
  if (mode === 'month') {
    const d = parseISO(`${key}-01`);
    return [toISO(d), toISO(endOfMonth(d))];
  }
  if (mode === 'week') return [key, toISO(addDays(parseISO(key), 6))];
  return [key, key];
};

export const periodLabel = (key, mode, long = false) => {
  if (mode === 'year') return key;
  if (mode === 'month') {
    const d = parseISO(`${key}-01`);
    return long ? `${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}` : `${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`;
  }
  if (mode === 'week') {
    const s = parseISO(key);
    const e = addDays(s, 6);
    return long ? `${fmtShort(s)} – ${fmtShort(e)} ${e.getFullYear()}` : fmtShort(s);
  }
  return fmtDate(key);
};

/** Step a period key forward/backward by n periods. */
export const shiftPeriod = (key, mode, n) => {
  if (mode === 'year') return String(Number(key) + n);
  if (mode === 'month') return toISO(addMonths(parseISO(`${key}-01`), n)).slice(0, 7);
  if (mode === 'week') return toISO(addDays(parseISO(key), 7 * n));
  return toISO(addDays(parseISO(key), n));
};
