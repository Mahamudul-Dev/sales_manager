import { useMemo } from 'react';
import { totalsOf, inRange, periodSeries, pctChange, margin } from '../lib/calc.js';
import { todayISO, periodKey, periodRange, shiftPeriod, periodLabel, fmtDate, parseISO, fmtShort } from '../lib/dates.js';
import { StatTile, TypeBadge, ProfitText } from '../components/ui.jsx';
import { ProfitChart, CompareChart } from '../components/Charts.jsx';
import { fmtPct } from '../lib/format.js';

function periodTotals(entries, mode, key) {
  const [from, to] = periodRange(key, mode);
  return totalsOf(inRange(entries, from, to));
}

export default function Dashboard({ ctx }) {
  const { entries, money, settings } = ctx;
  const ws = settings.weekStart;
  const today = todayISO();

  const stats = useMemo(() => {
    const out = {};
    for (const mode of ['day', 'week', 'month', 'year']) {
      const key = periodKey(today, mode, ws);
      out[mode] = {
        cur: periodTotals(entries, mode, key),
        prev: periodTotals(entries, mode, shiftPeriod(key, mode, -1)),
      };
    }
    return out;
  }, [entries, today, ws]);

  const all = useMemo(() => totalsOf(entries), [entries]);

  const last30 = useMemo(
    () =>
      periodSeries(entries, 'day', today, 30, ws).map((p) => ({
        ...p,
        label: fmtShort(parseISO(p.key)),
        longLabel: fmtDate(p.key),
      })),
    [entries, today, ws],
  );

  const months = useMemo(
    () =>
      periodSeries(entries, 'month', today.slice(0, 7), 12, ws).map((p) => ({
        ...p,
        label: periodLabel(p.key, 'month'),
        longLabel: periodLabel(p.key, 'month', true),
      })),
    [entries, today, ws],
  );

  const recent = useMemo(
    () => [...entries].sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 8),
    [entries],
  );

  const roi = all.invest ? (all.profit / all.invest) * 100 : null;
  const payback = all.invest ? Math.max(0, Math.min(100, (all.profit / all.invest) * 100)) : 0;

  const periods = [
    ['day', 'Today', 'yesterday'],
    ['week', 'This week', 'last week'],
    ['month', 'This month', 'last month'],
    ['year', 'This year', 'last year'],
  ];

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">{fmtDate(today)}</p>
        </div>
      </header>

      {entries.length === 0 && (
        <div className="card welcome">
          <h3>Welcome! 👋</h3>
          <p>
            Start by adding your first entry. Record every <b>sale</b> you make, every <b>expense</b> you pay (stock, rent,
            salary, bills…), and any money you <b>invest</b> into the shop. Profit is calculated as{' '}
            <b>Sales − Expenses</b>. Investments are tracked separately so you can see how fast the shop pays them back.
          </p>
          <button className="btn primary" onClick={() => ctx.openNew()}>
            + Add first entry
          </button>
        </div>
      )}

      <section className="period-grid">
        {periods.map(([mode, title, prevName]) => {
          const { cur, prev } = stats[mode];
          return (
            <div className="card period-card" key={mode}>
              <div className="period-title">{title}</div>
              <div className={`period-profit ${cur.profit < 0 ? 'neg' : cur.profit > 0 ? 'pos' : ''}`}>
                {money(cur.profit, { sign: true })}
              </div>
              <div className="period-caption">
                {cur.profit < 0 ? 'Loss' : 'Profit'} · <DeltaInline value={pctChange(cur.profit, prev.profit)} /> vs {prevName}
              </div>
              <div className="period-rows">
                <span><i className="swatch sale" />Sales</span><b>{money(cur.sales)}</b>
                <span><i className="swatch expense" />Expenses</span><b>{money(cur.expense)}</b>
                <span>Margin</span><b>{fmtPct(margin(cur)).replace('+', '')}</b>
              </div>
            </div>
          );
        })}
      </section>

      <section className="tile-row">
        <StatTile label="Total sales (all time)" value={money(all.sales)} />
        <StatTile label="Total expenses (all time)" value={money(all.expense)} />
        <StatTile
          label={all.profit < 0 ? 'Net loss (all time)' : 'Net profit (all time)'}
          value={<ProfitText value={all.profit} money={money} />}
          sub={`Margin ${fmtPct(margin(all)).replace('+', '')}`}
        />
        <StatTile
          label="Total invested"
          value={money(all.invest)}
          sub={all.invest ? `Return on investment ${fmtPct(roi)}` : 'No investments recorded'}
        />
      </section>

      {all.invest > 0 && (
        <section className="card">
          <div className="card-head">
            <h3>Investment payback</h3>
            <span className="muted">
              {all.profit >= all.invest
                ? `Fully recovered — ${money(all.profit - all.invest)} beyond your investment`
                : `${money(Math.max(0, all.invest - all.profit))} still to recover`}
            </span>
          </div>
          <div className="payback">
            <div className="payback-fill" style={{ width: `${payback}%` }} />
          </div>
          <div className="payback-legend muted">
            <span>{payback.toFixed(0)}% recovered from profit</span>
            <span>Invested {money(all.invest)}</span>
          </div>
        </section>
      )}

      <section className="two-col">
        <div className="card">
          <div className="card-head">
            <h3>Daily profit · last 30 days</h3>
          </div>
          <ProfitChart data={last30} money={money} />
        </div>
        <div className="card">
          <div className="card-head">
            <h3>Sales vs expenses · last 12 months</h3>
          </div>
          <CompareChart data={months} money={money} height={220} />
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h3>Recent entries</h3>
        </div>
        {recent.length === 0 ? (
          <div className="empty">Nothing yet.</div>
        ) : (
          <table className="table">
            <tbody>
              {recent.map((e) => (
                <tr key={e.id} className="clickable" onClick={() => ctx.openEdit(e)}>
                  <td className="nowrap">{fmtDate(e.date)}</td>
                  <td><TypeBadge type={e.type} /></td>
                  <td>{e.category || <span className="muted">—</span>}</td>
                  <td className="muted ellipsis">{e.note}</td>
                  <td className="num">{money(e.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

function DeltaInline({ value }) {
  if (value === null || !Number.isFinite(value)) return <span className="delta">—</span>;
  return (
    <span className={`delta ${value > 0 ? 'good' : value < 0 ? 'bad' : ''}`}>
      {value > 0 ? '▲ ' : value < 0 ? '▼ ' : ''}
      {fmtPct(value)}
    </span>
  );
}
