import React, { useEffect, useRef } from 'react';
import { LogEntry } from '../../types';

interface LogFeedWidgetProps {
  logs: LogEntry[];
}

const LogFeedWidget: React.FC<LogFeedWidgetProps> = ({ logs }) => {
    const endOfLogsRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        endOfLogsRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [logs]);

    const getLogColor = (type: LogEntry['type']) => {
        switch (type) {
            case 'SUCCESS': return 'text-green-400';
            case 'TRADE': return 'text-cyan-400';
            case 'ERROR': return 'text-red-400';
            default: return 'text-gray-400';
        }
    };

    return (
        <div className="flex flex-col h-full">
            <h3 className="text-sm font-semibold text-gray-400 mb-2 flex-shrink-0">Registro de Eventos</h3>
            <div className="overflow-y-auto flex-grow pr-2">
                {logs.map((log, index) => (
                    <div key={index} className="flex items-start space-x-2 text-xs mb-1">
                        <span className="font-mono text-gray-500 flex-shrink-0">
                            {new Date(log.time).toLocaleTimeString('pt-BR', { timeZone: 'Europe/Rome' })}
                        </span>
                        <p className={`flex-grow ${getLogColor(log.type)}`}>
                            {log.message}
                        </p>
                    </div>
                ))}
                <div ref={endOfLogsRef} />
            </div>
        </div>
    );
};

export default LogFeedWidget;