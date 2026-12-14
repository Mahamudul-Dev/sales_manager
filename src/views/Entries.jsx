import { useMemo, useState } from 'react';
import { totalsOf } from '../lib/calc.js';
import { fmtDate, todayISO } from '../lib/dates.js';
import { TypeBadge, Segmented, ProfitText } from '../components/ui.jsx';

const PAGE = 100;

export default function Entries({ ctx }) {
  const { entries, money } = ctx;
  const [type, setType] = useState('all');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [limit, setLimit] = useState(PAGE);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return entries
      .filter((e) => type === 'all' || e.type === type)
      .filter((e) => (!from || e.date >= from) && (!to || e.date <= to))
      .filter((e) => !needle || `${e.category || ''} ${e.note || ''} ${e.amount}`.toLowerCase().includes(needle))
      .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
  }, [entries, type, q, from, to]);

  const totals = useMemo(() => totalsOf(filtered), [filtered]);

  const quickRange = (days) => {
    const t = new Date();
    const f = new Date(t.getFullYear(), t.getMonth(), t.getDate() - days + 1);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    setFrom(iso(f));
    setTo(todayISO());
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Entries</h1>
          <p className="muted">Every sale, expense and investment you have recorded. Click a row to edit.</p>
        </div>
        <div className="head-controls">
          <button className="btn primary" onClick={() => ctx.openNew({ type: type === 'all' ? 'sale' : type })}>
            + Add entry
          </button>
        </div>
      </header>

      <div className="card filters">
        <Segmented
          value={type}
          onChange={setType}
          options={[
            { value: 'all', label: 'All' },
            { value: 'sale', label: 'Sales' },
            { value: 'expense', label: 'Expenses' },
            { value: 'invest', label: 'Investments' },
          ]}
        />
        <input className="search" placeholder="Search category, note or amount…" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="inline">From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="inline">To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <div className="quick">
          <button className="btn small" onClick={() => quickRange(7)}>7 days</button>
          <button className="btn small" onClick={() => quickRange(30)}>30 days</button>
          {(from || to || q || type !== 'all') && (
            <button className="btn small ghost" onClick={() => { setFrom(''); setTo(''); setQ(''); setType('all'); }}>
              Clear filters
            </button>
          )}
        </div>
      </div>

      <div className="summary-strip">
        <div><span className="muted">Entries</span><b>{filtered.length}</b></div>
        <div><span className="muted">Sales</span><b>{money(totals.sales)}</b></div>
        <div><span className="muted">Expenses</span><b>{money(totals.expense)}</b></div>
        <div><span className="muted">{totals.profit < 0 ? 'Loss' : 'Profit'}</span><b><ProfitText value={totals.profit} money={money} /></b></div>
        <div><span className="muted">Invested</span><b>{money(totals.invest)}</b></div>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty">No entries match.</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Category</th>
                <th>Note</th>
                <th className="num">Amount</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, limit).map((e) => (
                <tr key={e.id} className="clickable" onClick={() => ctx.openEdit(e)}>
                  <td className="nowrap">{fmtDate(e.date)}</td>
                  <td><TypeBadge type={e.type} /></td>
                  <td>{e.category || <span className="muted">—</span>}</td>
                  <td className="muted ellipsis">{e.note}</td>
                  <td className="num">{money(e.amount)}</td>
                  <td className="num">
                    <button
                      className="btn small ghost"
                      title="Delete"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        if (window.confirm(`Delete this ${e.type} of ${money(e.amount)} on ${fmtDate(e.date)}?`)) ctx.deleteEntry(e.id);
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {filtered.length > limit && (
          <div className="load-more">
            <button className="btn" onClick={() => setLimit((l) => l + PAGE)}>
              Show more ({filtered.length - limit} remaining)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
