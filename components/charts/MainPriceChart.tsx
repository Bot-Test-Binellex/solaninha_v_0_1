import React from 'react';
import { Line, ComposedChart, XAxis, YAxis, Tooltip, ResponsiveContainer, Area, Scatter } from 'recharts';
import { Candle, SARValue } from '../../types';

interface MainPriceChartProps {
  data: Candle[];
  ema9: { time: number; value: number | undefined }[];
  ema21: { time: number; value: number | undefined }[];
  sar: SARValue[];
}

const CustomTooltip: React.FC<any> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-gray-700/80 p-2 rounded-md border border-gray-600 text-xs">
        <p className="label">{`Hora: ${new Date(label).toLocaleTimeString('pt-BR', { timeZone: 'Europe/Rome' })}`}</p>
        <p className="text-white">{`A: ${data.open.toFixed(2)} M: ${data.high.toFixed(2)} m: ${data.low.toFixed(2)} F: ${data.close.toFixed(2)}`}</p>
        {payload.map(p => {
           if (!p.name || p.value === undefined || p.value === null) {
                return null;
           }
           const value = Array.isArray(p.value) 
              ? `${Number(p.value[0]).toFixed(2)} - ${Number(p.value[1]).toFixed(2)}` 
              : Number(p.value).toFixed(2);
           return <p key={p.name} style={{ color: p.color }}>{`${p.name}: ${value}`}</p>;
        })}
      </div>
    );
  }
  return null;
};


const MainPriceChart: React.FC<MainPriceChartProps> = ({ data, ema9, ema21, sar }) => {
  
  const chartData = data.map((d, i) => ({
    ...d,
    highLow: [d.low, d.high],
    ema9: ema9[i]?.value,
    ema21: ema21[i]?.value,
    sar: sar[i]?.value,
  }));
    
  if (data.length === 0) {
    return <div className="flex items-center justify-center h-full text-gray-500">Aguardando dados do mercado em tempo real...</div>;
  }
  
  const yDomain = data.length > 1 ? [
    Math.min(...data.map(d => d.low)) * 0.995,
    Math.max(...data.map(d => d.high)) * 1.005,
  ] : [data[0].low * 0.995, data[0].high * 1.005];

  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={chartData} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
        <defs>
            <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#22d3ee" stopOpacity={0}/>
            </linearGradient>
        </defs>
        <XAxis
          dataKey="time"
          tickFormatter={(time) => new Date(time).toLocaleTimeString('pt-BR', { timeZone: 'Europe/Rome' })}
          stroke="#4B5563"
          fontSize={12}
        />
        <YAxis
          orientation="right"
          domain={yDomain}
          tickFormatter={(price) => `$${Number(price).toLocaleString('pt-BR', {minimumFractionDigits: 0, maximumFractionDigits: 0})}`}
          stroke="#4B5563"
          fontSize={12}
        />
        <Tooltip content={<CustomTooltip />} />

        <Area type="monotone" dataKey="highLow" stroke="#4B5563" fill="url(#priceGradient)" isAnimationActive={false} name="Faixa de Preço" />
        <Line type="monotone" dataKey="close" stroke="#e5e7eb" dot={false} strokeWidth={1} name="Fechamento" isAnimationActive={false}/>

        <Line type="monotone" dataKey="ema9" stroke="#38bdf8" dot={false} strokeWidth={2} name="MME 9" isAnimationActive={false}/>
        <Line type="monotone" dataKey="ema21" stroke="#facc15" dot={false} strokeWidth={2} name="MME 21" isAnimationActive={false}/>
        <Scatter dataKey="sar" fill="#a78bfa" shape="cross" name="SAR Parabólico" />
      </ComposedChart>
    </ResponsiveContainer>
  );
};

export default MainPriceChart;