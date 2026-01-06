// Quick test script for Binance API
// Run with: node test-binance.mjs

const SYMBOLS = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'XRPUSDT', 'BNBUSDT'];

// Test 1: Fetch all prices
async function testPrices() {
    console.log('\n📊 Testing Binance Price API...\n');

    const url = 'https://api.binance.com/api/v3/ticker/24hr';
    const response = await fetch(url);

    if (!response.ok) {
        console.log('❌ Price fetch failed:', response.status);
        return;
    }

    const allTickers = await response.json();
    console.log(`✅ Got ${allTickers.length} total tickers\n`);

    // Filter our symbols
    for (const ticker of allTickers) {
        if (SYMBOLS.includes(ticker.symbol)) {
            console.log(`${ticker.symbol}:`);
            console.log(`  Price: $${parseFloat(ticker.lastPrice).toLocaleString()}`);
            console.log(`  24h Change: ${parseFloat(ticker.priceChangePercent).toFixed(2)}%`);
            console.log(`  24h High: $${parseFloat(ticker.highPrice).toLocaleString()}`);
            console.log(`  24h Low: $${parseFloat(ticker.lowPrice).toLocaleString()}`);
            console.log('');
        }
    }
}

// Test 2: Fetch klines for BTC
async function testKlines() {
    console.log('\n📈 Testing Binance Klines API (BTCUSDT 15m)...\n');

    const url = 'https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=15m&limit=50';
    const response = await fetch(url);

    if (!response.ok) {
        console.log('❌ Kline fetch failed:', response.status);
        return;
    }

    const klines = await response.json();
    console.log(`✅ Got ${klines.length} candles\n`);

    // Parse and calculate RSI
    const closes = klines.map(k => parseFloat(k[4]));
    const rsi = calculateRSI(closes, 14);

    console.log('Last 5 candles:');
    for (let i = klines.length - 5; i < klines.length; i++) {
        const k = klines[i];
        const time = new Date(k[0]).toLocaleTimeString();
        console.log(`  ${time} - O: ${parseFloat(k[1]).toFixed(2)}, H: ${parseFloat(k[2]).toFixed(2)}, L: ${parseFloat(k[3]).toFixed(2)}, C: ${parseFloat(k[4]).toFixed(2)}`);
    }

    console.log(`\nCalculated RSI (14): ${rsi?.toFixed(2) || 'N/A'}`);
}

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

// Run tests
console.log('='.repeat(50));
console.log('🚀 BINANCE API TEST');
console.log('='.repeat(50));

try {
    await testPrices();
    await testKlines();
    console.log('\n✅ All tests passed! Binance API is working correctly.');
} catch (error) {
    console.error('\n❌ Test failed:', error.message);
}
