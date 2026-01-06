// =====================================================
// CRYPTO SCAN - Premium Dashboard with Signal Analysis
// =====================================================
// Advanced signal detection using RSI and Stochastic
// Data from server-side cache (Netlify Blobs)

// =====================================================
// CONFIGURATION
// =====================================================
const CONFIG = {
    API_ENDPOINT: '/api/data',
    REFRESH_INTERVAL: 60 * 1000,
    LOCAL_CACHE_KEY: 'cryptoScanCache'
};

const UNIQUE_SYMBOLS = [
    "BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT", "BNBUSDT", "DOGEUSDT", "ADAUSDT",
    "AVAXUSDT", "DOTUSDT", "LINKUSDT", "LTCUSDT", "ATOMUSDT", "XLMUSDT",
    "UNIUSDT", "NEARUSDT", "FILUSDT", "AAVEUSDT", "INJUSDT", "ARBUSDT", "OPUSDT"
];

const COIN_ICONS = {
    'BTC': '₿', 'ETH': 'Ξ', 'SOL': '◎', 'XRP': '✕', 'BNB': '◆',
    'DOGE': 'Ð', 'ADA': '₳', 'AVAX': '🔺', 'DOT': '●', 'LINK': '⬡',
    'LTC': 'Ł', 'ATOM': '⚛', 'XLM': '✦', 'UNI': '🦄', 'NEAR': '◐',
    'FIL': '⬢', 'AAVE': '👻', 'INJ': '💉', 'ARB': '🔷', 'OP': '🔴'
};

// =====================================================
// SIGNAL ANALYSIS - Advanced Algorithm
// =====================================================

/**
 * Calculate trading signal based on RSI and Stochastic
 * Returns: { signal: 'bullish'|'bearish'|'neutral', strength: 1-3, reasons: [] }
 */
function calculateSignal(rsi, stochK) {
    const hasRsi = rsi != null;
    const hasStoch = stochK != null;

    // Need both indicators
    if (!hasRsi || !hasStoch) {
        return { signal: 'neutral', strength: 0, reasons: ['Insufficient data'] };
    }

    let bullPoints = 0;
    let bearPoints = 0;
    const reasons = [];

    // ===== RSI Analysis =====
    if (rsi < 30) {
        bullPoints += 2;
        reasons.push('RSI Oversold');
    } else if (rsi < 40) {
        bullPoints += 1;
        reasons.push('RSI Low');
    } else if (rsi > 70) {
        bearPoints += 2;
        reasons.push('RSI Overbought');
    } else if (rsi > 60) {
        bearPoints += 1;
        reasons.push('RSI High');
    }

    // ===== Stochastic Analysis =====
    if (stochK < 20) {
        bullPoints += 2;
        reasons.push('Stoch Oversold');
    } else if (stochK < 30) {
        bullPoints += 1;
        reasons.push('Stoch Low');
    } else if (stochK > 80) {
        bearPoints += 2;
        reasons.push('Stoch Overbought');
    } else if (stochK > 70) {
        bearPoints += 1;
        reasons.push('Stoch High');
    }

    // ===== Determine Signal =====
    const diff = bullPoints - bearPoints;

    if (diff >= 3) {
        return { signal: 'bullish', strength: 3, reasons };
    } else if (diff >= 2) {
        return { signal: 'bullish', strength: 2, reasons };
    } else if (diff >= 1) {
        return { signal: 'bullish', strength: 1, reasons };
    } else if (diff <= -3) {
        return { signal: 'bearish', strength: 3, reasons };
    } else if (diff <= -2) {
        return { signal: 'bearish', strength: 2, reasons };
    } else if (diff <= -1) {
        return { signal: 'bearish', strength: 1, reasons };
    }

    return { signal: 'neutral', strength: 0, reasons: ['No clear direction'] };
}

/**
 * Get signal display HTML
 */
