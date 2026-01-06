# Netlify Deploy Kontrol Listesi

## ⚠️ ÖNEMLI: Şu dosyaların güncel olduğundan emin olun:

### 1. app.js Kontrolü
Dosyayı açın ve şu satırı arayın:
```javascript
const API_BASE = '/.netlify/functions/crypto-proxy';
```

❌ Eğer `binance-proxy` yazıyorsa **YANLIŞ**  
✅ `crypto-proxy` yazmalı

### 2. Functions Klasörü Kontrolü
`netlify/functions/` klasöründe şu dosyalar olmalı:
- ✅ `crypto-proxy.js` (YENİ - Bu kullanılacak)
- ⚠️ `binance-proxy.js` (ESKİ - Silinebilir)

### 3. Deploy Adımları

#### A. Manuel Upload (Önerilen)
1. `crypto-dashboard-netlify` klasörünün TAMAMINI seçin
2. Netlify'a sürükleyip bırakın
3. "Clear cache and deploy" seçeneğini kullanın

#### B. Git ile Deploy
```bash
cd crypto-dashboard-netlify
git add .
git commit -m "Switch to CoinGecko API"
git push
```

### 4. Deploy Sonrası Kontrol

Deploy tamamlandıktan sonra:

1. **Functions Sekmesi**: `crypto-proxy` görünüyor mu?
2. **Test URL**: 
   ```
   https://YOUR-SITE.netlify.app/.netlify/functions/crypto-proxy?endpoint=ticker&symbol=BTCUSDT
   ```
3. **Browser Console** (F12): Hangi URL'lere istek atıyor?

### 5. Hala Çalışmıyor mu?

**Geçici Çözüm - Direkt CoinGecko:**

`app.js` dosyasını açın ve `fetchMarketData` fonksiyonunu şununla değiştirin:

```javascript
async function fetchMarketData(symbol) {
    try {
        // Direct CoinGecko call (no function needed)
        const coinId = symbol.replace('USDT', '').toLowerCase();
        const [priceData, chartData] = await Promise.all([
            fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${coinId}&vs_currencies=usd&include_24hr_change=true`).then(r => r.json()),
            fetch(`https://api.coingecko.com/api/v3/coins/${coinId}/market_chart?vs_currency=usd&days=7`).then(r => r.json())
        ]);
        
        const data = priceData[coinId];
        const klines = chartData.prices.map(p => [p[0], p[1], p[1]*1.001, p[1]*0.999, p[1], 0]);
        
        return processData(symbol, {
            symbol: symbol,
            lastPrice: data.usd.toString(),
            priceChangePercent: data.usd_24h_change.toString()
        }, klines);
    } catch(e) {
        console.log(`Failed ${symbol}:`, e);
        return { symbol, error: true };
    }
}
```

Bu direkt CoinGecko'ya bağlanır (function olmadan).
