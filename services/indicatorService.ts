import { Candle } from '../types';

const calculateSMA = (data: number[], period: number): number[] => {
  const sma: number[] = [];
  for (let i = period - 1; i < data.length; i++) {
    const sum = data.slice(i - period + 1, i + 1).reduce((acc, val) => acc + val, 0);
    sma.push(sum / period);
  }
  return sma;
};

export const calculateEMA = (data: number[], period: number): (number | undefined)[] => {
  if (data.length < period) return Array(data.length).fill(undefined);
  const multiplier = 2 / (period + 1);
  const ema: number[] = [];
  const initialSMA = data.slice(0, period).reduce((acc, val) => acc + val, 0) / period;
  ema.push(initialSMA);
  for (let i = period; i < data.length; i++) {
    const currentEMA = (data[i] - ema[ema.length - 1]) * multiplier + ema[ema.length - 1];
    ema.push(currentEMA);
  }
  return Array(period - 1).fill(undefined).concat(ema);
};


export const calculateMACD = (data: number[], shortPeriod = 12, longPeriod = 26, signalPeriod = 9) => {
    const emaShort = calculateEMA(data, shortPeriod);
    const emaLong = calculateEMA(data, longPeriod);
    const macdLine = emaShort.map((val, index) => val !== undefined && emaLong[index] !== undefined ? val - emaLong[index]! : undefined).filter(v => v !== undefined) as number[];
    
    const filledMacdLine = Array(data.length - macdLine.length).fill(undefined).concat(macdLine);

    const signalLineValues = calculateEMA(macdLine, signalPeriod);
    const filledSignalLine = Array(data.length - signalLineValues.length).fill(undefined).concat(signalLineValues);

    const histogram = filledMacdLine.map((val, index) => val !== undefined && filledSignalLine[index] !== undefined ? val - filledSignalLine[index]! : undefined);

    return { macdLine: filledMacdLine, signalLine: filledSignalLine, histogram };
};


export const calculateRSI = (data: number[], period = 14): (number | undefined)[] => {
    if (data.length < period + 1) return Array(data.length).fill(undefined);
    const rsi: (number | undefined)[] = Array(period).fill(undefined);
    let gains = 0;
    let losses = 0;

    for (let i = 1; i <= period; i++) {
        const diff = data[i] - data[i - 1];
        if (diff > 0) gains += diff;
        else losses -= diff;
    }

    let avgGain = gains / period;
    let avgLoss = losses / period;

    let rs = avgLoss === 0 ? Infinity : avgGain / avgLoss;
    rsi.push(100 - (100 / (1 + rs)));

    for (let i = period + 1; i < data.length; i++) {
        const diff = data[i] - data[i-1];
        let currentGain = diff > 0 ? diff : 0;
        let currentLoss = diff < 0 ? -diff : 0;
        
        avgGain = (avgGain * (period - 1) + currentGain) / period;
        avgLoss = (avgLoss * (period - 1) + currentLoss) / period;
        
        rs = avgLoss === 0 ? Infinity : avgGain / avgLoss;
        rsi.push(100 - (100 / (1 + rs)));
    }
    
    return rsi;
};

export const calculateStochRSI = (data: number[], period = 14): (number | undefined)[] => {
    const rsi = calculateRSI(data, period);
    const validRSI = rsi.filter(r => r !== undefined) as number[];

    if (validRSI.length < period) {
        return Array(data.length).fill(undefined);
    }

    const stochRSIValues: number[] = [];
    
    for (let i = period - 1; i < validRSI.length; i++) {
        const lookback = validRSI.slice(i - period + 1, i + 1);
        const lowRSI = Math.min(...lookback);
        const highRSI = Math.max(...lookback);
        const currentRSI = validRSI[i];
        
        if (highRSI === lowRSI) {
            stochRSIValues.push(0); 
        } else {
            stochRSIValues.push(100 * ((currentRSI - lowRSI) / (highRSI - lowRSI)));
        }
    }
    
    const undefinedCount = data.length - stochRSIValues.length;
    return Array(undefinedCount).fill(undefined).concat(stochRSIValues);
};


