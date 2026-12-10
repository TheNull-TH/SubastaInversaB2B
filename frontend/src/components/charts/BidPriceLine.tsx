import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

interface DataPoint {
  x: number;
  amount: number;
  supplier: string;
  time: string;
}

interface BidPriceLineProps {
  data: DataPoint[];
  baseBudget: number;
  bestOffer: number;
}

export function BidPriceLine({ data, baseBudget, bestOffer }: BidPriceLineProps): React.ReactElement {
  const sortedData = React.useMemo(() => {
    return data
      .map((d, i) => ({ ...d, index: i }))
      .sort((a, b) => a.amount - b.amount)
      .map((d, i) => ({ ...d, rank: i + 1 }));
  }, [data]);

  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={sortedData} margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis
          dataKey="rank"
          tick={{ fontSize: 12, fill: '#64748b' }}
          axisLine={{ stroke: '#e2e8f0' }}
          label={{ value: 'Ranking', position: 'insideBottomRight', offset: -10, fill: '#64748b', fontSize: 12 }}
        />
        <YAxis
          domain={[0, baseBudget * 1.1]}
          tick={{ fontSize: 12, fill: '#64748b' }}
          axisLine={{ stroke: '#e2e8f0' }}
          tickFormatter={(v) => `$${v.toFixed(0)}`}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'white',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
          }}
          formatter={(value) => [`$${Number(value ?? 0).toFixed(2)}`, 'Monto']}
          labelFormatter={(label) => `Rank #${label}`}
        />
        {/* Budget line */}
        <ReferenceLine
          y={baseBudget}
          stroke="#3b82f6"
          strokeDasharray="5 5"
          label={{
            value: `Presupuesto $${baseBudget.toFixed(0)}`,
            position: 'insideTopRight',
            fill: '#3b82f6',
            fontSize: 11,
            fontWeight: 600,
          }}
        />
        {/* Best offer line */}
        <ReferenceLine
          y={bestOffer}
          stroke="#10b981"
          strokeDasharray="3 3"
          label={{
            value: `Oferta $${bestOffer.toFixed(0)}`,
            position: 'insideTopRight',
            fill: '#10b981',
            fontSize: 11,
            fontWeight: 600,
          }}
        />
        <Line
          type="monotone"
          dataKey="amount"
          stroke="#00288e"
          strokeWidth={2}
          dot={(props) => {
            const { cx, cy, payload } = props;
            return (
              <circle
                cx={cx}
                cy={cy}
                r={payload.rank === 1 ? 6 : 4}
                fill={payload.rank === 1 ? '#10b981' : '#00288e'}
                stroke={payload.rank === 1 ? '#10b981' : 'white'}
                strokeWidth={2}
              />
            );
          }}
          activeDot={{ r: 8, fill: '#10b981', stroke: '#065f46', strokeWidth: 2 }}
          name="Monto de Oferta"
        />
      </LineChart>
    </ResponsiveContainer>
  );
}