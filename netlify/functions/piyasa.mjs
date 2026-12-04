// Piyasa verilerini toplayıp tek JSON olarak döndüren Netlify fonksiyonu.
// Adres: /api/piyasa
const UA = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",
  Accept: "application/json,text/plain,*/*",
};

const withTimeout = (p, ms = 7000) =>
  Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);

// Yahoo Finance: anlık fiyat + önceki kapanış
async function yahoo(sym) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1d&interval=5m`;
  const r = await withTimeout(fetch(url, { headers: UA }));
  if (!r.ok) throw new Error(`yahoo ${sym} ${r.status}`);
  const j = await r.json();
  const m = j?.chart?.result?.[0]?.meta;
  if (!m || m.regularMarketPrice == null) throw new Error(`yahoo ${sym} boş`);
  const price = m.regularMarketPrice;
  const prev = m.chartPreviousClose ?? m.previousClose ?? null;
  return { price, prev };
}

// TradingView tarayıcı API'si: tahvil faizleri (TR 2Y dahil)
async function tradingview(tickers) {
  const body = JSON.stringify({
    symbols: { tickers, query: { types: [] } },
    columns: ["close", "change_abs", "change"],
  });
  // Her piyasa (döviz, emtia, BIST, tahvil) farklı uç noktada olabilir:
  // hepsini paralel sorup sonuçları birleştiriyoruz.
  const eps = ["global", "forex", "cfd", "turkey", "bond", "bonds", "america", "futures", "crypto", "coin"];
  const out = {};
  await Promise.all(
    eps.map(async (ep) => {
      try {
        const r = await withTimeout(
          fetch(`https://scanner.tradingview.com/${ep}/scan`, {
            method: "POST",
            headers: { ...UA, "Content-Type": "application/json" },
            body,
          })
        );
        if (!r.ok) return;
        const j = await r.json();
        for (const row of j?.data || []) {
          const [close, chgAbs] = row.d || [];
          if (close != null && !out[row.s])
            out[row.s] = { price: close, prev: chgAbs != null ? close - chgAbs : null };
        }
      } catch (_) {}
    })
  );
  return out;
}

// TR 2Y gösterge tahvil (bileşik faiz): doviz.com, yedek BloombergHT
const trNum = (x) => parseFloat(x.replace(/\./g, "").replace(",", "."));
function afterKey(html, key) {
  const re = new RegExp(`${key}["'][\\s\\S]{0,300}?>\\s*(\\d{1,3},\\d{2,3})\\s*<`, "g");
  const m = re.exec(html);
  return m ? trNum(m[1]) : null;
}
async function page(url) {
  const r = await withTimeout(
    fetch(url, { headers: { ...UA, Accept: "text/html", "Accept-Language": "tr-TR,tr;q=0.9" } })
  );
  if (!r.ok) throw new Error(`${url} ${r.status}`);
  return r.text();
}
const sane = (v) => v != null && v > 5 && v < 150;
async function tr2y() {
  try {
    const h = await page("https://www.doviz.com/tahvil/tr-2-yillik-tahvil");
    const price = afterKey(h, "TAHVIL");
    const pm = /Önceki Kapanış[\s\S]{0,300}?(\d{1,3},\d{2,3})/.exec(h);
    const prev = pm ? trNum(pm[1]) : null;
    if (sane(price)) return { price, prev: sane(prev) ? prev : null, src: "doviz" };
  } catch (_) {}
  const h = await page("https://www.bloomberght.com/tahvil/faiz");
  const price = afterKey(h, "TAHVIL");
  if (sane(price)) return { price, prev: null, src: "bloomberght" };
  throw new Error("tr2y bulunamadı");
}

// NY Fed: SOFR
async function sofr() {
  const r = await withTimeout(
    fetch("https://markets.newyorkfed.org/api/rates/secured/sofr/last/2.json", { headers: UA })
  );
  if (!r.ok) throw new Error(`sofr ${r.status}`);
  const j = await r.json();
  const [a, b] = j.refRates || [];
  return { price: a.percentRate, prev: b?.percentRate ?? null, date: a.effectiveDate };
}

const settle = async (p) => {
  try {
    return await p;
  } catch (e) {
    return null;
  }
};

const ONS_GRAM = 31.1034768;

// TradingView sembolleri (ilk bulunan kullanılır)
const TV = {
  eurusd: ["FX:EURUSD", "FX_IDC:EURUSD"],
  ons: ["OANDA:XAUUSD", "TVC:GOLD"],
  brent: ["TVC:UKOIL", "FX:UKOIL"],
  usdtry: ["FX_IDC:USDTRY", "FX:USDTRY"],
  eurtry: ["FX_IDC:EURTRY", "FX:EURTRY"],
  bist100: ["BIST:XU100"],
  bist30: ["BIST:XU030"],
  btc: ["BITSTAMP:BTCUSD", "COINBASE:BTCUSD", "BINANCE:BTCUSDT"],
  eth: ["BITSTAMP:ETHUSD", "COINBASE:ETHUSD", "BINANCE:ETHUSDT"],
  xrp: ["BITSTAMP:XRPUSD", "COINBASE:XRPUSD", "BINANCE:XRPUSDT"],
};