export const calculateATR = (candles: Candle[], period = 14): (number | undefined)[] => {
    const atrResult: (number | undefined)[] = new Array(candles.length).fill(undefined);
    if (candles.length <= period) {
        return atrResult;
    }

    const trs: number[] = [];
    // TR starts from the 2nd candle (index 1)
    for (let i = 1; i < candles.length; i++) {
        const c = candles[i];
        const pc = candles[i - 1];
        trs.push(Math.max(c.high - c.low, Math.abs(c.high - pc.close), Math.abs(c.low - pc.close)));
    }

    // First ATR is the average of the first 'period' TRs.
    // This corresponds to the candle at index `period`.
    let sumTRs = 0;
    for (let i = 0; i < period; i++) {
        sumTRs += trs[i];
    }
    let prevATR = sumTRs / period;
    atrResult[period] = prevATR;

    // Subsequent ATRs use Wilder's smoothing.
    // The ATR at trs[i] corresponds to candle at i + 1.
    for (let i = period; i < trs.length; i++) {
        const currentATR = (prevATR * (period - 1) + trs[i]) / period;
        atrResult[i + 1] = currentATR;
        prevATR = currentATR;
    }

    return atrResult;
}

export const calculateParabolicSAR = (candles: Candle[]) => {
    if (candles.length < 2) return [];

    let sar: number[] = [];
    let isUptrend = true;
    let accelerationFactor = 0.02;
    const maxAccelerationFactor = 0.2;
    let extremePoint = candles[0].high;
    let currentSAR = candles[0].low;

    sar.push(currentSAR);

    for (let i = 1; i < candles.length; i++) {
        const prevCandle = candles[i-1];
        const currentCandle = candles[i];

        if (isUptrend) {
            currentSAR = currentSAR + accelerationFactor * (extremePoint - currentSAR);
            currentSAR = Math.min(currentSAR, prevCandle.low, candles[i-2]?.low ?? prevCandle.low);

            if (currentCandle.high > extremePoint) {
                extremePoint = currentCandle.high;
                accelerationFactor = Math.min(maxAccelerationFactor, accelerationFactor + 0.02);
            }

            if (currentCandle.low < currentSAR) {
                isUptrend = false;
                currentSAR = extremePoint;
                extremePoint = currentCandle.low;
                accelerationFactor = 0.02;
            }
        } else { // Downtrend
            currentSAR = currentSAR - accelerationFactor * (currentSAR - extremePoint);
            currentSAR = Math.max(currentSAR, prevCandle.high, candles[i-2]?.high ?? prevCandle.high);

            if (currentCandle.low < extremePoint) {
                extremePoint = currentCandle.low;
                accelerationFactor = Math.min(maxAccelerationFactor, accelerationFactor + 0.02);
            }

            if (currentCandle.high > currentSAR) {
                isUptrend = true;
                currentSAR = extremePoint;
                extremePoint = currentCandle.high;
                accelerationFactor = 0.02;
            }
        }
        sar.push(currentSAR);
    }
    return sar;
};

export const calculateAwesomeOscillator = (candles: Candle[], shortPeriod = 5, longPeriod = 34): (number | undefined)[] => {
  if (candles.length < longPeriod) {
    return Array(candles.length).fill(undefined);
  }

  const medianPrices = candles.map(c => (c.high + c.low) / 2);

  const sma = (data: number[], period: number): (number | undefined)[] => {
      if (data.length < period) return Array(data.length).fill(undefined);
      const result: (number | undefined)[] = Array(period - 1).fill(undefined);
      let sum = data.slice(0, period).reduce((acc, val) => acc + val, 0);
      result.push(sum / period);
      for (let i = period; i < data.length; i++) {
          sum += data[i] - data[i - period];
          result.push(sum / period);
      }
      return result;
  };

  const sma5 = sma(medianPrices, shortPeriod);
  const sma34 = sma(medianPrices, longPeriod);

  const awesomeOscillator = sma5.map((short, index) => {
    const long = sma34[index];
    if (short !== undefined && long !== undefined) {
      return short - long;
    }
    return undefined;
  });

  return awesomeOscillator;
};
