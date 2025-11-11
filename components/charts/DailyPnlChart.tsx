import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, Cell } from 'recharts';

interface DailyPnlChartProps {
  history: Record<string, number>;
}

const CustomTooltip: React.FC<any> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const data = payload[0];
    const pnl = Number(data.value);
    const color = pnl >= 0 ? 'text-green-400' : 'text-red-400';
    return (
      <div className="bg-gray-700/80 p-2 rounded-md border border-gray-600 text-xs">
        <p className="label">{`Data: ${label}`}</p>
        <p className={color}>{`L/P: ${pnl.toLocaleString('pt-BR', { style: 'currency', currency: 'USD' })}`}</p>
      </div>
    );
  }
  return null;
};


const DailyPnlChart: React.FC<DailyPnlChartProps> = ({ history }) => {
  const chartData = Object.entries(history)
    .map(([date, pnl]) => {
      // A data é 'YYYY-MM-DD' de UTC. Para evitar problemas de fuso horário na interpretação,
      // nós a tratamos como UTC e então formatamos para o fuso horário de destino.
      const [year, month, day] = date.split('-').map(Number);
      const utcDate = new Date(Date.UTC(year, month - 1, day));
      return {
        date: utcDate.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'Europe/Rome' }),
        pnl: Number(pnl),
        originalDate: date,
      };
    })
    .sort((a, b) => a.originalDate.localeCompare(b.originalDate))
    .slice(-15); // Exibe os últimos 15 dias para clareza

  if (!chartData || chartData.length === 0) {
    return (
        <>
            <h3 className="text-sm font-semibold text-gray-400 mb-2">Histórico de L/P Diário</h3>
            <div className="flex items-center justify-center h-full text-gray-500">
                Aguardando fechamento do primeiro dia...
            </div>
        </>
    );
  }
  
  const positiveColor = '#22c55e';
  const negativeColor = '#ef4444';

  return (
    <>
      <h3 className="text-sm font-semibold text-gray-400 mb-2">Histórico de L/P Diário</h3>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
          <XAxis
            dataKey="date"
            stroke="#4B5563"
            fontSize={12}
            tick={chartData.length > 7 ? false : true}
          />
          <YAxis
            orientation="right"
            stroke="#4B5563"
            fontSize={12}
            tickFormatter={(value) => `$${value}`}
            tickCount={5}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(75, 85, 99, 0.2)' }}/>
          <ReferenceLine y={0} stroke="#4B5563" />
          <Bar dataKey="pnl" isAnimationActive={false}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.pnl >= 0 ? positiveColor : negativeColor} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </>
  );
};

export default DailyPnlChart;