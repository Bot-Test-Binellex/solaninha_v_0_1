
import { useState, useEffect, useRef, useCallback } from 'react';
import { Candle, Indicators, Position, LogEntry, BotState, BotStatus } from '../types';
import { calculateEMA, calculateRSI, calculateStochRSI, calculateParabolicSAR, calculateATR, calculateAwesomeOscillator } from '../services/indicatorService';

// --- Persistence ---
const STORAGE_KEY = 'tradingBotState';

interface PersistedState {
  candles: Candle[];
  position: Position | null;
  logs: LogEntry[];
  capital: number;
  profitLoss: number;
  startOfDayCapital: number;
  currentDay: string;
  startOfWeekCapital: number;
  currentWeek: string;
  startOfMonthCapital: number;
  currentMonth: string;
  leverage: number;
  dailyProfitLossHistory: Record<string, number>;
  isBotRunning?: boolean;
}

// Configs (needed for defaults in sanitization)
const INITIAL_CAPITAL = 1000;
const INITIAL_LEVERAGE = 5;

// --- Helper Functions ---
const getWeekIdentifier = (date: Date): string => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${weekNo}`;
};

const getMonthIdentifier = (date: Date): string => {
    const year = date.getUTCFullYear();
    const month = (date.getUTCMonth() + 1).toString().padStart(2, '0');
    return `${year}-${month}`;
};
// --- End Helper Functions ---

const sanitizeState = (state: any): PersistedState => {
    const sanitized: Partial<PersistedState> = {};

    // Validate capital and related P/L values
    sanitized.capital = typeof state.capital === 'number' && isFinite(state.capital) ? state.capital : INITIAL_CAPITAL;
    sanitized.profitLoss = typeof state.profitLoss === 'number' && isFinite(state.profitLoss) ? state.profitLoss : 0;
    sanitized.startOfDayCapital = typeof state.startOfDayCapital === 'number' && isFinite(state.startOfDayCapital) ? state.startOfDayCapital : sanitized.capital;
    sanitized.startOfWeekCapital = typeof state.startOfWeekCapital === 'number' && isFinite(state.startOfWeekCapital) ? state.startOfWeekCapital : sanitized.capital;
    sanitized.startOfMonthCapital = typeof state.startOfMonthCapital === 'number' && isFinite(state.startOfMonthCapital) ? state.startOfMonthCapital : sanitized.capital;

    // Validate history and identifiers
    const history = state.dailyProfitLossHistory;
    sanitized.dailyProfitLossHistory = (typeof history === 'object' && history !== null && !Array.isArray(history)) 
        ? Object.entries(history).reduce((acc, [key, value]) => {
            if (typeof value === 'number' && isFinite(value)) {
                acc[key] = value;
            }
            return acc;
        }, {} as Record<string, number>)
        : {};
        
    sanitized.currentDay = typeof state.currentDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(state.currentDay) ? state.currentDay : new Date().toISOString().slice(0, 10);
    sanitized.currentWeek = typeof state.currentWeek === 'string' ? state.currentWeek : getWeekIdentifier(new Date());
    sanitized.currentMonth = typeof state.currentMonth === 'string' && /^\d{4}-\d{2}$/.test(state.currentMonth) ? state.currentMonth : getMonthIdentifier(new Date());

    // Validate bot settings
    sanitized.leverage = typeof state.leverage === 'number' && state.leverage >= 1 && state.leverage <= 10 ? state.leverage : INITIAL_LEVERAGE;
    sanitized.isBotRunning = typeof state.isBotRunning === 'boolean' ? state.isBotRunning : false;

    // Validate arrays and objects, with basic structure checks
    sanitized.candles = Array.isArray(state.candles) && state.candles.every(c => c && typeof c.time === 'number' && typeof c.close === 'number') ? state.candles : [];
    sanitized.logs = Array.isArray(state.logs) && state.logs.every(l => l && typeof l.message === 'string' && typeof l.time === 'number') ? state.logs : [];
    
    // Validate position can be tricky, check for at least one key property
    sanitized.position = (typeof state.position === 'object' && state.position !== null && typeof state.position.entryPrice === 'number') ? state.position : null;

    return sanitized as PersistedState;
};

const loadState = (): PersistedState | undefined => {
  try {
    const serializedState = localStorage.getItem(STORAGE_KEY);
    if (serializedState === null) {
      return undefined;
    }
    
    const parsedState = JSON.parse(serializedState);
    if (typeof parsedState !== 'object' || parsedState === null) {
        console.warn("Stored state is not a valid object, resetting.");
        localStorage.removeItem(STORAGE_KEY);
        return undefined;
    }
    
    return sanitizeState(parsedState);

  } catch (error) {
    console.error("Could not load and parse state from localStorage, resetting state.", error);
    localStorage.removeItem(STORAGE_KEY);
    return undefined;
  }
};

const persistedState = loadState();
// --- End Persistence ---

// Configs
const WEBSOCKET_URL = 'wss://stream.binance.com:9443/ws/solusdt@trade';
const CANDLE_INTERVAL_SECONDS = 300; // 5 minutos
const MAX_CANDLES = 288; // 24 horas de candles de 5m (24 * 60 / 5)
const RISK_PERCENTAGE = 0.03; // 3%
const BINANCE_FEE_RATE = 0.001; // 0.1%

// Strategy Configs
const SHORT_EMA_PERIOD = 9;
const LONG_EMA_PERIOD = 21;
const RSI_PERIOD = 14;


// Binance WebSocket tick format
interface BinanceTick {
  p: string; // Price
  T: number; // Trade time
}

interface AggregatedCandle {
  open: number | null;
  high: number;
  low: number;
  close: number;
  startTime: number;
}

export const useRealtimeMarketData = () => {
    const [candles, setCandles] = useState<Candle[]>(persistedState?.candles || []);
    const [indicators, setIndicators] = useState<Indicators>({ ema9: [], ema21: [], rsi: [], stochRSI: [], atr: [], parabolicSAR: [], awesomeOscillator: [] });
    const [position, setPosition] = useState<Position | null>(persistedState?.position || null);
    const [logs, setLogs] = useState<LogEntry[]>(persistedState?.logs || []);
    const [botState, setBotState] = useState<BotState>({ status: BotStatus.IDLE, emaSignal: 'WAIT', sentimentSignal: 'WAIT', psarSignal: 'WAIT' });
    const [capital, setCapital] = useState(persistedState?.capital ?? INITIAL_CAPITAL);
    const [profitLoss, setProfitLoss] = useState(persistedState?.profitLoss ?? 0);
    const [startOfDayCapital, setStartOfDayCapital] = useState(persistedState?.startOfDayCapital ?? INITIAL_CAPITAL);
    const [startOfWeekCapital, setStartOfWeekCapital] = useState(persistedState?.startOfWeekCapital ?? INITIAL_CAPITAL);
    const [startOfMonthCapital, setStartOfMonthCapital] = useState(persistedState?.startOfMonthCapital ?? INITIAL_CAPITAL);
    const [isConnected, setIsConnected] = useState(false);
    const [leverage, setLeverage] = useState(persistedState?.leverage ?? INITIAL_LEVERAGE);
    const [dailyProfitLossHistory, setDailyProfitLossHistory] = useState(persistedState?.dailyProfitLossHistory ?? {});
    const [isHistoryLoaded, setIsHistoryLoaded] = useState(false);
    const [currentPrice, setCurrentPrice] = useState(persistedState?.candles?.[persistedState.candles.length - 1]?.close || 0);
    const [isBotRunning, setIsBotRunning] = useState(persistedState?.isBotRunning ?? false);

    const positionRef = useRef(position);
    positionRef.current = position;
    const capitalRef = useRef(capital);
    capitalRef.current = capital;
    const botStateRef = useRef(botState);
    botStateRef.current = botState;
    const leverageRef = useRef(leverage);
    leverageRef.current = leverage;
    const currentDayRef = useRef(persistedState?.currentDay || new Date().toISOString().slice(0, 10));
    const currentWeekRef = useRef(persistedState?.currentWeek || getWeekIdentifier(new Date()));
    const currentMonthRef = useRef(persistedState?.currentMonth || getMonthIdentifier(new Date()));
    const isBotRunningRef = useRef(isBotRunning);
    isBotRunningRef.current = isBotRunning;
    const currentPriceRef = useRef(currentPrice);
    currentPriceRef.current = currentPrice;

    const ws = useRef<WebSocket | null>(null);
    const candleAggregator = useRef<AggregatedCandle | null>(null);

    // Save state to localStorage whenever it changes
    useEffect(() => {
        const stateToPersist: PersistedState = {
            candles,
            position,
            logs,
            capital,
            profitLoss,
            startOfDayCapital,
            currentDay: currentDayRef.current,
            startOfWeekCapital,
            currentWeek: currentWeekRef.current,
            startOfMonthCapital,
            currentMonth: currentMonthRef.current,
            leverage,
            dailyProfitLossHistory,
            isBotRunning,
        };
        try {
            const serializedState = JSON.stringify(stateToPersist);
            localStorage.setItem(STORAGE_KEY, serializedState);
        } catch (error) {
            console.error("Could not save state to localStorage", error);
        }
    }, [candles, position, logs, capital, profitLoss, startOfDayCapital, startOfWeekCapital, startOfMonthCapital, leverage, dailyProfitLossHistory, isBotRunning]);

    const addLog = useCallback((message: string, type: LogEntry['type']) => {
        setLogs(prev => [...prev.slice(-100), { time: Date.now(), message, type }]);
    }, []);

    const closePosition = useCallback((exitPrice: number, reason: string) => {
        setPosition(currentPosition => {
            // If there's no position when this update runs, it means it was already closed by a preceding event.
            if (!currentPosition) {
                return null;
            }

            // This block will now execute only once per position.
            const grossPnl = (exitPrice - currentPosition.entryPrice) * currentPosition.size;
            const exitValue = exitPrice * currentPosition.size;
            const exitFee = exitValue * BINANCE_FEE_RATE;
            const netPnl = grossPnl - exitFee;

            setCapital(prevCapital => prevCapital + netPnl);
            setProfitLoss(prevProfitLoss => prevProfitLoss + netPnl);
            
            const logMessage = `${reason}: Posição fechada em $${exitPrice.toFixed(2)}. L/P: $${netPnl.toFixed(2)} (Taxa Saída: $${exitFee.toFixed(2)})`;
            const logType = reason.includes('FORÇADA') ? 'TRADE' : (netPnl > 0 ? 'SUCCESS' : 'ERROR');
            addLog(logMessage, logType);
            
            return null;
        });
    }, [addLog]);
    
    const toggleBot = useCallback(() => {
        const wasRunning = isBotRunningRef.current;
        setIsBotRunning(!wasRunning);

        if (wasRunning) {
            // Stopping the bot
            addLog('Bot parado pelo usuário.', 'INFO');
            if (positionRef.current) {
                closePosition(currentPriceRef.current, 'PARADA FORÇADA');
            }
        } else {
            // Starting the bot
            addLog('Bot iniciado pelo usuário.', 'INFO');
        }
    }, [addLog, closePosition]);

    const runTradingLogic = useCallback((updatedCandles: Candle[]) => {
        const now = new Date();
        const todayIdentifier = now.toISOString().slice(0, 10); // YYYY-MM-DD in UTC
        const currentWeekIdentifier = getWeekIdentifier(now);
        const currentMonthIdentifier = getMonthIdentifier(now);

        if (todayIdentifier !== currentDayRef.current) {
            const previousDayIdentifier = currentDayRef.current;
            const previousDayPnl = capitalRef.current - startOfDayCapital;
            setDailyProfitLossHistory(prev => ({ ...prev, [previousDayIdentifier]: previousDayPnl }));
            addLog(`Resumo do dia ${previousDayIdentifier}: L/P de $${previousDayPnl.toFixed(2)}.`, 'INFO');

            currentDayRef.current = todayIdentifier;
            addLog('Novo dia de negociação. Redefinindo L/P diário.', 'INFO');
            setStartOfDayCapital(capitalRef.current);
        }
        
        if (currentWeekIdentifier !== currentWeekRef.current) {
            currentWeekRef.current = currentWeekIdentifier;
            addLog('Nova semana de negociação. Redefinindo L/P semanal.', 'INFO');
            setStartOfWeekCapital(capitalRef.current);
        }

        if (currentMonthIdentifier !== currentMonthRef.current) {
            currentMonthRef.current = currentMonthIdentifier;
            addLog('Novo mês de negociação. Redefinindo L/P mensal.', 'INFO');
            setStartOfMonthCapital(capitalRef.current);
        }

        if (updatedCandles.length < LONG_EMA_PERIOD) return;

        const closePrices = updatedCandles.map(c => c.close);
        
        const ema9 = calculateEMA(closePrices, SHORT_EMA_PERIOD);
        const ema21 = calculateEMA(closePrices, LONG_EMA_PERIOD);
        const rsi = calculateRSI(closePrices, RSI_PERIOD);
        const stochRSI = calculateStochRSI(closePrices);
        const sar = calculateParabolicSAR(updatedCandles);
        const atr = calculateATR(updatedCandles);
        const ao = calculateAwesomeOscillator(updatedCandles);

        setIndicators({
            ema9: ema9.map((value, i) => ({ time: updatedCandles[i].time, value })),
            ema21: ema21.map((value, i) => ({ time: updatedCandles[i].time, value })),
            rsi: rsi.map((value, i) => ({ time: updatedCandles[i].time, value })),
            stochRSI: stochRSI.map((value, i) => ({ time: updatedCandles[i].time, value })),
            atr: atr.map((value, i) => ({ time: updatedCandles[i].time, value })),
            parabolicSAR: sar.map((value, i) => ({ time: updatedCandles[i].time, value })),
            awesomeOscillator: ao.map((value, i) => ({ time: updatedCandles[i].time, value }))
        });
        
        const last = <T,>(arr: (T | undefined)[]): T | undefined => arr.slice().reverse().find(v => v !== undefined && v !== null);
        
        const currentEma9 = last(ema9);
        const currentEma21 = last(ema21);
        const currentATR = last(atr);
        const currentSAR = last(sar);
        const currentAO = last(ao);
        const lastCandle = last(updatedCandles);
        
        if (!currentEma9 || !currentEma21 || !currentATR || !currentSAR || lastCandle === undefined || currentAO === undefined) return;

        let newBotState: BotState = { ...botStateRef.current };
        newBotState.emaSignal = currentEma9 > currentEma21 ? 'CROSS_ABOVE' : 'WAIT';
        newBotState.sentimentSignal = currentAO > 0 ? 'BULLISH' : 'WAIT';
        newBotState.psarSignal = lastCandle.close > currentSAR ? 'ABOVE' : 'WAIT';

        const currentPosition = positionRef.current;

        if (currentPosition) {
            newBotState.status = BotStatus.IN_POSITION;
            if (currentSAR > currentPosition.trailingStopLoss) {
                setPosition({...currentPosition, trailingStopLoss: currentSAR});
            }
        } else {
            if (!isBotRunningRef.current) {
                newBotState.status = BotStatus.IDLE;
            } else {
                newBotState.status = BotStatus.MONITORING;
                const isPrimarySignalMet = newBotState.emaSignal === 'CROSS_ABOVE' && newBotState.sentimentSignal === 'BULLISH';
                const isPsarFilterMet = newBotState.psarSignal === 'ABOVE';

                if (isPrimarySignalMet && isPsarFilterMet) {
                    // Stoch RSI (overbought) filter was removed here.
                    const entryPrice = lastCandle.close;
                    const stopLoss = entryPrice - (currentATR * 2);
                    if (entryPrice <= stopLoss) return;
                    
                    const positionSize = (capitalRef.current * RISK_PERCENTAGE) / (entryPrice - stopLoss);
                    
                    const entryValue = entryPrice * positionSize;
                    const entryFee = entryValue * BINANCE_FEE_RATE;

                    setCapital(prevCapital => prevCapital - entryFee);
                    setProfitLoss(prevProfitLoss => prevProfitLoss - entryFee);

                    setPosition({
                        entryPrice,
                        size: positionSize,
                        entryTime: Date.now(),
                        initialStopLoss: stopLoss,
                        trailingStopLoss: currentSAR,
                        leverage: leverageRef.current,
                    });
                    addLog(`COMPRA: Sinal confirmado. Entrada em $${entryPrice.toFixed(2)}, tamanho ${positionSize.toFixed(4)} SOL (Taxa Entrada: $${entryFee.toFixed(2)})`, 'TRADE');
                } else if (isPrimarySignalMet && !isPsarFilterMet) {
                    addLog(`Sinal de compra ignorado. Preço ($${lastCandle.close.toFixed(2)}) não está acima do SAR Parabólico (${currentSAR.toFixed(2)}).`, 'INFO');
                }
            }
        }
        setBotState(newBotState);
    }, [addLog, startOfDayCapital]);

    // Fetch historical data for a quick start
    useEffect(() => {
        const fetchHistoricalData = async () => {
            const lastCandle = candles[candles.length - 1];
            if (lastCandle && (Date.now() - lastCandle.time) < CANDLE_INTERVAL_SECONDS * 1000 * 5) {
                addLog('Restaurando velas da sessão anterior.', 'INFO');
                setIsHistoryLoaded(true);
                return;
            }

            addLog('Coletando dados históricos para início rápido...', 'INFO');
            try {
                const response = await fetch(`https://api.binance.com/api/v3/klines?symbol=SOLUSDT&interval=5m&limit=${MAX_CANDLES}`);
                if (!response.ok) throw new Error(`API error: ${response.statusText}`);
                
                const data = await response.json();
                const historicalCandles: Candle[] = data.map((d: any) => ({
                    time: d[0],
                    open: parseFloat(d[1]),
                    high: parseFloat(d[2]),
                    low: parseFloat(d[3]),
                    close: parseFloat(d[4]),
                }));
                
                if (historicalCandles.length > 0) {
                    setCurrentPrice(historicalCandles[historicalCandles.length - 1].close);
                }
                setCandles(historicalCandles);
                addLog('Dados históricos carregados. Bot iniciando monitoramento.', 'SUCCESS');
            } catch (error) {
                console.error("Failed to fetch historical data", error);
                addLog('Falha ao buscar dados históricos. Aguardando feed em tempo real.', 'ERROR');
            } finally {
                setIsHistoryLoaded(true);
            }
        };

        if (persistedState) {
            addLog('Estado da sessão anterior restaurado.', 'INFO');
        } else {
            addLog('Inicializando nova sessão do bot...', 'INFO');
        }
        fetchHistoricalData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);


    // This effect runs the trading logic whenever the candles data changes.
    useEffect(() => {
        if (isHistoryLoaded && candles.length > 0) {
            runTradingLogic(candles);
        }
    }, [candles, isHistoryLoaded, runTradingLogic]);

    // This effect manages the WebSocket connection
    useEffect(() => {
        if (!isHistoryLoaded) {
            return; // Wait for historical data to load/be validated
        }

        let isUnmounted = false;

        const connect = () => {
            if (isUnmounted) {
                return;
            }

            ws.current = new WebSocket(WEBSOCKET_URL);

            ws.current.onopen = () => {
                if (!isUnmounted) {
                    addLog('Conectado ao feed de dados em tempo real (Binance).', 'INFO');
                    setIsConnected(true);
                }
            };

            ws.current.onmessage = (event) => {
                if (isUnmounted) return;
                const tick: BinanceTick = JSON.parse(event.data);
                const price = parseFloat(tick.p);
                setCurrentPrice(price);

                const currentPosition = positionRef.current;
                if (currentPosition && price <= currentPosition.trailingStopLoss) {
                    closePosition(price, 'VENDA (Stop Móvel)');
                    return;
                }

                const candleTime = Math.floor(tick.T / (CANDLE_INTERVAL_SECONDS * 1000)) * (CANDLE_INTERVAL_SECONDS * 1000);

                if (!candleAggregator.current || candleAggregator.current.startTime !== candleTime) {
                    if (candleAggregator.current) {
                        const newCandle: Candle = {
                            time: candleAggregator.current.startTime,
                            open: candleAggregator.current.open!,
                            high: candleAggregator.current.high,
                            low: candleAggregator.current.low,
                            close: candleAggregator.current.close,
                        };
                        setCandles(prev => [...prev, newCandle].slice(-MAX_CANDLES));
                    }
                    candleAggregator.current = { open: price, high: price, low: price, close: price, startTime: candleTime };
                } else {
                    candleAggregator.current.high = Math.max(candleAggregator.current.high, price);
                    candleAggregator.current.low = Math.min(candleAggregator.current.low, price);
                    candleAggregator.current.close = price;
                }
            };

            ws.current.onclose = (event) => {
                if (!isUnmounted) {
                    addLog(`Conexão perdida. Código: ${event.code}. Tentando reconectar em 5s...`, 'ERROR');
                    setIsConnected(false);
                    setTimeout(connect, 5000);
                }
            };

            ws.current.onerror = (error) => {
                if (!isUnmounted) {
                    addLog(`Erro no WebSocket. A conexão será fechada.`, 'ERROR');
                }
                console.error('WebSocket Error:', error);
            };
        };

        addLog('Conectando ao feed de dados...', 'INFO');
        connect();

        return () => {
            isUnmounted = true;
            if (ws.current) {
                // Prevent onclose from running reconnection logic
                ws.current.onclose = null;
                ws.current.close();
            }
        };
    }, [isHistoryLoaded, addLog, closePosition]);

    const dailyProfitLoss = capital - startOfDayCapital;
    const weeklyProfitLoss = capital - startOfWeekCapital;
    const monthlyProfitLoss = capital - startOfMonthCapital;

    return { candles, indicators, position, logs, botState, capital, profitLoss, isConnected, dailyProfitLoss, startOfDayCapital, weeklyProfitLoss, startOfWeekCapital, monthlyProfitLoss, startOfMonthCapital, leverage, setLeverage, dailyProfitLossHistory, currentPrice, isBotRunning, toggleBot };
};