function getSignalHTML(signalData) {
    const { signal, strength } = signalData;

    if (signal === 'bullish') {
        const bars = '▲'.repeat(strength);
        const color = strength >= 2 ? 'text-success' : 'text-success/70';
        const bg = strength >= 2 ? 'bg-success/20' : 'bg-success/10';
        const label = strength >= 3 ? 'Strong Buy' : strength >= 2 ? 'Buy' : 'Weak Buy';
        return `
            <div class="flex flex-col items-center gap-1">
                <span class="${color} ${bg} px-3 py-1 rounded-full text-xs font-bold">${bars} ${label}</span>
            </div>
        `;
    } else if (signal === 'bearish') {
        const bars = '▼'.repeat(strength);
        const color = strength >= 2 ? 'text-danger' : 'text-danger/70';
        const bg = strength >= 2 ? 'bg-danger/20' : 'bg-danger/10';
        const label = strength >= 3 ? 'Strong Sell' : strength >= 2 ? 'Sell' : 'Weak Sell';
        return `
            <div class="flex flex-col items-center gap-1">
                <span class="${color} ${bg} px-3 py-1 rounded-full text-xs font-bold">${bars} ${label}</span>
            </div>
        `;
    }

    return `
        <div class="flex flex-col items-center gap-1">
            <span class="text-slate-500 bg-slate-500/10 px-3 py-1 rounded-full text-xs font-medium">— Neutral</span>
        </div>
    `;
}

// =====================================================
// STATE
// =====================================================
let state = {
    coins: {},
    timeframe: '15m',
    sortBy: 'symbol',
    sortDesc: false,
    lastServerUpdate: null,
    isLoading: true
};

const tableBody = document.getElementById('coin-table-body');
const updateTimer = document.getElementById('update-timer');

// =====================================================
// API - Fetch from Netlify Function
// =====================================================

async function fetchData() {
    try {
        updateTimer.textContent = 'Updating...';

        const response = await fetch(CONFIG.API_ENDPOINT);
        const result = await response.json();

        if (result.success && result.data) {
            state.coins = result.data.coins || {};
            state.lastServerUpdate = result.data.lastUpdated;
            state.isLoading = false;

            saveToLocalStorage(result.data);
            refreshTableUI();
            updateStatusDisplay();
            updateStatsCards();

            return true;
        } else {
            console.log('Server returned:', result.message);
            return false;
        }
    } catch (e) {
        console.error('Failed to fetch data:', e);

        const cached = loadFromLocalStorage();
        if (cached) {
            state.coins = cached.coins || {};
            state.lastServerUpdate = cached.lastUpdated;
            state.isLoading = false;
            refreshTableUI();
            updateStatusDisplay();
            updateStatsCards();
            updateTimer.textContent = 'Cached data';
        }

        return false;
    }
}

// =====================================================
// LOCAL STORAGE
// =====================================================

function saveToLocalStorage(data) {
    try {
        localStorage.setItem(CONFIG.LOCAL_CACHE_KEY, JSON.stringify(data));
    } catch (e) {
        console.warn('LocalStorage save failed:', e);
    }
}

function loadFromLocalStorage() {
    try {
        const data = localStorage.getItem(CONFIG.LOCAL_CACHE_KEY);
        return data ? JSON.parse(data) : null;
    } catch (e) {
        return null;
    }
}

// =====================================================
// UI FUNCTIONS
// =====================================================

function initTable() {
    tableBody.innerHTML = '';
    UNIQUE_SYMBOLS.forEach((sym, idx) => {
        const tr = document.createElement('tr');
        tr.id = `row-${sym}`;
        tr.className = 'border-b border-white/5 transition-all duration-200 hover:bg-brand-500/5';
        tr.innerHTML = getSkeletonRowHTML(sym, idx);
        tableBody.appendChild(tr);
    });
}

function refreshTableUI() {
    UNIQUE_SYMBOLS.forEach((symbol, idx) => {
        const tr = document.getElementById(`row-${symbol}`);
        const coin = state.coins[symbol];

        if (tr && coin) {
            tr.innerHTML = getRowHTML(coin, idx);
        }
    });
}

function getSkeletonRowHTML(symbol, index) {
    const base = symbol.replace('USDT', '');
    const icon = COIN_ICONS[base] || base.charAt(0);

    return `
        <td class="p-5">
            <div class="flex items-center gap-4">
                <span class="text-slate-600 font-mono text-xs w-5 text-right">${index + 1}</span>
                <div class="coin-icon">${icon}</div>
                <div>
                    <span class="font-bold text-slate-400">${base}</span>
                    <span class="text-xs text-slate-600 ml-1">USDT</span>
                </div>
            </div>
        </td>
        <td class="p-5 text-right"><div class="skeleton h-5 w-20 ml-auto"></div></td>
        <td class="p-5 text-right"><div class="skeleton h-5 w-16 ml-auto"></div></td>
        <td class="p-5 text-center"><div class="skeleton h-5 w-12 mx-auto"></div></td>
        <td class="p-5 text-center"><div class="skeleton h-5 w-14 mx-auto"></div></td>
        <td class="p-5 text-center"><div class="skeleton h-5 w-20 mx-auto"></div></td>
    `;
}

