# Piyasalar

EUR/USD, ons/gram altın, Brent, USD/TRY, EUR/TRY, BIST 100/30, SOFR,
TR 2Y tahvil ve ABD 2Y / 5Y / 10Y faizleri tek ekranda.

- `public/` → web sitesi (telefonda "Ana Ekrana Ekle" ile uygulama gibi açılır)
- `netlify/functions/piyasa.mjs` → verileri toplayan fonksiyon (`/api/piyasa`)
- `iphone-widget-scriptable.js` → iPhone ana ekran widget'ı (Scriptable uygulaması)

Kaynaklar: TradingView (kur, altın, Brent, BIST, tahvil faizleri; Yahoo yedek),
NY Fed (SOFR), doviz.com / BloombergHT (TR 2Y gösterge tahvil, bileşik faiz). Gram altın = ons × USD/TRY ÷ 31,1035.
Ons altın spot fiyattır (XAUUSD).
