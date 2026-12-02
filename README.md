# Piyasalar

EUR/USD, ons/gram altın, Brent, USD/TRY, EUR/TRY, BIST 100/30, SOFR,
TR 2Y tahvil ve ABD 2Y / 5Y / 10Y faizleri tek ekranda.

- `public/` → web sitesi (telefonda "Ana Ekrana Ekle" ile uygulama gibi açılır)
- `netlify/functions/piyasa.mjs` → verileri toplayan fonksiyon (`/api/piyasa`)
- `iphone-widget-scriptable.js` → iPhone ana ekran widget'ı (Scriptable uygulaması)

Kaynaklar: Yahoo Finance (kur, altın, Brent, BIST), TradingView (tahvil faizleri),
NY Fed (SOFR). Gram altın = ons × USD/TRY ÷ 31,1035.
Ons altın, vadeli kontrattan (GC=F) alınır; spot fiyattan birkaç dolar farklı olabilir.
