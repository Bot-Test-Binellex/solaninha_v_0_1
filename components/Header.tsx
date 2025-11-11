
import React from 'react';
import { BotStatus } from '../types';

interface HeaderProps {
  status: BotStatus;
  capital: number;
  profitLoss: number;
  isConnected: boolean;
  dailyProfitLoss: number;
  startOfDayCapital: number;
  weeklyProfitLoss: number;
  startOfWeekCapital: number;
  monthlyProfitLoss: number;
  startOfMonthCapital: number;
  isBotRunning: boolean;
  toggleBot: () => void;
}

const StatusIndicator: React.FC<{ status: BotStatus }> = ({ status }) => {
  const statusConfig = {
    [BotStatus.IDLE]: { text: 'Ocioso', color: 'bg-gray-500' },
    [BotStatus.MONITORING]: { text: 'Monitorando', color: 'bg-blue-500' },
    [BotStatus.IN_POSITION]: { text: 'Em Posição', color: 'bg-green-500' },
  };

  const { text, color } = statusConfig[status];

  return (
    <div className="flex items-center space-x-2">
      <span className={`h-3 w-3 rounded-full ${color}`}></span>
      <span className="font-semibold text-white">{text}</span>
    </div>
  );
};

const ConnectionIndicator: React.FC<{ isConnected: boolean }> = ({ isConnected }) => {
    const text = isConnected ? 'Conectado' : 'Offline';
    const color = isConnected ? 'bg-green-500' : 'bg-red-500';
    return (
        <div className="flex items-center space-x-2">
          <span className={`h-3 w-3 rounded-full ${color} ${!isConnected && 'animate-pulse'}`}></span>
          <span className="font-semibold text-white">{text}</span>
        </div>
    );
};

const Header: React.FC<HeaderProps> = ({ status, capital, profitLoss, isConnected, dailyProfitLoss, startOfDayCapital, weeklyProfitLoss, startOfWeekCapital, monthlyProfitLoss, startOfMonthCapital, isBotRunning, toggleBot }) => {
  const totalPnlColor = profitLoss >= 0 ? 'text-green-400' : 'text-red-400';
  const dailyPnlColor = dailyProfitLoss >= 0 ? 'text-green-400' : 'text-red-400';
  const weeklyPnlColor = weeklyProfitLoss >= 0 ? 'text-green-400' : 'text-red-400';
  const monthlyPnlColor = monthlyProfitLoss >= 0 ? 'text-green-400' : 'text-red-400';

  const dailyPnlPercent = startOfDayCapital > 0 ? (dailyProfitLoss / startOfDayCapital) * 100 : 0;
  const weeklyPnlPercent = startOfWeekCapital > 0 ? (weeklyProfitLoss / startOfWeekCapital) * 100 : 0;
  const monthlyPnlPercent = startOfMonthCapital > 0 ? (monthlyProfitLoss / startOfMonthCapital) * 100 : 0;

  return (
    <header className="bg-gray-800/80 backdrop-blur-sm sticky top-0 z-10 p-4 shadow-lg border-b border-gray-700">
      <div className="container mx-auto flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          <h1 className="text-xl md:text-2xl font-bold text-white">Bot de Trading de Sol</h1>
        </div>
        <div className="flex items-center space-x-4 md:space-x-6 text-sm">
          <div className="hidden md:flex flex-col items-end">
            <span className="text-gray-400 uppercase text-xs">Capital</span>
            <span className="font-mono font-semibold">${capital.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          <div className="hidden md:flex flex-col items-end">
            <span className="text-gray-400 uppercase text-xs">L/P Total</span>
            <span className={`font-mono font-semibold ${totalPnlColor}`}>${profitLoss.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          <div className="hidden md:flex flex-col items-end">
            <span className="text-gray-400 uppercase text-xs">L/P Hoje</span>
            <span className={`font-mono font-semibold ${dailyPnlColor}`}>
                {dailyProfitLoss.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'always' })}
                <span className="text-xs ml-1">({dailyPnlPercent.toFixed(2)}%)</span>
            </span>
          </div>
           <div className="hidden md:flex flex-col items-end">
            <span className="text-gray-400 uppercase text-xs">L/P Semana</span>
            <span className={`font-mono font-semibold ${weeklyPnlColor}`}>
                {weeklyProfitLoss.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'always' })}
                <span className="text-xs ml-1">({weeklyPnlPercent.toFixed(2)}%)</span>
            </span>
          </div>
          <div className="hidden md:flex flex-col items-end">
            <span className="text-gray-400 uppercase text-xs">L/P Mês</span>
            <span className={`font-mono font-semibold ${monthlyPnlColor}`}>
                {monthlyProfitLoss.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'always' })}
                <span className="text-xs ml-1">({monthlyPnlPercent.toFixed(2)}%)</span>
            </span>
          </div>
           <div className="flex flex-col items-end">
            <span className="text-gray-400 uppercase text-xs">Bot</span>
            <StatusIndicator status={status} />
          </div>
           <div className="flex flex-col items-end">
            <span className="text-gray-400 uppercase text-xs">Feed</span>
            <ConnectionIndicator isConnected={isConnected} />
          </div>
           <button
            onClick={toggleBot}
            className={`px-4 py-1.5 text-xs font-bold rounded-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-opacity-75 ${
                isBotRunning 
                ? 'bg-red-600/80 hover:bg-red-500/80 text-white focus:ring-red-400' 
                : 'bg-green-600/80 hover:bg-green-500/80 text-white focus:ring-green-400'
            }`}
        >
            {isBotRunning ? 'Parar Bot' : 'Iniciar Bot'}
        </button>
        </div>
      </div>
    </header>
  );
};

export default Header;