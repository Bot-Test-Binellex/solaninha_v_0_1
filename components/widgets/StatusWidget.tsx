import React from 'react';
import { BotState, Position } from '../../types';

interface StatusWidgetProps {
  botState: BotState;
  position: Position | null;
  currentPrice: number;
}

const CheckIcon: React.FC<{ checked: boolean }> = ({ checked }) => {
  const color = checked ? 'text-green-400' : 'text-gray-600';
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className={`h-6 w-6 transition-colors ${color}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
};

const StatusItem: React.FC<{ label: string; value: string; isMet: boolean }> = ({ label, value, isMet }) => {
    return (
        <div className="flex items-center justify-between py-2 border-b border-gray-700/50">
            <div className="flex items-center space-x-3">
                <CheckIcon checked={isMet} />
                <div>
                    <p className="text-sm font-medium text-gray-300">{label}</p>
                    <p className={`text-xs font-mono ${isMet ? 'text-green-400' : 'text-yellow-400'}`}>{value}</p>
                </div>
            </div>
        </div>
    );
};


const StatusWidget: React.FC<StatusWidgetProps> = ({ botState, position, currentPrice }) => {
  const isEmaMet = botState.emaSignal === 'CROSS_ABOVE';
  const isSentimentMet = botState.sentimentSignal === 'BULLISH';
  const isPsarMet = botState.psarSignal === 'ABOVE';
  const canEnter = isEmaMet && isSentimentMet && isPsarMet;

  const renderPositionInfo = () => {
    if (!position) return null;

    const BINANCE_FEE_RATE = 0.001; // 0.1%
    const grossPnl = (currentPrice - position.entryPrice) * position.size;
    const entryValue = position.entryPrice * position.size;
    const entryFee = entryValue * BINANCE_FEE_RATE;
    const totalEstimatedFees = entryFee * 2;
    const pnl = grossPnl - totalEstimatedFees;

    const margin = (position.entryPrice * position.size) / position.leverage;
    const pnlPercent = margin > 0 ? (pnl / margin) * 100 : 0;
    const pnlColor = pnl >= 0 ? 'text-green-400' : 'text-red-400';
    
    return (
      <div className="mt-4 flex flex-col space-y-2">
        <div className={`p-3 rounded-md text-center font-bold ${pnl >= 0 ? 'bg-green-500/20' : 'bg-red-500/20'}`}>
            <span className="text-gray-400 text-xs font-normal block uppercase">L/P Não Realizado</span>
            <span className={`text-lg ${pnlColor}`}>
                {pnl.toLocaleString('pt-BR', { style: 'currency', currency: 'USD' })}
                <span className="text-sm ml-1">({pnlPercent.toFixed(2)}%)</span>
            </span>
        </div>
      </div>
    );
  };
  
  const renderEntrySignal = () => (
    <div className={`mt-4 p-3 rounded-md text-center font-bold text-lg ${canEnter ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
      {canEnter ? 'SINAL DE COMPRA ATIVO' : 'AGUARDANDO SINAL'}
    </div>
  );

  return (
    <div className="bg-gray-800 rounded-lg p-4 shadow-lg h-full flex flex-col">
      <h3 className="text-md font-semibold text-white mb-3">
        {position ? 'Controle de Posição' : 'Sinais de Curto Prazo'}
      </h3>
      <div className="flex-grow space-y-1">
        <StatusItem label="Tendência (MME)" value="MME 9 > MME 21" isMet={isEmaMet} />
        <StatusItem label="Sentimento (AO)" value="Oscilador > 0" isMet={isSentimentMet} />
        <StatusItem label="Preço vs. SAR" value="Preço > SAR" isMet={isPsarMet} />
      </div>
      {position ? renderPositionInfo() : renderEntrySignal()}
    </div>
  );
};

export default StatusWidget;