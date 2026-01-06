// Netlify Scheduled Function - Smart Update with CryptoCompare API
// Runs every 15 minutes but updates different timeframes based on current time
// 
// Using CryptoCompare API - 100K requests/month free, works from US servers
// No API key required for basic usage!

import { getStore } from "@netlify/blobs";

// Supported trading pairs (without USDT suffix for CryptoCompare)
const COINS = [
    { symbol: 'BTCUSDT', cc: 'BTC' },
    { symbol: 'ETHUSDT', cc: 'ETH' },
    { symbol: 'SOLUSDT', cc: 'SOL' },
    { symbol: 'XRPUSDT', cc: 'XRP' },
    { symbol: 'BNBUSDT', cc: 'BNB' },
    { symbol: 'DOGEUSDT', cc: 'DOGE' },
    { symbol: 'ADAUSDT', cc: 'ADA' },
    { symbol: 'AVAXUSDT', cc: 'AVAX' },
    { symbol: 'DOTUSDT', cc: 'DOT' },
    { symbol: 'LINKUSDT', cc: 'LINK' },
    { symbol: 'LTCUSDT', cc: 'LTC' },
    { symbol: 'ATOMUSDT', cc: 'ATOM' },
    { symbol: 'XLMUSDT', cc: 'XLM' },
    { symbol: 'UNIUSDT', cc: 'UNI' },
    { symbol: 'NEARUSDT', cc: 'NEAR' },
    { symbol: 'FILUSDT', cc: 'FIL' },
    { symbol: 'AAVEUSDT', cc: 'AAVE' },
    { symbol: 'INJUSDT', cc: 'INJ' },
    { symbol: 'ARBUSDT', cc: 'ARB' },
    { symbol: 'OPUSDT', cc: 'OP' }
];

// CryptoCompare intervals
const INTERVAL_MAP = {
    '15m': { endpoint: 'histominute', aggregate: 15, limit: 50 },
    '1h': { endpoint: 'histohour', aggregate: 1, limit: 50 },
    '4h': { endpoint: 'histohour', aggregate: 4, limit: 50 },
    '1d': { endpoint: 'histoday', aggregate: 1, limit: 50 }
};

// 4-hour candle times (UTC)
const FOUR_HOUR_TIMES = [3, 7, 11, 15, 19, 23];

// Determine which timeframes to update based on current time
function getTimeframesToUpdate() {
    const now = new Date();
    const hour = now.getUTCHours();
    const minute = now.getUTCMinutes();

    const timeframes = [];

    // 15m - Always update (runs every 15 min)
    timeframes.push('15m');

    // 1h - Update at hour start (minute 0)
    if (minute < 5) {
        timeframes.push('1h');
    }

    // 4h - Update at 03, 07, 11, 15, 19, 23 UTC
    if (FOUR_HOUR_TIMES.includes(hour) && minute < 5) {
        timeframes.push('4h');
    }

    // 1d - Update at midnight UTC
    if (hour === 0 && minute < 5) {
        timeframes.push('1d');
    }

    return timeframes;
}

// Fetch all prices in ONE request using CryptoCompare pricemultifull
async function fetchAllPrices() {
    const symbols = COINS.map(c => c.cc).join(',');
    const url = `https://min-api.cryptocompare.com/data/pricemultifull?fsyms=${symbols}&tsyms=USD`;

    const response = await fetch(url, {
        headers: { 'Accept': 'application/json' }
    });

    if (!response.ok) {
        throw new Error(`CryptoCompare price fetch failed: ${response.status}`);
    }

    const data = await response.json();

    if (data.Response === 'Error') {
        throw new Error(data.Message || 'CryptoCompare API error');
    }

    // Parse response
    const priceMap = {};
    for (const coin of COINS) {
        const raw = data.RAW?.[coin.cc]?.USD;
        if (raw) {
            priceMap[coin.symbol] = {
                price: raw.PRICE,
                change: raw.CHANGEPCT24HOUR || 0,
                high24h: raw.HIGH24HOUR,
                low24h: raw.LOW24HOUR,
                volume: raw.VOLUME24HOUR
            };
        }
    }

    return priceMap;
}

// Fetch historical OHLCV data for a symbol
async function fetchOHLCV(ccSymbol, timeframe) {
    const config = INTERVAL_MAP[timeframe];
    const url = `https://min-api.cryptocompare.com/data/v2/${config.endpoint}?fsym=${ccSymbol}&tsym=USD&limit=${config.limit}&aggregate=${config.aggregate}`;

    const response = await fetch(url, {
        headers: { 'Accept': 'application/json' }
    });

    if (!response.ok) {
        console.log(`OHLCV fetch failed for ${ccSymbol} ${timeframe}: ${response.status}`);
        return null;
    }

    const data = await response.json();

    if (data.Response === 'Error' || !data.Data?.Data) {
        return null;
    }

    // Parse OHLCV data
    return data.Data.Data.map(candle => ({
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
        volume: candle.volumeto
    }));
}

