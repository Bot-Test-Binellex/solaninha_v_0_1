
import React from 'react';
import { useRealtimeMarketData } from './hooks/useRealtimeMarketData';
import Header from './components/Header';
import Dashboard from './components/Dashboard';

const App: React.FC = () => {
  const marketData = useRealtimeMarketData();

  return (
    <div className="min-h-screen bg-gray-900 font-sans">
      <Header 
        status={marketData.botState.status} 
        capital={marketData.capital} 
        profitLoss={marketData.profitLoss}
        isConnected={marketData.isConnected}
        dailyProfitLoss={marketData.dailyProfitLoss}
        startOfDayCapital={marketData.startOfDayCapital}
        weeklyProfitLoss={marketData.weeklyProfitLoss}
        startOfWeekCapital={marketData.startOfWeekCapital}
        monthlyProfitLoss={marketData.monthlyProfitLoss}
        startOfMonthCapital={marketData.startOfMonthCapital}
        isBotRunning={marketData.isBotRunning}
        toggleBot={marketData.toggleBot}
      />
      <main className="p-4 sm:p-6 lg:p-8">
        <Dashboard {...marketData} />
      </main>
    </div>
  );
};

export default App;