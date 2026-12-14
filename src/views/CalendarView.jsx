import { useMemo, useState } from 'react';
import { groupTotals, totalsOf, inRange, emptyTotals } from '../lib/calc.js';
import {
  todayISO, toISO, parseISO, addDays, startOfWeek, startOfMonth, endOfMonth, addMonths,
  WEEKDAYS, MONTHS_LONG, MONTHS, fmtDate,
} from '../lib/dates.js';
import { Segmented, TypeBadge, ProfitText } from '../components/ui.jsx';
import { Legend, COLORS } from '../components/Charts.jsx';

// Diverging tint: blue for profit, red for loss, neutral (no tint) at zero.
function tint(profit, maxAbs) {
  if (!profit || !maxAbs) return undefined;
  const a = 0.08 + 0.32 * Math.min(1, Math.abs(profit) / maxAbs);
  return profit > 0 ? `rgba(37,125,224,${a.toFixed(3)})` : `rgba(236,70,71,${a.toFixed(3)})`;
}

export default function CalendarView({ ctx }) {
  const { entries, money, settings } = ctx;
  const ws = settings.weekStart;
  const today = todayISO();
  const [mode, setMode] = useState('month');
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(today);

  const nav = (n) => setCursor((c) => (mode === 'month' ? addMonths(c, n) : new Date(c.getFullYear() + n, 0, 1)));
  const goToday = () => {
    setCursor(startOfMonth(new Date()));
    setSelected(today);
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Calendar</h1>
          <p className="muted">Daily profit and loss at a glance. Click a day to see or add its entries.</p>
        </div>
        <div className="head-controls">
          <Segmented value={mode} onChange={setMode} options={[{ value: 'month', label: 'Month' }, { value: 'year', label: 'Year' }]} />
          <div className="nav-group">
            <button className="btn icon" onClick={() => nav(-1)} aria-label="Previous">‹</button>
            <div className="nav-label">
              {mode === 'month' ? `${MONTHS_LONG[cursor.getMonth()]} ${cursor.getFullYear()}` : cursor.getFullYear()}
            </div>
            <button className="btn icon" onClick={() => nav(1)} aria-label="Next">›</button>
          </div>
          <button className="btn" onClick={goToday}>Today</button>
        </div>
      </header>

      {mode === 'month' ? (
        <MonthGrid
          ctx={ctx}
          cursor={cursor}
          ws={ws}
          today={today}
          selected={selected}
          setSelected={setSelected}
        />
      ) : (
        <YearGrid
          entries={entries}
          money={money}
          year={cursor.getFullYear()}
          today={today}
          onPick={(m) => {
            setCursor(new Date(cursor.getFullYear(), m, 1));
            setMode('month');
          }}
        />
      )}
    </div>
  );
}

function MonthSummary({ totals, money, profitDays, lossDays }) {
  return (
    <div className="summary-strip">
      <div><span className="muted">Sales</span><b>{money(totals.sales)}</b></div>
      <div><span className="muted">Expenses</span><b>{money(totals.expense)}</b></div>
      <div>
        <span className="muted">{totals.profit < 0 ? 'Loss' : 'Profit'}</span>
        <b><ProfitText value={totals.profit} money={money} /></b>
      </div>
      <div><span className="muted">Invested</span><b>{money(totals.invest)}</b></div>
      <div><span className="muted">Profit days / loss days</span><b>{profitDays} / {lossDays}</b></div>
    </div>
  );
}

function MonthGrid({ ctx, cursor, ws, today, selected, setSelected }) {
  const { entries, money } = ctx;
  const first = startOfMonth(cursor);
  const last = endOfMonth(cursor);
  const from = toISO(first);
  const to = toISO(last);

  const { byDay, monthTotals, maxAbs, profitDays, lossDays } = useMemo(() => {
    const monthEntries = inRange(entries, from, to);
    const byDay = groupTotals(monthEntries, 'day', ws);
    let maxAbs = 0, profitDays = 0, lossDays = 0;
    for (const t of byDay.values()) {
      maxAbs = Math.max(maxAbs, Math.abs(t.profit));
      if (t.profit > 0) profitDays++;
      else if (t.profit < 0) lossDays++;
    }
    return { byDay, monthTotals: totalsOf(monthEntries), maxAbs, profitDays, lossDays };
  }, [entries, from, to, ws]);

  const gridStart = startOfWeek(first, ws);
  const cells = [];
  for (let d = gridStart; d <= last || cells.length % 7 !== 0; d = addDays(d, 1)) cells.push(d);

  const weekdayOrder = Array.from({ length: 7 }, (_, i) => WEEKDAYS[(ws + i) % 7]);

  const selEntries = entries
    .filter((e) => e.date === selected)
    .sort((a, b) => a.type.localeCompare(b.type) || (a.createdAt || 0) - (b.createdAt || 0));
  const selTotals = totalsOf(selEntries);

  return (
    <>
      <MonthSummary totals={monthTotals} money={money} profitDays={profitDays} lossDays={lossDays} />
      <div className="calendar-layout">
        <div className="card calendar-card">
          <div className="cal-grid cal-head">
            {weekdayOrder.map((w) => <div key={w}>{w}</div>)}
          </div>
          <div className="cal-grid">
            {cells.map((d) => {
              const iso = toISO(d);
              const inMonth = d.getMonth() === cursor.getMonth();
              const t = byDay.get(iso) || emptyTotals();
              const has = inMonth && t.count > 0;
              return (
                <button
                  key={iso}
                  className={`cal-cell ${inMonth ? '' : 'out'} ${iso === today ? 'today' : ''} ${iso === selected ? 'sel' : ''}`}
                  style={{ background: inMonth ? tint(t.profit, maxAbs) : undefined }}
                  onClick={() => setSelected(iso)}
                  onDoubleClick={() => ctx.openNew({ date: iso })}
                  title={has ? `${fmtDate(iso)}\nSales ${money(t.sales)}\nExpenses ${money(t.expense)}\n${t.profit < 0 ? 'Loss' : 'Profit'} ${money(t.profit, { sign: true })}` : fmtDate(iso)}
                >
                  <span className="cal-day">{d.getDate()}</span>
                  {has && (
                    <span className="cal-body">
                      {t.sales > 0 && <span className="cal-line"><i className="swatch sale" />{money.compact(t.sales)}</span>}
                      {t.expense > 0 && <span className="cal-line"><i className="swatch expense" />{money.compact(t.expense)}</span>}
                      {t.invest > 0 && <span className="cal-line"><i className="swatch invest" />{money.compact(t.invest)}</span>}
                      {(t.sales > 0 || t.expense > 0) && (
                        <span className={`cal-profit ${t.profit < 0 ? 'neg' : 'pos'}`}>
                          {t.profit < 0 ? '−' : '+'}{money.compact(Math.abs(t.profit))}
                        </span>
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="cal-foot">
            <Legend items={[
              { label: 'Sales', color: COLORS.sales },
              { label: 'Expenses', color: COLORS.expense },
              { label: 'Investment', color: COLORS.invest },
            ]} />
            <div className="legend">
              <span><i className="swatch" style={{ background: 'rgba(37,125,224,0.35)' }} />Profit day</span>
              <span><i className="swatch" style={{ background: 'rgba(236,70,71,0.35)' }} />Loss day</span>
              <span className="muted">Stronger shade = bigger amount · double-click a day to add</span>
            </div>
          </div>
        </div>

        <aside className="card day-panel">
          <div className="card-head">
            <h3>{fmtDate(selected)}</h3>
          </div>
          <div className="day-totals">
            <span><i className="swatch sale" />Sales</span><b>{money(selTotals.sales)}</b>
            <span><i className="swatch expense" />Expenses</span><b>{money(selTotals.expense)}</b>
            <span>{selTotals.profit < 0 ? 'Loss' : 'Profit'}</span><b><ProfitText value={selTotals.profit} money={money} /></b>
            {selTotals.invest > 0 && (<><span><i className="swatch invest" />Invested</span><b>{money(selTotals.invest)}</b></>)}
          </div>
          <div className="day-actions">
            <button className="btn small" onClick={() => ctx.openNew({ type: 'sale', date: selected })}>+ Sale</button>
            <button className="btn small" onClick={() => ctx.openNew({ type: 'expense', date: selected })}>+ Expense</button>
            <button className="btn small" onClick={() => ctx.openNew({ type: 'invest', date: selected })}>+ Investment</button>
          </div>
          <div className="day-list">
            {selEntries.length === 0 ? (
              <div className="empty">No entries on this day.</div>
            ) : (
              selEntries.map((e) => (
                <button key={e.id} className="day-item" onClick={() => ctx.openEdit(e)}>
                  <TypeBadge type={e.type} />
                  <span className="day-item-text">
                    <span>{e.category || '—'}</span>
                    {e.note && <span className="muted small">{e.note}</span>}
                  </span>
                  <b>{money(e.amount)}</b>
                </button>
              ))
            )}
          </div>
        </aside>
      </div>
    </>
  );
}

function YearGrid({ entries, money, year, today, onPick }) {
  const { byMonth, totals, maxAbs } = useMemo(() => {
    const yEntries = inRange(entries, `${year}-01-01`, `${year}-12-31`);
    const byMonth = groupTotals(yEntries, 'month', 1);
    let maxAbs = 0;
    for (const t of byMonth.values()) maxAbs = Math.max(maxAbs, Math.abs(t.profit));
    return { byMonth, totals: totalsOf(yEntries), maxAbs };
  }, [entries, year]);

  let profitMonths = 0, lossMonths = 0;
  for (const t of byMonth.values()) {
    if (t.profit > 0) profitMonths++;
    else if (t.profit < 0) lossMonths++;
  }

  return (
    <>
      <div className="summary-strip">
        <div><span className="muted">Sales</span><b>{money(totals.sales)}</b></div>
        <div><span className="muted">Expenses</span><b>{money(totals.expense)}</b></div>
        <div><span className="muted">{totals.profit < 0 ? 'Loss' : 'Profit'}</span><b><ProfitText value={totals.profit} money={money} /></b></div>
        <div><span className="muted">Invested</span><b>{money(totals.invest)}</b></div>
        <div><span className="muted">Profit months / loss months</span><b>{profitMonths} / {lossMonths}</b></div>
      </div>
      <div className="year-grid">
        {MONTHS.map((m, i) => {
          const key = `${year}-${String(i + 1).padStart(2, '0')}`;
          const t = byMonth.get(key) || emptyTotals();
          const isCurrent = today.startsWith(key);
          return (
            <button key={key} className={`card year-cell ${isCurrent ? 'today' : ''}`} style={{ background: tint(t.profit, maxAbs) }} onClick={() => onPick(i)}>
              <div className="year-cell-title">{MONTHS_LONG[i]}</div>
              {t.count ? (
                <>
                  <div className={`year-cell-profit ${t.profit < 0 ? 'neg' : 'pos'}`}>{money(t.profit, { sign: true })}</div>
                  <div className="year-cell-rows">
                    <span><i className="swatch sale" />{money(t.sales)}</span>
                    <span><i className="swatch expense" />{money(t.expense)}</span>
                  </div>
                </>
              ) : (
                <div className="muted small">No entries</div>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}
