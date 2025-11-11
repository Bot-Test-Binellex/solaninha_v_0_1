import React from 'react';

interface SettingsWidgetProps {
  leverage: number;
  setLeverage: (leverage: number) => void;
}

const SettingsWidget: React.FC<SettingsWidgetProps> = ({ leverage, setLeverage }) => {
    const Toggle: React.FC<{ label: string; enabled: boolean }> = ({ label, enabled }) => (
        <div className="flex items-center justify-between">
            <span className="text-sm text-gray-300">{label}</span>
            <div className={`w-10 h-5 flex items-center rounded-full p-1 cursor-pointer ${enabled ? 'bg-cyan-500' : 'bg-gray-600'}`}>
                <div className={`bg-white w-3 h-3 rounded-full shadow-md transform duration-300 ease-in-out ${enabled ? 'translate-x-5' : ''}`}></div>
            </div>
        </div>
    );

  return (
    <div className="bg-gray-800 rounded-lg p-4 shadow-lg h-full">
      <h3 className="text-md font-semibold text-white mb-4">Configurações</h3>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-1">Risco por Trade</label>
          <div className="flex items-center bg-gray-700 rounded-md">
            <input type="text" value="3,0" readOnly className="w-full bg-transparent p-2 text-white font-mono" />
            <span className="text-gray-400 pr-3">%</span>
          </div>
        </div>
        <div>
          <label htmlFor="leverage-slider" className="flex justify-between text-sm font-medium text-gray-400 mb-1">
            <span>Alavancagem</span>
            <span className="font-mono text-cyan-400">{leverage}x</span>
          </label>
          <input
            id="leverage-slider"
            type="range"
            min="1"
            max="10"
            step="1"
            value={leverage}
            onChange={(e) => setLeverage(Number(e.target.value))}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
        </div>
        <div>
            <h4 className="text-sm font-medium text-gray-400 mb-2">Notificações</h4>
            <div className="space-y-2">
                <Toggle label="Telegram" enabled={true} />
                <Toggle label="E-mail" enabled={false} />
            </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsWidget;