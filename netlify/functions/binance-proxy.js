// Netlify Function to proxy Binance API requests
exports.handler = async (event, context) => {
    // Enable CORS
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Content-Type': 'application/json'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    try {
        // Get parameters from query string
        const { endpoint, symbol, interval, limit } = event.queryStringParameters || {};

        if (!endpoint) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Missing endpoint parameter' })
            };
        }

        // Construct Binance URL
        let binanceUrl = '';

        if (endpoint === 'ticker') {
            binanceUrl = `https://fapi.binance.com/fapi/v1/ticker/24hr?symbol=${symbol}`;
        } else if (endpoint === 'klines') {
            binanceUrl = `https://fapi.binance.com/fapi/v1/klines?symbol=${symbol}&interval=${interval}&limit=${limit || 100}`;
        } else if (endpoint === 'spot-ticker') {
            binanceUrl = `https://api.binance.com/api/v3/ticker/24hr?symbol=${symbol}`;
        } else if (endpoint === 'spot-klines') {
            binanceUrl = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit || 100}`;
        } else {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Invalid endpoint' })
            };
        }

        // Fetch from Binance (Node 18+ has native fetch)
        const response = await fetch(binanceUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0'
            }
        });

        if (!response.ok) {
            throw new Error(`Binance API returned ${response.status}`);
        }

        const data = await response.json();

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify(data)
        };

    } catch (error) {
        console.error('Proxy error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: error.message,
                details: 'Failed to fetch from Binance API'
            })
        };
    }
};
