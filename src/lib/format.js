export function makeMoney(currency) {
  const nf = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 0 });
  const compact = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 });
  const money = (n, { sign = false } = {}) => {
    const v = Number(n) || 0;
    const s = v < 0 ? '−' : sign && v > 0 ? '+' : '';
    return `${s}${currency}${nf.format(Math.abs(v))}`;
  };
  money.compact = (n) => {
    const v = Number(n) || 0;
    return `${v < 0 ? '−' : ''}${currency}${compact.format(Math.abs(v))}`;
  };
  return money;
}

export const fmtPct = (p, digits = 1) =>
  p === null || p === undefined || !Number.isFinite(p) ? '—' : `${p > 0 ? '+' : p < 0 ? '−' : ''}${Math.abs(p).toFixed(digits)}%`;