export default async () => {
  const yahooSyms = {
    eurusd: "EURUSD=X",
    ons: "GC=F",
    brent: "BZ=F",
    usdtry: "USDTRY=X",
    eurtry: "EURTRY=X",
    bist100: "XU100.IS",
    bist30: "XU030.IS",
    btc: "BTC-USD",
    eth: "ETH-USD",
    xrp: "XRP-USD",
    us2y_y: "2YY=F",
    us5y_y: "^FVX",
    us10y_y: "^TNX",
  };
  const ykeys = Object.keys(yahooSyms);

  const [yres, tv, s, trb] = await Promise.all([
    Promise.all(ykeys.map((k) => settle(yahoo(yahooSyms[k])))),
    settle(tradingview(Object.values(TV).flat().concat(["TVC:TR02Y", "TVC:US02Y", "TVC:US05Y", "TVC:US10Y"]))),
    settle(sofr()),
    settle(tr2y()),
  ]);
  const t = tv || {};
  // Önce TradingView (Yahoo sunucu isteklerini sık sık engelliyor), yoksa Yahoo
  const y = Object.fromEntries(
    ykeys.map((k, i) => {
      const hit = (TV[k] || []).map((s) => t[s]).find(Boolean);
      return [k, hit || yres[i]];
    })
  );

  // Gram altın (TL) = ons ($) × USD/TRY ÷ 31,1035
  let gram = null;
  if (y.ons && y.usdtry) {
    gram = {
      price: (y.ons.price * y.usdtry.price) / ONS_GRAM,
      prev: y.ons.prev && y.usdtry.prev ? (y.ons.prev * y.usdtry.prev) / ONS_GRAM : null,
    };
  }

  const pct = (d) => (d && d.prev ? ((d.price - d.prev) / d.prev) * 100 : null);
  const bp = (d) => (d && d.prev != null ? (d.price - d.prev) * 100 : null);

  const items = [
    { key: "eurusd", label: "EUR/USD", d: y.eurusd, dec: 4, type: "pct" },
    { key: "ons", label: "Ons Altın", d: y.ons, dec: 2, type: "pct", prefix: "$" },
    { key: "gram", label: "Gram Altın", d: gram, dec: 2, type: "pct", suffix: " ₺" },
    { key: "brent", label: "Brent Petrol", d: y.brent, dec: 2, type: "pct", prefix: "$" },
    { key: "usdtry", label: "USD/TRY", d: y.usdtry, dec: 4, type: "pct" },
    { key: "eurtry", label: "EUR/TRY", d: y.eurtry, dec: 4, type: "pct" },
    { key: "bist100", label: "BIST 100", d: y.bist100, dec: 2, type: "pct" },
    { key: "bist30", label: "BIST 30", d: y.bist30, dec: 2, type: "pct" },
    { key: "btc", label: "Bitcoin", d: y.btc, dec: 0, type: "pct", prefix: "$" },
    { key: "eth", label: "Ethereum", d: y.eth, dec: 2, type: "pct", prefix: "$" },
    { key: "xrp", label: "XRP", d: y.xrp, dec: 4, type: "pct", prefix: "$" },
    { key: "sofr", label: "SOFR", d: s, dec: 2, type: "bp", prefix: "%" },
    { key: "tr2y", label: "TR 2Y Tahvil", d: trb || t["TVC:TR02Y"], dec: 2, type: "bp", prefix: "%" },
    { key: "us2y", label: "ABD 2Y", d: t["TVC:US02Y"] || y.us2y_y, dec: 3, type: "bp", prefix: "%" },
    { key: "us5y", label: "ABD 5Y", d: t["TVC:US05Y"] || y.us5y_y, dec: 3, type: "bp", prefix: "%" },
    { key: "us10y", label: "ABD 10Y", d: t["TVC:US10Y"] || y.us10y_y, dec: 3, type: "bp", prefix: "%" },
  ].map(({ d, type, ...rest }) => ({
    ...rest,
    type,
    value: d ? d.price : null,
    change: d ? (type === "bp" ? bp(d) : pct(d)) : null,
  }));

  return new Response(JSON.stringify({ updated: new Date().toISOString(), items }), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=30",
      "Netlify-CDN-Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
    },
  });
};

export const config = { path: "/api/piyasa" };
