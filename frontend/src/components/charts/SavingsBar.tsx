import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface SavingsBarProps {
  monthlyData: { month: string; savings: number }[];
  totalSavings: number;
}

export function SavingsBar({ monthlyData, totalSavings }: SavingsBarProps): React.ReactElement {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-6">
      <h2 className="text-sm font-bold text-slate-900 mb-1">Ahorro Mensual</h2>
      <p className="text-xs text-slate-500 mb-4">Resumen de ahorros generados por licitaciones cerradas</p>
      <div>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={{ stroke: '#e2e8f0' }} />
            <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={{ stroke: '#e2e8f0' }} tickFormatter={(v) => `$${v}`} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'white',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
              }}
              formatter={(value) => [`$${Number(value ?? 0).toFixed(0)}`, 'Ahorro']}
            />
            <Bar dataKey="savings" name="Ahorro" radius={[4, 4, 0, 0]}>
              {monthlyData.map((entry, index) => (
                <Cell key={entry.month} fill={index === monthlyData.length - 1 ? '#00288e' : '#b8c4ff'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
          <span className="text-xs font-semibold text-slate-500">Total Acumulado</span>
          <span className="text-sm font-bold text-blue-900">${totalSavings.toLocaleString('en-US')} USD</span>
        </div>
      </div>
    </div>
  );
}