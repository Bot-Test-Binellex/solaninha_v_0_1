export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface IndicatorValue {
  time: number;
  value: number | undefined;
}

export type RSIValue = IndicatorValue;
export type StochRSIValue = IndicatorValue;

export interface SARValue {
    time: number;
    value: number;
}

export interface Indicators {
  ema9: { time: number; value: number | undefined }[];
  ema21: { time: number; value: number | undefined }[];
  rsi: RSIValue[];
  stochRSI: StochRSIValue[];
  atr: { time: number; value: number | undefined }[];
  parabolicSAR: SARValue[];
  awesomeOscillator: IndicatorValue[];
}

export enum BotStatus {
    IDLE = "IDLE",
    MONITORING = "MONITORING",
    IN_POSITION = "IN_POSITION"
}

export interface BotState {
    status: BotStatus;
    emaSignal: 'WAIT' | 'CROSS_ABOVE';
    sentimentSignal: 'WAIT' | 'BULLISH';
    psarSignal: 'WAIT' | 'ABOVE';
}

export interface Position {
  entryPrice: number;
  size: number;
  entryTime: number;
  initialStopLoss: number;
  trailingStopLoss: number;
  leverage: number;
}

export interface LogEntry {
  time: number;
  message: string;
  type: 'INFO' | 'SUCCESS' | 'ERROR' | 'TRADE';
}