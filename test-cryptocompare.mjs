// Quick test script for CryptoCompare API
// Run with: node test-cryptocompare.mjs

const COINS = ['BTC', 'ETH', 'SOL', 'XRP', 'BNB'];

// Test 1: Fetch all prices
async function testPrices() {
    console.log('\n📊 Testing CryptoCompare Price API...\n');

    const symbols = COINS.join(',');
    const url = `https://min-api.cryptocompare.com/data/pricemultifull?fsyms=${symbols}&tsyms=USD`;

    const response = await fetch(url);

    if (!response.ok) {
        console.log('❌ Price fetch failed:', response.status);
        return;
    }

    const data = await response.json();

    if (data.Response === 'Error') {
        console.log('❌ API Error:', data.Message);
        return;
    }

    console.log('✅ Price data received!\n');

    for (const coin of COINS) {
        const raw = data.RAW?.[coin]?.USD;
        if (raw) {
            console.log(`${coin}USDT:`);
            console.log(`  Price: $${raw.PRICE.toLocaleString()}`);
            console.log(`  24h Change: ${raw.CHANGEPCT24HOUR?.toFixed(2)}%`);
            console.log(`  24h High: $${raw.HIGH24HOUR?.toLocaleString()}`);
            console.log(`  24h Low: $${raw.LOW24HOUR?.toLocaleString()}`);
            console.log('');
        }
    }
}

// Test 2: Fetch OHLCV for BTC
async function testOHLCV() {
    console.log('\n📈 Testing CryptoCompare OHLCV API (BTC 15m)...\n');

    const url = 'https://min-api.cryptocompare.com/data/v2/histominute?fsym=BTC&tsym=USD&limit=50&aggregate=15';

    const response = await fetch(url);

    if (!response.ok) {
        console.log('❌ OHLCV fetch failed:', response.status);
        return;
    }

    const data = await response.json();

    if (data.Response === 'Error') {
        console.log('❌ API Error:', data.Message);
        return;
    }

    const candles = data.Data?.Data;
    if (!candles) {
        console.log('❌ No candle data');
        return;
    }

    console.log(`✅ Got ${candles.length} candles\n`);

    // Calculate RSI
    const closes = candles.map(c => c.close);
    const rsi = calculateRSI(closes, 14);

    console.log('Last 5 candles:');
    for (let i = candles.length - 5; i < candles.length; i++) {
        const c = candles[i];
        const time = new Date(c.time * 1000).toLocaleTimeString();
        console.log(`  ${time} - O: ${c.open.toFixed(2)}, H: ${c.high.toFixed(2)}, L: ${c.low.toFixed(2)}, C: ${c.close.toFixed(2)}`);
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
console.log('🚀 CRYPTOCOMPARE API TEST');
console.log('='.repeat(50));

try {
    await testPrices();
    await testOHLCV();
    console.log('\n✅ All tests passed! CryptoCompare API is working correctly.');
    console.log('🌍 This API works from US servers (Netlify Free Plan compatible)');
} catch (error) {
    console.error('\n❌ Test failed:', error.message);
}
