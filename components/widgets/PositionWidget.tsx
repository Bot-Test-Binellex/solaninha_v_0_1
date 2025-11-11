import React from 'react';
import { Position } from '../../types';

interface PositionWidgetProps {
  position: Position;
  currentPrice: number;
}

const PositionWidget: React.FC<PositionWidgetProps> = ({ position, currentPrice }) => {
  const { entryPrice, size, trailingStopLoss, leverage } = position;

  const Detail: React.FC<{ label: string; value: React.ReactNode}> = ({label, value}) => (
      <div className="flex justify-between items-baseline py-2 border-b border-gray-700/50">
        <span className="text-sm text-gray-400">{label}</span>
        <span className="font-mono text-white text-base">{value}</span>
      </div>
  );

  return (
    <div className="bg-gray-800 rounded-lg p-4 shadow-lg flex flex-col h-full">
      <h3 className="text-md font-semibold text-white mb-3">Detalhes da Posição</h3>
      <div className="space-y-2 flex-grow">
        <Detail label="Preço de Entrada" value={`$${entryPrice.toFixed(2)}`} />
        <Detail label="Preço Atual" value={`$${currentPrice.toFixed(2)}`} />
        <Detail label="Stop Móvel (Trailing)" value={`$${trailingStopLoss.toFixed(2)}`} />
        <Detail label="Alavancagem" value={`${leverage}x`} />
        <Detail label="Tamanho da Posição" value={`${size.toFixed(4)} SOL`} />
      </div>
    </div>
  );
};

export default PositionWidget;