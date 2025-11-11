import React from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { IndicatorValue } from '../../types';

interface IndicatorChartProps {
  data: IndicatorValue[];
  dataKey: string;
  name: string;
  domain: [number | 'auto', number | 'auto'];
  refLines?: { y: number; stroke: string; label: string }[];
  useBipolarGradient?: boolean;
  positiveColor?: string;
  negativeColor?: string;
}

const CustomTooltip: React.FC<any> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const data = payload[0];
    return (
      <div className="bg-gray-700/80 p-2 rounded-md border border-gray-600 text-xs">
        <p className="label">{`Hora: ${new Date(label).toLocaleTimeString('pt-BR', { timeZone: 'Europe/Rome' })}`}</p>
        <p style={{ color: data.color }}>{`${data.name}: ${Number(data.value).toFixed(2)}`}</p>
      </div>
    );
  }
  return null;
};

const IndicatorChart: React.FC<IndicatorChartProps> = ({ 
    data, 
    dataKey, 
    name, 
    domain, 
    refLines, 
    useBipolarGradient = false,
    positiveColor = '#22c55e',
    negativeColor = '#ef4444' 
}) => {

    if (!data || data.length === 0) {
        return <div className="flex items-center justify-center h-full text-gray-500">Carregando dados de {name}...</div>;
    }

    const gradientId = `bipolar-gradient-${name.replace(/\s/g, '')}`;
    const singleGradientId = `single-gradient-${name.replace(/\s/g, '')}`;
    
    let offset = 0.5;
    if (useBipolarGradient) {
        const dataValues = data.map(i => i.value).filter(v => v !== undefined && v !== null) as number[];
        if (dataValues.length > 0) {
            const dataMax = Math.max(...dataValues);
            const dataMin = Math.min(...dataValues);
            if (dataMax <= 0) {
                offset = 0;
            } else if (dataMin >= 0) {
                offset = 1;
            } else {
                offset = dataMax / (dataMax - dataMin);
            }
        }
    }

  return (
    <>
      <h3 className="text-sm font-semibold text-gray-400 mb-2">{name}</h3>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
          <defs>
            {useBipolarGradient ? (
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset={offset} stopColor={positiveColor} stopOpacity={0.6}/>
                <stop offset={offset} stopColor={negativeColor} stopOpacity={0.6}/>
              </linearGradient>
            ) : (
              <linearGradient id={singleGradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#22d3ee" stopOpacity={0}/>
              </linearGradient>
            )}
          </defs>
          <XAxis
            dataKey="time"
            tickFormatter={(time) => new Date(time).toLocaleTimeString('pt-BR', { timeZone: 'Europe/Rome' })}
            stroke="#4B5563"
            fontSize={12}
            tick={false}
          />
          <YAxis
            orientation="right"
            domain={domain}
            stroke="#4B5563"
            fontSize={12}
            tickCount={5}
          />
          <Tooltip content={<CustomTooltip />} />
          { (useBipolarGradient || (domain[0]!=='auto' && domain[0] < 0)) && <ReferenceLine y={0} stroke="#4B5563" strokeDasharray="3 3" /> }
          {refLines?.map(line => (
             <ReferenceLine key={line.label} {...line} strokeDasharray="3 3" />
          ))}

          <Area 
            type="monotone" 
            dataKey={dataKey} 
            stroke={useBipolarGradient ? 'rgba(156, 163, 175, 0.5)' : '#22d3ee'} 
            fill={useBipolarGradient ? `url(#${gradientId})` : `url(#${singleGradientId})`}
            name={name} 
            isAnimationActive={false} 
          />
        </AreaChart>
      </ResponsiveContainer>
    </>
  );
};

export default IndicatorChart;