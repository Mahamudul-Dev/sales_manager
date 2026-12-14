import { fmtPct } from '../lib/format.js';

export function StatTile({ label, value, sub, delta, goodWhenUp = true, tone }) {
  let deltaEl = null;
  if (delta !== undefined) {
    const isNum = delta !== null && Number.isFinite(delta);
    const good = isNum && delta !== 0 && (delta > 0) === goodWhenUp;
    const bad = isNum && delta !== 0 && !good;
    deltaEl = (
      <span className={`delta ${good ? 'good' : bad ? 'bad' : ''}`}>
        {isNum ? (delta > 0 ? '▲ ' : delta < 0 ? '▼ ' : '') : ''}
        {fmtPct(delta)}
      </span>
    );
  }
  return (
    <div className={`tile ${tone || ''}`}>
      <div className="tile-label">{label}</div>
      <div className="tile-value">{value}</div>
      <div className="tile-sub">
        {deltaEl}
        {sub && <span>{sub}</span>}
      </div>
    </div>
  );
}

export function TypeBadge({ type }) {
  const label = { sale: 'Sale', expense: 'Expense', invest: 'Investment' }[type];
  return (
    <span className={`badge ${type}`}>
      <i className={`swatch ${type}`} />
      {label}
    </span>
  );
}

export function Segmented({ value, options, onChange }) {
  return (
    <div className="segmented">
      {options.map((o) => (
        <button key={o.value} className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ProfitText({ value, money }) {
  return <span className={value > 0 ? 'pos' : value < 0 ? 'neg' : ''}>{money(value, { sign: true })}</span>;
}
