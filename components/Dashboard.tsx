
import React from 'react';
import { Candle, Indicators, Position, LogEntry, BotState } from '../types';
import MainPriceChart from './charts/MainPriceChart';
import IndicatorChart from './charts/IndicatorChart';
import StatusWidget from './widgets/StatusWidget';
import PositionWidget from './widgets/PositionWidget';
import LogFeedWidget from './widgets/LogFeedWidget';
import SettingsWidget from './widgets/SettingsWidget';
import DailyPnlChart from './charts/DailyPnlChart';

interface DashboardProps {
  candles: Candle[];
  indicators: Indicators;
  position: Position | null;
  logs: LogEntry[];
  botState: BotState;
  leverage: number;
  setLeverage: (leverage: number) => void;
  dailyProfitLossHistory: Record<string, number>;
  currentPrice: number;
}

const Dashboard: React.FC<DashboardProps> = ({ candles, indicators, position, logs, botState, leverage, setLeverage, dailyProfitLossHistory, currentPrice }) => {
  
  return (
    <div className="grid grid-cols-12 grid-rows-6 gap-4 sm:gap-6 h-[calc(100vh-120px)]">
      <div className="col-span-12 lg:col-span-9 row-span-4 flex flex-col bg-gray-800 rounded-lg p-4 shadow-lg">
        <MainPriceChart data={candles} ema9={indicators.ema9} ema21={indicators.ema21} sar={indicators.parabolicSAR} />
      </div>

      <div className="col-span-12 lg:col-span-3 row-span-4 flex flex-col space-y-4 sm:space-y-6">
        <StatusWidget 
            botState={botState}
            position={position}
            currentPrice={currentPrice}
        />
        {position ? (
          <PositionWidget position={position} currentPrice={currentPrice} />
        ) : (
          <SettingsWidget leverage={leverage} setLeverage={setLeverage} />
        )}
      </div>

      <div className="col-span-12 lg:col-span-3 row-span-2 flex flex-col bg-gray-800 rounded-lg p-4 shadow-lg">
        <IndicatorChart 
            data={indicators.rsi} 
            dataKey="value"
            name="Índice de Força Relativa (RSI)"
            domain={[0, 100]}
            refLines={[
                {y: 70, stroke: 'rgba(239, 68, 68, 0.5)', label: 'Sobrecompra'},
                {y: 30, stroke: 'rgba(52, 211, 153, 0.5)', label: 'Sobrevenda'},
            ]}
         />
      </div>

      <div className="col-span-12 lg:col-span-3 row-span-2 flex flex-col bg-gray-800 rounded-lg p-4 shadow-lg">
        <DailyPnlChart history={dailyProfitLossHistory} />
      </div>

      <div className="col-span-12 lg:col-span-3 row-span-2 flex flex-col bg-gray-800 rounded-lg p-4 shadow-lg">
        <IndicatorChart 
            data={indicators.stochRSI} 
            dataKey="value"
            name="RSI Estocástico"
            domain={[0, 100]}
            refLines={[
                {y: 80, stroke: 'rgba(239, 68, 68, 0.5)', label: 'Sobrecompra'},
                {y: 20, stroke: 'rgba(52, 211, 153, 0.5)', label: 'Sobrevenda'},
            ]}
        />
      </div>
      
      <div className="col-span-12 lg:col-span-3 row-span-2 flex flex-col bg-gray-800 rounded-lg p-4 shadow-lg">
        <LogFeedWidget logs={logs} />
      </div>
    </div>
  );
};

export default Dashboard;