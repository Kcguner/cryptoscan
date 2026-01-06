# Netlify Deployment Rehberi

Bu klasör Netlify'da yayınlanmak üzere hazırlanmış versiyondur.

## Netlify'da Yayınlama Adımları

### 1. GitHub'a Yükleyin (Opsiyonel ama Önerilen)

```bash
cd crypto-dashboard-netlify
git init
git add .
git commit -m "Initial commit"
git remote add origin <your-github-repo-url>
git push -u origin main
```

### 2. Netlify'da Deploy Edin

#### Yöntem A: GitHub ile (Önerilen)
1. [Netlify](https://app.netlify.com) hesabınıza giriş yapın
2. "Add new site" > "Import an existing project" tıklayın
3. GitHub repository'nizi seçin
4. Build ayarları:
   - **Build command:** Boş bırakın (statik site)
   - **Publish directory:** `.` (nokta)
   - **Functions directory:** `netlify/functions`
5. "Deploy site" butonuna tıklayın

#### Yöntem B: Manuel Upload (Drag & Drop)
1. [Netlify](https://app.netlify.com) hesabınıza giriş yapın
2. "Add new site" > "Deploy manually" tıklayın
3. `crypto-dashboard-netlify` klasörünü sürükleyip bırakın
4. Deploy tamamlanana kadar bekleyin

### 3. Site Hazır!

Netlify size otomatik bir URL verecek (örn: `https://your-site-name.netlify.app`)

## Önemli Notlar

- ✅ **CORS Sorunu Yok**: Netlify Functions sayesinde CoinGecko API'sine sunucu tarafından erişiliyor
- ✅ **Geo-Blocking Yok**: CoinGecko API coğrafi kısıtlama yapmıyor (Binance 451 hatası vermiyordu)
- ✅ **Otomatik SSL**: Netlify otomatik HTTPS sağlar
- ✅ **Ücretsiz**: Netlify'ın ücretsiz planı bu proje için yeterli
- ⚠️ **API Değişikliği**: Netlify versiyonu **CoinGecko API** kullanır (Binance değil)
- ⚠️ **Rate Limits**: CoinGecko ücretsiz plan: 10-50 request/dakika (yeterli olmalı)

## Dosya Yapısı

```
crypto-dashboard-netlify/
├── index.html              # Ana sayfa
├── app.js                  # JavaScript (CoinGecko API kullanır)
├── styles.css              # CSS stilleri
├── netlify.toml            # Netlify konfigürasyonu
└── netlify/
    └── functions/
        ├── crypto-proxy.js     # CoinGecko API proxy (Ana)
        └── binance-proxy.js    # Eski Binance proxy (Kullanılmıyor)
```

## Sorun Giderme

### Veriler Yüklenmiyor (Sadece İsimler Görünüyor)

**Neden:** Netlify Functions düzgün çalışmıyor olabilir.

**Çözüm:**
1. Netlify Dashboard'a gidin
2. **Functions** sekmesini açın
3. `binance-proxy` fonksiyonunu bulun
4. **Logs** butonuna tıklayın
5. Hata mesajlarını kontrol edin

**Yaygın Hatalar:**

- **"fetch is not defined"**: `netlify.toml` dosyasında `NODE_VERSION = "18"` olduğundan emin olun
- **"CORS error"**: Function'da CORS headers doğru ayarlanmış, sorun başka bir yerde
- **"429 Too Many Requests"**: Binance rate limit aşıldı, birkaç dakika bekleyin

### Deploy Sonrası Kontrol Listesi

✅ **Netlify Dashboard > Functions** sekmesinde `binance-proxy` görünüyor mu?  
✅ **Site Settings > Build & Deploy** kısmında build başarılı mı?  
✅ **Functions** sekmesinde son çağrılar (invocations) var mı?  
✅ Browser Console'da (F12) hata var mı?

### Manuel Test

Netlify'da deploy edildikten sonra şu URL'yi test edin:

```
https://your-site.netlify.app/.netlify/functions/binance-proxy?endpoint=ticker&symbol=BTCUSDT
```

Eğer JSON response dönüyorsa, function çalışıyor demektir.

### Deploy Hatası

- `netlify.toml` dosyasının **root** dizinde olduğundan emin olun
- Functions klasörünün `netlify/functions` yolunda olduğunu kontrol edin
- `binance-proxy.js` dosyasının doğru konumda olduğunu doğrulayın

### Hala Çalışmıyor mu?

**Alternatif Çözüm:** Netlify Functions yerine başka bir CORS proxy kullanın:

`app.js` dosyasında şu satırı bulun:
```javascript
const API_BASE = '/.netlify/functions/binance-proxy';
```

Şununla değiştirin:
```javascript
const API_BASE = 'https://corsproxy.io/?https://fapi.binance.com/fapi/v1';
```

**Not:** Bu geçici bir çözümdür ve ücretsiz proxy servisleri güvenilir olmayabilir.

## Localhost vs Netlify Farkları

| Özellik | Localhost | Netlify |
|---------|-----------|---------|
| API Erişimi | Doğrudan Binance | Netlify Functions üzerinden |
| CORS | Sorun yok (localhost) | Functions ile çözüldü |
| Deployment | Python server | Netlify CDN |