function getRowHTML(coin, index) {
    if (!coin || !coin.price) {
        return getSkeletonRowHTML(coin?.symbol || 'UNKNOWN', index);
    }

    const base = coin.symbol.replace('USDT', '');
    const icon = COIN_ICONS[base] || base.charAt(0);

    const fmtPrice = (p) => {
        if (p < 0.01) return p.toFixed(6);
        if (p < 1) return p.toFixed(4);
        if (p < 100) return p.toFixed(3);
        return p.toLocaleString('en-US', { maximumFractionDigits: 2 });
    };

    const fmtPct = (p) => `${p > 0 ? '+' : ''}${p.toFixed(2)}%`;

    // Get indicators for current timeframe
    const indicators = coin.indicators?.[state.timeframe] || {};
    const rsiVal = indicators.rsi;
    const stochK = indicators.stoch?.k;

    // Calculate signal (RSI + Stochastic only)
    const signalData = calculateSignal(rsiVal, stochK);
    coin._signalData = signalData;

    // Format values
    const fmtRsi = rsiVal != null ? rsiVal.toFixed(1) : '—';
    const fmtStoch = stochK != null ? stochK.toFixed(1) : '—';

    // Change styling
    const changePositive = coin.change >= 0;
    const changeClass = changePositive ? 'change-positive' : 'change-negative';

    // RSI styling
    let rsiClass = 'text-slate-400';
    let rsiLabel = '';
    if (rsiVal != null) {
        if (rsiVal > 70) {
            rsiClass = 'rsi-overbought';
            rsiLabel = '<span class="text-[10px] text-danger/70 block">Overbought</span>';
        } else if (rsiVal < 30) {
            rsiClass = 'rsi-oversold';
            rsiLabel = '<span class="text-[10px] text-success/70 block">Oversold</span>';
        }
    }

    // Stochastic bar
    let stochBar = '';
    if (stochK != null) {
        const width = Math.min(100, Math.max(0, stochK));
        let fillClass = 'neutral';
        if (stochK > 80) fillClass = 'overbought';
        else if (stochK < 20) fillClass = 'oversold';

        stochBar = `
            <div class="flex items-center justify-center gap-2">
                <div class="stoch-bar">
                    <div class="stoch-fill ${fillClass}" style="width: ${width}%"></div>
                </div>
                <span class="text-slate-400 tabular-nums">${fmtStoch}</span>
            </div>
        `;
    } else {
        stochBar = '<span class="no-data">—</span>';
    }

    // Signal HTML
    const signalHTML = getSignalHTML(signalData);

    return `
        <td class="p-5">
            <div class="flex items-center gap-4">
                <span class="text-slate-600 font-mono text-xs w-5 text-right">${index + 1}</span>
                <div class="coin-icon">${icon}</div>
                <div>
                    <span class="font-bold text-white">${base}</span>
                    <span class="text-xs text-slate-500 ml-1">USDT</span>
                </div>
            </div>
        </td>
        <td class="p-5 text-right">
            <span class="font-semibold text-white tabular-nums">$${fmtPrice(coin.price)}</span>
        </td>
        <td class="p-5 text-right">
            <span class="${changeClass}">${fmtPct(coin.change)}</span>
        </td>
        <td class="p-5 text-center">
            <div class="${rsiClass} font-semibold tabular-nums">${fmtRsi}</div>
            ${rsiLabel}
        </td>
        <td class="p-5 text-center">
            ${stochBar}
        </td>
        <td class="p-5 text-center">
            ${signalHTML}
        </td>
    `;
}

function updateStatusDisplay() {
    if (state.lastServerUpdate) {
        const lastUpdate = new Date(state.lastServerUpdate);
        const now = new Date();
        const diffMinutes = Math.floor((now - lastUpdate) / 60000);

        if (diffMinutes < 1) {
            updateTimer.innerHTML = `<span class="text-accent-400">Live</span> · ${state.timeframe.toUpperCase()}`;
        } else if (diffMinutes < 60) {
            updateTimer.innerHTML = `${diffMinutes}m ago · ${state.timeframe.toUpperCase()}`;
        } else {
            const hours = Math.floor(diffMinutes / 60);
            updateTimer.innerHTML = `${hours}h ago · ${state.timeframe.toUpperCase()}`;
        }
    } else {
        updateTimer.textContent = 'Connecting...';
    }
}

