import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, Cell,
} from 'recharts';

// Validated categorical slots 1-3 (blue, orange, aqua) and blue<->red diverging poles.
export const COLORS = {
  sales: '#257de0',
  expense: '#f47230',
  invest: '#00b894',
  profit: '#1b64be',
  loss: '#ec4647',
  grid: '#e7e7e7',
  axis: '#c2c2c2',
  ink2: '#666666',
};

const axisProps = {
  tick: { fill: COLORS.ink2, fontSize: 12 },
  axisLine: { stroke: COLORS.axis },
  tickLine: false,
};

function ChartTooltip({ active, payload, label, money, rows }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="chart-tip">
      <div className="chart-tip-title">{d.longLabel || label}</div>
      {rows.map((r) => (
        <div className="chart-tip-row" key={r.key}>
          <i className="swatch" style={{ background: r.color(d) }} />
          <span>{r.label(d)}</span>
          <b>{money(d[r.key], { sign: r.key === 'profit' })}</b>
        </div>
      ))}
    </div>
  );
}

export function Legend({ items }) {
  return (
    <div className="legend">
      {items.map((i) => (
        <span key={i.label}>
          <i className="swatch" style={{ background: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  );
}

/** Grouped bars: sales vs expenses per period. */
export function CompareChart({ data, money, height = 260, onSelect, selectedKey }) {
  const op = (d) => (selectedKey && d.key !== selectedKey ? 0.45 : 1);
  return (
    <>
      <Legend items={[{ label: 'Sales', color: COLORS.sales }, { label: 'Expenses', color: COLORS.expense }]} />
      <ResponsiveContainer width="100%" height={height}>
        <BarChart onClick={(s) => onSelect && s?.activePayload?.[0] && onSelect(s.activePayload[0].payload.key)} style={{ cursor: onSelect ? 'pointer' : undefined }} data={data} barGap={2} barCategoryGap="22%" margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={COLORS.grid} />
          <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={8} />
          <YAxis {...axisProps} axisLine={false} tickFormatter={money.compact} width={64} />
          <Tooltip
            cursor={{ fill: 'rgba(11,11,11,0.05)' }}
            content={
              <ChartTooltip
                money={money}
                rows={[
                  { key: 'sales', label: () => 'Sales', color: () => COLORS.sales },
                  { key: 'expense', label: () => 'Expenses', color: () => COLORS.expense },
                  { key: 'profit', label: (d) => (d.profit < 0 ? 'Loss' : 'Profit'), color: (d) => (d.profit < 0 ? COLORS.loss : COLORS.profit) },
                ]}
              />
            }
          />
          <Bar dataKey="sales" fill={COLORS.sales} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false}>
            {data.map((d) => <Cell key={d.key} fillOpacity={op(d)} />)}
          </Bar>
          <Bar dataKey="expense" fill={COLORS.expense} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false}>
            {data.map((d) => <Cell key={d.key} fillOpacity={op(d)} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </>
  );
}

/** Diverging bars: profit (blue, up) / loss (red, down) per period. */
export function ProfitChart({ data, money, height = 220, onSelect, selectedKey }) {
  const op = (d) => (selectedKey && d.key !== selectedKey ? 0.45 : 1);
  return (
    <>
      <Legend items={[{ label: 'Profit', color: COLORS.profit }, { label: 'Loss', color: COLORS.loss }]} />
      <ResponsiveContainer width="100%" height={height}>
        <BarChart onClick={(s) => onSelect && s?.activePayload?.[0] && onSelect(s.activePayload[0].payload.key)} style={{ cursor: onSelect ? 'pointer' : undefined }} data={data} barCategoryGap="22%" margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={COLORS.grid} />
          <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={8} />
          <YAxis {...axisProps} axisLine={false} tickFormatter={money.compact} width={64} />
          <ReferenceLine y={0} stroke={COLORS.axis} />
          <Tooltip
            cursor={{ fill: 'rgba(11,11,11,0.05)' }}
            content={
              <ChartTooltip
                money={money}
                rows={[
                  { key: 'sales', label: () => 'Sales', color: () => COLORS.sales },
                  { key: 'expense', label: () => 'Expenses', color: () => COLORS.expense },
                  { key: 'profit', label: (d) => (d.profit < 0 ? 'Loss' : 'Profit'), color: (d) => (d.profit < 0 ? COLORS.loss : COLORS.profit) },
                ]}
              />
            }
          />
          {/* Recharts mirrors the radius for negative bars, so the rounded end always faces away from 0. */}
          <Bar dataKey="profit" maxBarSize={36} radius={[4, 4, 0, 0]} isAnimationActive={false}>
            {data.map((d) => (
              <Cell key={d.key} fill={d.profit < 0 ? COLORS.loss : COLORS.profit} fillOpacity={op(d)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </>
  );
}

/** Horizontal share bars (single hue) for category breakdowns. */
export function BreakdownBars({ items, money, color }) {
  const total = items.reduce((s, i) => s + i.value, 0);
  const max = items[0]?.value || 1;
  if (!items.length) return <div className="empty">No data in this period.</div>;
  return (
    <div className="breakdown">
      {items.map((i) => (
        <div className="breakdown-row" key={i.name} title={`${i.name}: ${money(i.value)}`}>
          <span className="breakdown-name">{i.name}</span>
          <span className="breakdown-track">
            <span className="breakdown-fill" style={{ width: `${(i.value / max) * 100}%`, background: color }} />
          </span>
          <span className="breakdown-val">{money(i.value)}</span>
          <span className="breakdown-pct">{total ? ((i.value / total) * 100).toFixed(0) : 0}%</span>
        </div>
      ))}
    </div>
  );
}
