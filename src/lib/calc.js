import { periodKey, periodRange, shiftPeriod } from './dates.js';

export const TYPES = {
  sale: { label: 'Sale', plural: 'Sales' },
  expense: { label: 'Expense', plural: 'Expenses' },
  invest: { label: 'Investment', plural: 'Investments' },
};

export const emptyTotals = () => ({ sales: 0, expense: 0, invest: 0, profit: 0, count: 0 });

export function addTo(t, e) {
  const amt = Number(e.amount) || 0;
  if (e.type === 'sale') t.sales += amt;
  else if (e.type === 'expense') t.expense += amt;
  else if (e.type === 'invest') t.invest += amt;
  t.profit = t.sales - t.expense;
  t.count += 1;
  return t;
}

export const totalsOf = (entries) => entries.reduce(addTo, emptyTotals());

export const inRange = (entries, from, to) => entries.filter((e) => e.date >= from && e.date <= to);

/** Map of periodKey -> totals. */
export function groupTotals(entries, mode, weekStart) {
  const map = new Map();
  for (const e of entries) {
    const k = periodKey(e.date, mode, weekStart);
    if (!map.has(k)) map.set(k, emptyTotals());
    addTo(map.get(k), e);
  }
  return map;
}

/** Consecutive list of `count` periods ending at `lastKey`, each with totals (zeros filled). */
export function periodSeries(entries, mode, lastKey, count, weekStart) {
  const keys = [];
  for (let i = count - 1; i >= 0; i--) keys.push(shiftPeriod(lastKey, mode, -i));
  const [from] = periodRange(keys[0], mode);
  const [, to] = periodRange(keys[keys.length - 1], mode);
  const map = groupTotals(inRange(entries, from, to), mode, weekStart);
  return keys.map((key) => ({ key, ...(map.get(key) || emptyTotals()) }));
}

export function categoryBreakdown(entries, type) {
  const map = new Map();
  for (const e of entries) {
    if (e.type !== type) continue;
    const c = e.category?.trim() || 'Uncategorized';
    map.set(c, (map.get(c) || 0) + (Number(e.amount) || 0));
  }
  return [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

export const pctChange = (cur, prev) => {
  if (!prev) return cur ? null : 0;
  return ((cur - prev) / Math.abs(prev)) * 100;
};

export const margin = (t) => (t.sales ? (t.profit / t.sales) * 100 : null);
