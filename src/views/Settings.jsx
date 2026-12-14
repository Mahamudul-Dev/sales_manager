import { useEffect, useState } from 'react';
import { todayISO } from '../lib/dates.js';
import { normalize } from '../lib/store.js';

const CURRENCIES = ['$', '৳', '₹', '€', '£', '¥', 'Rs ', 'Tk ', 'AED ', 'SAR ', 'RM '];

function csvEscape(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

async function saveText(defaultName, content, filters) {
  if (window.api) return window.api.saveText({ defaultName, content, filters });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type: 'text/plain' }));
  a.download = defaultName;
  a.click();
  return defaultName;
}

export default function Settings({ ctx }) {
  const { settings, updateSettings, data, replaceAll } = ctx;
  const [dataPath, setDataPath] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    window.api?.dataPath().then(setDataPath);
  }, []);

  const flash = (m) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 4000);
  };

  const exportJson = async () => {
    const p = await saveText(`shop-ledger-backup-${todayISO()}.json`, JSON.stringify(data, null, 2), [{ name: 'Backup', extensions: ['json'] }]);
    if (p) flash(`Backup saved to ${p}`);
  };

  const exportCsv = async () => {
    const rows = [['Date', 'Type', 'Category', 'Note', 'Amount']];
    for (const e of [...data.entries].sort((a, b) => a.date.localeCompare(b.date))) {
      rows.push([e.date, e.type, e.category, e.note, e.amount]);
    }
    const csv = '﻿' + rows.map((r) => r.map(csvEscape).join(',')).join('\r\n');
    const p = await saveText(`shop-ledger-${todayISO()}.csv`, csv, [{ name: 'CSV (Excel)', extensions: ['csv'] }]);
    if (p) flash(`CSV saved to ${p}`);
  };

  const importJson = async () => {
    if (!window.api) return flash('Import works in the desktop app.');
    const text = await window.api.openText({ filters: [{ name: 'Backup', extensions: ['json'] }] });
    if (!text) return;
    try {
      const parsed = normalize(JSON.parse(text));
      if (!window.confirm(`Replace ALL current data with this backup (${parsed.entries.length} entries)? This cannot be undone.`)) return;
      replaceAll(parsed);
      flash(`Restored ${parsed.entries.length} entries.`);
    } catch {
      flash('That file is not a valid Shop Ledger backup.');
    }
  };

  return (
    <div className="page narrow">
      <header className="page-head">
        <div>
          <h1>Settings</h1>
        </div>
      </header>

      <section className="card settings">
        <h3>Shop</h3>
        <label>
          Shop name
          <input value={settings.shopName} onChange={(e) => updateSettings({ shopName: e.target.value })} />
        </label>
        <label>
          Currency symbol
          <div className="currency-row">
            <input className="short" value={settings.currency} onChange={(e) => updateSettings({ currency: e.target.value })} />
            {CURRENCIES.map((c) => (
              <button key={c} className={`btn small ${settings.currency === c ? 'primary' : ''}`} onClick={() => updateSettings({ currency: c })}>
                {c.trim()}
              </button>
            ))}
          </div>
        </label>
        <label>
          Week starts on
          <select value={settings.weekStart} onChange={(e) => updateSettings({ weekStart: Number(e.target.value) })}>
            <option value={6}>Saturday</option>
            <option value={0}>Sunday</option>
            <option value={1}>Monday</option>
          </select>
        </label>
      </section>

      <section className="card settings">
        <h3>Your data</h3>
        <p className="muted">
          Everything is stored only on this computer and saved automatically.
          {dataPath && (
            <>
              {' '}File: <code>{dataPath}</code>
            </>
          )}
        </p>
        <div className="btn-row">
          <button className="btn primary" onClick={exportJson}>Back up (JSON)</button>
          <button className="btn" onClick={importJson}>Restore from backup…</button>
          <button className="btn" onClick={exportCsv}>Export to Excel (CSV)</button>
          {window.api && <button className="btn ghost" onClick={() => window.api.showDataFolder()}>Open data folder</button>}
        </div>
        <p className="muted small">Tip: make a backup regularly and keep it on a USB drive or cloud storage.</p>
        {msg && <div className="flash">{msg}</div>}
      </section>

      <section className="card settings">
        <h3>How profit is calculated</h3>
        <ul className="muted">
          <li><b>Profit / loss</b> = Sales − Expenses for the period.</li>
          <li><b>Investments</b> (capital, equipment, renovation…) are not counted as expenses; they are tracked separately.</li>
          <li><b>Return on investment</b> = total profit ÷ total invested. The dashboard shows how much of your investment the shop has earned back.</li>
          <li><b>Margin</b> = Profit ÷ Sales.</li>
        </ul>
      </section>
    </div>
  );
}
