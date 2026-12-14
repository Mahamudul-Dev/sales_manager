import { useMemo, useState } from 'react';
import { periodSeries, totalsOf, inRange, pctChange, margin, categoryBreakdown } from '../lib/calc.js';
import { todayISO, periodKey, periodRange, periodLabel, shiftPeriod, parseISO, fmtDate, WEEKDAYS } from '../lib/dates.js';
import { Segmented, StatTile, ProfitText } from '../components/ui.jsx';
import { CompareChart, ProfitChart, BreakdownBars, COLORS } from '../components/Charts.jsx';
import { fmtPct } from '../lib/format.js';

const MODES = [
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
  { value: 'year', label: 'Yearly' },
];
const NOUN = { week: 'week', month: 'month', year: 'year' };
const SUBMODE = { week: 'day', month: 'day', year: 'month' };

export default function Reports({ ctx }) {
  const { entries, money, settings } = ctx;
  const ws = settings.weekStart;
  const today = todayISO();
  const [mode, setMode] = useState('month');
  const [anchors, setAnchors] = useState({});
  const anchor = anchors[mode] || periodKey(today, mode, ws);
  const setAnchor = (k) => setAnchors((a) => ({ ...a, [mode]: k }));

  const count = useMemo(() => {
    if (mode !== 'year') return 12;
    const firstYear = entries.reduce((m, e) => Math.min(m, Number(e.date.slice(0, 4))), Number(anchor));
    return Math.max(5, Number(anchor) - firstYear + 1);
  }, [mode, entries, anchor]);

  const series = useMemo(
    () =>
      periodSeries(entries, mode, anchor, count, ws).map((p) => ({
        ...p,
        label: periodLabel(p.key, mode),
        longLabel: periodLabel(p.key, mode, true),
      })),
    [entries, mode, anchor, count, ws],
  );

  const [from, to] = periodRange(anchor, mode);
  const periodEntries = useMemo(() => inRange(entries, from, to), [entries, from, to]);
  const cur = useMemo(() => totalsOf(periodEntries), [periodEntries]);
  const prevKey = shiftPeriod(anchor, mode, -1);
  const prev = useMemo(() => {
    const [pf, pt] = periodRange(prevKey, mode);
    return totalsOf(inRange(entries, pf, pt));
  }, [entries, prevKey, mode]);

  // Breakdown inside the selected period (days for week/month, months for year).
  const inside = useMemo(() => {
    const sub = SUBMODE[mode];
    const lastKey = mode === 'year' ? `${anchor}-12` : to;
    const n = mode === 'year' ? 12 : mode === 'week' ? 7 : Number(to.slice(8, 10));
    return periodSeries(entries, sub, lastKey, n, ws).map((p) => {
      const d = sub === 'day' ? parseISO(p.key) : null;
      return {
        ...p,
        label: sub === 'month' ? periodLabel(p.key, 'month').slice(0, 3) : mode === 'week' ? `${WEEKDAYS[d.getDay()]} ${d.getDate()}` : String(d.getDate()),
        longLabel: sub === 'month' ? periodLabel(p.key, 'month', true) : fmtDate(p.key),
      };
    });
  }, [entries, mode, anchor, to, ws]);

  const insights = useMemo(() => {
    const active = series.filter((p) => p.count > 0);
    if (!active.length) return null;
    const best = active.reduce((a, b) => (b.profit > a.profit ? b : a));
    const worst = active.reduce((a, b) => (b.profit < a.profit ? b : a));
    const topSales = active.reduce((a, b) => (b.sales > a.sales ? b : a));
    const total = totalsOf([]);
    for (const p of series) {
      total.sales += p.sales;
      total.expense += p.expense;
      total.invest += p.invest;
    }
    total.profit = total.sales - total.expense;
    return { best, worst, topSales, total, avgProfit: Math.round(total.profit / series.length), profitable: active.filter((p) => p.profit > 0).length, active: active.length };
  }, [series]);

  const days = Math.max(1, Math.min(
    (parseISO(to) - parseISO(from)) / 86400000 + 1,
    to >= today && from <= today ? (parseISO(today) - parseISO(from)) / 86400000 + 1 : Infinity,
  ));

  const onSelect = (k) => k && setAnchor(k);
  const isCurrent = anchor === periodKey(today, mode, ws);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Reports</h1>
          <p className="muted">Analyse performance by week, month or year. Click any bar or row to focus on that period.</p>
        </div>
        <div className="head-controls">
          <Segmented value={mode} onChange={setMode} options={MODES} />
          <div className="nav-group">
            <button className="btn icon" onClick={() => setAnchor(shiftPeriod(anchor, mode, -1))} aria-label="Previous">‹</button>
            <div className="nav-label wide">{periodLabel(anchor, mode, true)}</div>
            <button className="btn icon" onClick={() => setAnchor(shiftPeriod(anchor, mode, 1))} aria-label="Next">›</button>
          </div>
          <button className="btn" disabled={isCurrent} onClick={() => setAnchor(periodKey(today, mode, ws))}>
            This {NOUN[mode]}
          </button>
        </div>
      </header>

      <section className="tile-row six">
        <StatTile label="Sales" value={money(cur.sales)} delta={pctChange(cur.sales, prev.sales)} sub={`vs last ${NOUN[mode]}`} />
        <StatTile label="Expenses" value={money(cur.expense)} delta={pctChange(cur.expense, prev.expense)} goodWhenUp={false} sub={`vs last ${NOUN[mode]}`} />
        <StatTile
          label={cur.profit < 0 ? 'Loss' : 'Profit'}
          value={<ProfitText value={cur.profit} money={money} />}
          delta={pctChange(cur.profit, prev.profit)}
          sub={`vs last ${NOUN[mode]}`}
        />
        <StatTile label="Profit margin" value={fmtPct(margin(cur)).replace('+', '')} sub={`last ${NOUN[mode]}: ${fmtPct(margin(prev)).replace('+', '')}`} />
        <StatTile label="Avg. sales / day" value={money(Math.round(cur.sales / days))} sub={`over ${Math.round(days)} day${days === 1 ? '' : 's'}`} />
        <StatTile label="Invested" value={money(cur.invest)} sub={`${cur.count} entries`} />
      </section>

      <section className="two-col">
        <div className="card">
          <div className="card-head">
            <h3>Sales vs expenses · last {series.length} {NOUN[mode]}s</h3>
          </div>
          <CompareChart data={series} money={money} onSelect={onSelect} selectedKey={anchor} />
        </div>
        <div className="card">
          <div className="card-head">
            <h3>Profit / loss · last {series.length} {NOUN[mode]}s</h3>
          </div>
          <ProfitChart data={series} money={money} height={260} onSelect={onSelect} selectedKey={anchor} />
        </div>
      </section>

      {insights && (
        <section className="insights">
          <div className="card insight">
            <span className="muted">Best {NOUN[mode]}</span>
            <b>{insights.best.longLabel}</b>
            <ProfitText value={insights.best.profit} money={money} />
          </div>
          <div className="card insight">
            <span className="muted">Worst {NOUN[mode]}</span>
            <b>{insights.worst.longLabel}</b>
            <ProfitText value={insights.worst.profit} money={money} />
          </div>
          <div className="card insight">
            <span className="muted">Highest sales</span>
            <b>{insights.topSales.longLabel}</b>
            <span>{money(insights.topSales.sales)}</span>
          </div>
          <div className="card insight">
            <span className="muted">Average profit per {NOUN[mode]}</span>
            <b><ProfitText value={insights.avgProfit} money={money} /></b>
            <span className="muted small">{insights.profitable} of {insights.active} active {NOUN[mode]}s profitable</span>
          </div>
        </section>
      )}

      <section className="two-col wide-left">
        <div className="card">
          <div className="card-head">
            <h3>Inside {periodLabel(anchor, mode, true)}</h3>
            <span className="muted small">{mode === 'year' ? 'by month' : 'by day'}</span>
          </div>
          <CompareChart data={inside} money={money} height={240} />
        </div>
        <div className="card">
          <div className="card-head">
            <h3>Where the money went</h3>
          </div>
          <BreakdownBars items={categoryBreakdown(periodEntries, 'expense')} money={money} color={COLORS.expense} />
          <div className="card-head sub">
            <h3>Where sales came from</h3>
          </div>
          <BreakdownBars items={categoryBreakdown(periodEntries, 'sale')} money={money} color={COLORS.sales} />
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h3>Period table</h3>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>{NOUN[mode][0].toUpperCase() + NOUN[mode].slice(1)}</th>
              <th className="num">Sales</th>
              <th className="num">Expenses</th>
              <th className="num">Profit / loss</th>
              <th className="num">Margin</th>
              <th className="num">Change</th>
              <th className="num">Invested</th>
            </tr>
          </thead>
          <tbody>
            {[...series].reverse().map((p, i, arr) => {
              const before = arr[i + 1];
              const ch = before ? pctChange(p.profit, before.profit) : null;
              return (
                <tr key={p.key} className={`clickable ${p.key === anchor ? 'selected' : ''}`} onClick={() => setAnchor(p.key)}>
                  <td>{p.longLabel}</td>
                  <td className="num">{money(p.sales)}</td>
                  <td className="num">{money(p.expense)}</td>
                  <td className="num"><ProfitText value={p.profit} money={money} /></td>
                  <td className="num">{fmtPct(margin(p)).replace('+', '')}</td>
                  <td className="num">
                    <span className={`delta ${ch > 0 ? 'good' : ch < 0 ? 'bad' : ''}`}>{ch === null ? '—' : `${ch > 0 ? '▲' : ch < 0 ? '▼' : ''} ${fmtPct(ch)}`}</span>
                  </td>
                  <td className="num">{money(p.invest)}</td>
                </tr>
              );
            })}
          </tbody>
          {insights && (
            <tfoot>
              <tr>
                <td>Total</td>
                <td className="num">{money(insights.total.sales)}</td>
                <td className="num">{money(insights.total.expense)}</td>
                <td className="num"><ProfitText value={insights.total.profit} money={money} /></td>
                <td className="num">{fmtPct(margin(insights.total)).replace('+', '')}</td>
                <td />
                <td className="num">{money(insights.total.invest)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </section>
    </div>
  );
}
