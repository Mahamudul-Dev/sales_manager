import { useEffect, useRef, useState } from 'react';
import { TYPES } from '../lib/calc.js';

export default function EntryModal({ entry, categories, currency, onSave, onClose, onDelete }) {
  const [form, setForm] = useState({ ...entry, amount: entry.amount === '' ? '' : String(entry.amount) });
  const [error, setError] = useState('');
  const amountRef = useRef(null);

  useEffect(() => {
    amountRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e) => {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!form.date) return setError('Please pick a date.');
    if (!Number.isFinite(amount) || amount <= 0) return setError('Amount must be a number greater than 0.');
    onSave({ ...form, amount, category: (form.category || '').trim(), note: (form.note || '').trim() });
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={submit}>
        <h2>{entry.id ? 'Edit entry' : 'New entry'}</h2>

        <div className="type-switch">
          {Object.entries(TYPES).map(([k, t]) => (
            <button type="button" key={k} className={`type-btn ${k} ${form.type === k ? 'on' : ''}`} onClick={() => set('type', k)}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="form-grid">
          <label>
            Date
            <input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} required />
          </label>
          <label>
            Amount ({currency})
            <input
              ref={amountRef}
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              value={form.amount}
              onChange={(e) => set('amount', e.target.value)}
              placeholder="0"
              required
            />
          </label>
          <label className="span2">
            Category
            <input list={`cats-${form.type}`} value={form.category} onChange={(e) => set('category', e.target.value)} placeholder="Pick or type a category" />
            <datalist id={`cats-${form.type}`}>
              {categories[form.type].map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </label>
          <label className="span2">
            Note
            <input value={form.note} onChange={(e) => set('note', e.target.value)} placeholder="Optional" />
          </label>
        </div>

        {error && <div className="form-error">{error}</div>}

        <div className="modal-actions">
          {onDelete && (
            <button
              type="button"
              className="btn danger"
              onClick={() => window.confirm('Delete this entry?') && onDelete()}
            >
              Delete
            </button>
          )}
          <span className="spacer" />
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn primary">
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