// Calculate RSI
function calculateRSI(closes, period = 14) {
    if (closes.length < period + 1) return null;

    let gains = 0, losses = 0;

    for (let i = closes.length - period; i < closes.length; i++) {
        const change = closes[i] - closes[i - 1];
        if (change > 0) gains += change;
        else losses -= change;
    }

    const avgGain = gains / period;
    const avgLoss = losses / period;

    if (avgLoss === 0) return 100;

    const rs = avgGain / avgLoss;
    return 100 - (100 / (1 + rs));
}

// Calculate Stochastic using high/low/close
function calculateStochastic(ohlcv, period = 14) {
    if (ohlcv.length < period) return null;

    const recent = ohlcv.slice(-period);
    const highs = recent.map(k => k.high);
    const lows = recent.map(k => k.low);
    const close = ohlcv[ohlcv.length - 1].close;

    const highestHigh = Math.max(...highs);
    const lowestLow = Math.min(...lows);

    if (highestHigh === lowestLow) return { k: 50, d: 50 };

    const k = ((close - lowestLow) / (highestHigh - lowestLow)) * 100;
    return { k, d: k * 0.9 };
}

// Calculate indicators from OHLCV data (RSI + Stochastic only)
function calculateIndicators(ohlcv) {
    const closes = ohlcv.map(k => k.close);

    return {
        rsi: calculateRSI(closes, 14),
        stoch: calculateStochastic(ohlcv, 14)
    };
}

// Small delay between requests
const delay = (ms) => new Promise(r => setTimeout(r, ms));

// Main handler
export default async (req, context) => {
    const now = new Date();
    console.log(`[${now.toISOString()}] Starting CryptoCompare data update...`);

    try {
        const store = getStore("crypto-data");

        // Get existing data (fallback if something fails)
        let existingData = await store.get("latest", { type: "json" }) || { coins: {} };
        const coins = existingData.coins || {};

        // 1. Fetch ALL prices in one request (very efficient!)
        console.log('Fetching all prices from CryptoCompare...');
        const priceMap = await fetchAllPrices();
        console.log(`Got prices for ${Object.keys(priceMap).length} symbols`);

        // Update price data for all coins
        for (const coin of COINS) {
            const priceData = priceMap[coin.symbol];
            if (priceData) {
                if (!coins[coin.symbol]) {
                    coins[coin.symbol] = { symbol: coin.symbol, indicators: {} };
                }
                coins[coin.symbol].price = priceData.price;
                coins[coin.symbol].change = priceData.change;
                coins[coin.symbol].high24h = priceData.high24h;
                coins[coin.symbol].low24h = priceData.low24h;
                coins[coin.symbol].volume = priceData.volume;
            }
        }

        // 2. Determine which timeframes need indicator updates
        const timeframesToUpdate = getTimeframesToUpdate();
        console.log('Timeframes to update:', timeframesToUpdate.join(', '));

        // 3. Fetch OHLCV and calculate indicators for each timeframe
        for (const tf of timeframesToUpdate) {
            console.log(`Fetching ${tf} indicators...`);

            for (const coin of COINS) {
                try {
                    const ohlcv = await fetchOHLCV(coin.cc, tf);

                    if (ohlcv && ohlcv.length >= 26) {
                        const indicators = calculateIndicators(ohlcv);

                        if (!coins[coin.symbol].indicators) {
                            coins[coin.symbol].indicators = {};
                        }
                        coins[coin.symbol].indicators[tf] = indicators;
                    }
                } catch (e) {
                    console.log(`Failed ${tf} for ${coin.symbol}: ${e.message}`);
                }

                // Small delay between requests (200ms is safe)
                await delay(200);
            }
        }

        // 4. Save to Netlify Blob
        const dataToSave = {
            coins,
            lastUpdated: Date.now(),
            updatedAt: now.toISOString(),
            timeframesUpdated: timeframesToUpdate,
            source: 'cryptocompare'
        };

        await store.setJSON("latest", dataToSave);
        console.log(`Data saved successfully - ${Object.keys(coins).length} coins`);

        return new Response(JSON.stringify({
            success: true,
            coinsUpdated: Object.keys(coins).length,
            timeframesUpdated: timeframesToUpdate,
            timestamp: dataToSave.updatedAt,
            source: 'cryptocompare'
        }), {
            headers: { 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Update failed:', error);

        return new Response(JSON.stringify({
            success: false,
            error: error.message,
            source: 'cryptocompare'
        }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
};

// Netlify Scheduled Function - Every 15 minutes
export const config = {
    schedule: "0,15,30,45 * * * *"
};