function updateStatsCards() {
    const coins = Object.values(state.coins).filter(c => c && c.indicators?.[state.timeframe]);

    let bullish = 0, bearish = 0, neutral = 0;

    coins.forEach(coin => {
        const indicators = coin.indicators?.[state.timeframe] || {};
        const signalData = calculateSignal(indicators.rsi, indicators.stoch?.k);

        if (signalData.signal === 'bullish') bullish++;
        else if (signalData.signal === 'bearish') bearish++;
        else neutral++;
    });

    const statCoins = document.getElementById('stat-coins');
    const statBullish = document.getElementById('stat-bullish');
    const statBearish = document.getElementById('stat-bearish');
    const statNeutral = document.getElementById('stat-neutral');

    if (statCoins) statCoins.textContent = Object.keys(state.coins).length || 20;
    if (statBullish) statBullish.textContent = bullish || '0';
    if (statBearish) statBearish.textContent = bearish || '0';
    if (statNeutral) statNeutral.textContent = neutral || '0';
}

// =====================================================
// SORTING
// =====================================================

function getSignalScore(coin) {
    const indicators = coin.indicators?.[state.timeframe] || {};
    const signalData = calculateSignal(indicators.rsi, indicators.stoch?.k);

    if (signalData.signal === 'bullish') return signalData.strength;
    if (signalData.signal === 'bearish') return -signalData.strength;
    return 0;
}

function renderSortedTable() {
    const coinsArray = Object.values(state.coins).filter(c => c && c.price);

    coinsArray.sort((a, b) => {
        const aInd = a.indicators?.[state.timeframe] || {};
        const bInd = b.indicators?.[state.timeframe] || {};

        let valA, valB;

        if (state.sortBy === 'symbol') {
            return state.sortDesc ? b.symbol.localeCompare(a.symbol) : a.symbol.localeCompare(b.symbol);
        }
        if (state.sortBy === 'price') { valA = a.price || 0; valB = b.price || 0; }
        else if (state.sortBy === 'change') { valA = a.change || 0; valB = b.change || 0; }
        else if (state.sortBy === 'rsi') { valA = aInd.rsi || 0; valB = bInd.rsi || 0; }
        else if (state.sortBy === 'stoch') { valA = aInd.stoch?.k || 0; valB = bInd.stoch?.k || 0; }
        else if (state.sortBy === 'signal') { valA = getSignalScore(a); valB = getSignalScore(b); }

        return state.sortDesc ? valB - valA : valA - valB;
    });

    tableBody.innerHTML = '';
    coinsArray.forEach((coin, idx) => {
        const tr = document.createElement('tr');
        tr.id = `row-${coin.symbol}`;
        tr.className = 'border-b border-white/5 transition-all duration-200 hover:bg-brand-500/5';
        tr.innerHTML = getRowHTML(coin, idx);
        tableBody.appendChild(tr);
    });
}

window.sortTable = function (column) {
    if (state.sortBy === column) state.sortDesc = !state.sortDesc;
    else { state.sortBy = column; state.sortDesc = true; }
    renderSortedTable();
};

window.changeTimeframe = function (newTf) {
    document.querySelectorAll('.tf-btn').forEach(btn => {
        btn.className = 'tf-btn px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 text-slate-400 hover:text-white hover:bg-white/5';
    });

    const activeBtn = document.getElementById(`btn-${newTf}`);
    if (activeBtn) {
        activeBtn.className = 'tf-btn px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 bg-gradient-to-r from-brand-500 to-brand-600 text-white shadow-lg shadow-brand-500/30';
    }

    state.timeframe = newTf;
    refreshTableUI();
    updateStatusDisplay();
    updateStatsCards();
};

// =====================================================
// INITIALIZATION
// =====================================================

async function initialize() {
    initTable();

    const cached = loadFromLocalStorage();
    if (cached && cached.coins) {
        state.coins = cached.coins;
        state.lastServerUpdate = cached.lastUpdated;
        refreshTableUI();
        updateStatsCards();
        updateTimer.textContent = 'Loading fresh data...';
    }

    await fetchData();
    setInterval(fetchData, CONFIG.REFRESH_INTERVAL);
}

initialize();
