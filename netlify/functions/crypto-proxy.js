// Netlify Function using CoinGecko API (No geo-restrictions)
exports.handler = async (event, context) => {
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Content-Type': 'application/json'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    try {
        const { endpoint, symbol, interval } = event.queryStringParameters || {};

        if (endpoint === 'ticker') {
            // Get current price and 24h change from CoinGecko
            const coinId = symbolToCoinGeckoId(symbol);
            const url = `https://api.coingecko.com/api/v3/simple/price?ids=${coinId}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true`;

            const response = await fetch(url);
            const data = await response.json();

            // Transform to Binance-like format
            const coinData = data[coinId];
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({
                    symbol: symbol,
                    lastPrice: coinData.usd.toString(),
                    priceChangePercent: coinData.usd_24h_change.toString(),
                    quoteVolume: coinData.usd_24h_vol.toString()
                })
            };

        } else if (endpoint === 'klines') {
            // Get historical data from CoinGecko
            const coinId = symbolToCoinGeckoId(symbol);
            const days = intervalToDays(interval);
            const url = `https://api.coingecko.com/api/v3/coins/${coinId}/market_chart?vs_currency=usd&days=${days}&interval=${interval === '15m' || interval === '1h' ? 'hourly' : 'daily'}`;

            const response = await fetch(url);
            const data = await response.json();

            // Transform to Binance klines format [time, open, high, low, close, volume]
            const klines = data.prices.map((price, i) => {
                const closePrice = price[1];
                return [
                    price[0], // timestamp
                    closePrice, // open (approximation)
                    closePrice * 1.001, // high (approximation)
                    closePrice * 0.999, // low (approximation)
                    closePrice, // close
                    data.total_volumes[i] ? data.total_volumes[i][1] : 0 // volume
                ];
            });

            return {
                statusCode: 200,
                headers,
                body: JSON.stringify(klines)
            };
        }

        return {
            statusCode: 400,
            headers,
            body: JSON.stringify({ error: 'Invalid endpoint' })
        };

    } catch (error) {
        console.error('Proxy error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: error.message,
                details: 'Failed to fetch from CoinGecko API'
            })
        };
    }
};

// Map Binance symbols to CoinGecko IDs
function symbolToCoinGeckoId(symbol) {
    const map = {
        'BTCUSDT': 'bitcoin',
        'ETHUSDT': 'ethereum',
        'SOLUSDT': 'solana',
        'XRPUSDT': 'ripple',
        'DOGEUSDT': 'dogecoin',
        'BNBUSDT': 'binancecoin',
        'ADAUSDT': 'cardano',
        'LINKUSDT': 'chainlink',
        'AVAXUSDT': 'avalanche-2',
        'DOTUSDT': 'polkadot',
        'LTCUSDT': 'litecoin',
        'UNIUSDT': 'uniswap',
        'ATOMUSDT': 'cosmos',
        'ETCUSDT': 'ethereum-classic',
        'XLMUSDT': 'stellar',
        'TRXUSDT': 'tron',
        'NEARUSDT': 'near',
        'APTUSDT': 'aptos',
        'ARBUSDT': 'arbitrum',
        'OPUSDT': 'optimism',
        'SUIUSDT': 'sui',
        'INJUSDT': 'injective-protocol',
        'FILUSDT': 'filecoin',
        'ICPUSDT': 'internet-computer',
        'HBARUSDT': 'hedera-hashgraph',
        'AAVEUSDT': 'aave',
        'ALGOUSDT': 'algorand',
        'ZECUSDT': 'zcash',
        'DASHUSDT': 'dash',
        'BCHUSDT': 'bitcoin-cash',
        'AXLUSDT': 'axelar',
        'WETUSDT': 'weeth',
        'ENAUSDT': 'ethena',
        'FARTCOINUSDT': 'fartcoin',
        'FHEUSDT': 'fhenix',
        'MAGICUSDT': 'magic',
        'PENGUUSDT': 'pudgy-penguins',
        'USTCUSDT': 'terrausd',
        'WIFUSDT': 'dogwifcoin',
        'TAOUSDT': 'bittensor',
        'SEIUSDT': 'sei-network',
        'PUMPUSDT': 'pump-fun',
        'ZENUSDT': 'horizen',
        'AIOTUSDT': 'ai-oracle-token',
        '1000BONKUSDT': 'bonk',
        'TRUMPUSDT': 'maga',
        '1000SHIBUSDT': 'shiba-inu',
        'TIAUSDT': 'celestia',
        'HYPERUSDT': 'hyperliquid',
        'CRVUSDT': 'curve-dao-token',
        'FETUSDT': 'fetch-ai',
        'LRCUSDT': 'loopring',
        'METUSDT': 'metis-token',
        'SUPERUSDT': 'superverse',
        'MOODENGUSDT': 'moo-deng',
        'VIRTUALUSDT': 'virtual-protocol',
        'EIGENUSDT': 'eigenlayer',
        'STRKUSDT': 'starknet',
        'XMRUSDT': 'monero',
        'ONDOUSDT': 'ondo-finance',
        'DYDXUSDT': 'dydx-chain',
        'SPXUSDT': 'spx6900',
        'LDOUSDT': 'lido-dao',
        'AIAUSDT': 'aia-chain',
        'GALAUSDT': 'gala',
        'TONUSDT': 'the-open-network',
        'TURBOUSDT': 'turbo',
        'ETHFIUSDT': 'ether-fi',
        'XAIUSDT': 'xai-blockchain',
        'MERLUSDT': 'merlin-chain',
        'ZKUSDT': 'zksync',
        'JUPUSDT': 'jupiter-exchange-solana',
        'NEIROUSDT': 'neiro',
        'PNUTUSDT': 'peanut-the-squirrel',
        'PENDLEUSDT': 'pendle',
        '1000FLOKIUSDT': 'floki',
        'MTLUSDT': 'mantle',
        'OGUSDT': 'og-fan-token',
        'RENDERUSDT': 'render-token',
        'TRUTHUSDT': 'truth-terminal',
        'HYPEUSDT': 'hyperliquid',
        '1000PEPEUSDT': 'pepe',
        'LUNA2USDT': 'terra-luna-2'
    };

    return map[symbol] || symbol.replace('USDT', '').toLowerCase();
}

function intervalToDays(interval) {
    const map = {
        '15m': '1',
        '1h': '1',
        '4h': '7',
        '1d': '30'
    };
    return map[interval] || '7';
}
