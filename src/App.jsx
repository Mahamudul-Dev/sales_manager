import { useMemo, useState } from 'react';
import { useStore, DEFAULT_CATEGORIES } from './lib/store.js';
import { makeMoney } from './lib/format.js';
import { todayISO } from './lib/dates.js';
import EntryModal from './components/EntryModal.jsx';
import Dashboard from './views/Dashboard.jsx';
import CalendarView from './views/CalendarView.jsx';
import Reports from './views/Reports.jsx';
import Entries from './views/Entries.jsx';
import Settings from './views/Settings.jsx';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: '▦' },
  { id: 'calendar', label: 'Calendar', icon: '▤' },
  { id: 'reports', label: 'Reports', icon: '▥' },
  { id: 'entries', label: 'Entries', icon: '☰' },
  { id: 'settings', label: 'Settings', icon: '⚙' },
];

export default function App() {
  const store = useStore();
  const [view, setView] = useState('dashboard');
  const [modal, setModal] = useState(null); // entry being edited / defaults for new

  const { data } = store;

  const ctx = useMemo(() => {
    if (!data) return null;
    const categories = {};
    for (const t of Object.keys(DEFAULT_CATEGORIES)) {
      const used = data.entries.filter((e) => e.type === t && e.category).map((e) => e.category.trim());
      categories[t] = [...new Set([...used, ...DEFAULT_CATEGORIES[t]])];
    }
    return {
      entries: data.entries,
      settings: data.settings,
      money: makeMoney(data.settings.currency),
      categories,
      openNew: (defaults = {}) => setModal({ type: 'sale', date: todayISO(), amount: '', category: '', note: '', ...defaults }),
      openEdit: (entry) => setModal(entry),
      deleteEntry: store.deleteEntry,
      updateSettings: store.updateSettings,
      replaceAll: store.replaceAll,
      data,
    };
  }, [data, store.deleteEntry, store.updateSettings, store.replaceAll]);

  if (!ctx) return <div className="loading">Loading…</div>;

  const View = { dashboard: Dashboard, calendar: CalendarView, reports: Reports, entries: Entries, settings: Settings }[view];

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">SL</div>
          <div>
            <div className="brand-name">{data.settings.shopName || 'Shop Ledger'}</div>
            <div className="brand-sub">Shop Ledger</div>
          </div>
        </div>
        <button className="btn primary block" onClick={() => ctx.openNew()}>
          + Add entry
        </button>
        <nav>
          {NAV.map((n) => (
            <button key={n.id} className={`nav-item ${view === n.id ? 'active' : ''}`} onClick={() => setView(n.id)}>
              <span className="nav-icon">{n.icon}</span>
              {n.label}
            </button>
          ))}
        </nav>
        <div className={`save-state ${store.saveState}`}>
          {store.saveState === 'saving' ? 'Saving…' : store.saveState === 'error' ? 'Save failed!' : '✓ All changes saved'}
        </div>
      </aside>
      <main className="main">
        <View ctx={ctx} />
      </main>
      {modal && (
        <EntryModal
          entry={modal}
          categories={ctx.categories}
          currency={data.settings.currency}
          onClose={() => setModal(null)}
          onSave={(e) => {
            store.upsertEntry(e);
            setModal(null);
          }}
          onDelete={
            modal.id
              ? () => {
                  store.deleteEntry(modal.id);
                  setModal(null);
                }
              : null
          }
        />
      )}
    </div>
  );
}
