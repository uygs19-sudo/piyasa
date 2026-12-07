// BIST'in büyükleri: ısı haritası için fiyat, günlük değişim ve piyasa değeri.
// Adres: /api/bist30
const LIST = ["THYAO","ASELS","KCHOL","GARAN","AKBNK","BIMAS","TUPRS","ISCTR","FROTO","YKBNK","SAHOL","EREGL","SISE","TCELL",
  "PGSUS","TOASO","ENKAI","ARCLK","PETKM","SASA","HEKTS","TTKOM","MGROS","CCOLA","AEFES","ALARK","EKGYO","KRDMD","OYAKC","ASTOR"];
const UA = {
  "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",
  Accept: "application/json,text/plain,*/*",
  "Content-Type": "application/json",
};
export default async () => {
  let items = [];
  try {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch("https://scanner.tradingview.com/turkey/scan", {
      method: "POST", headers: UA, signal: ctl.signal,
      body: JSON.stringify({ symbols: { tickers: LIST.map(t => "BIST:" + t), query: { types: [] } }, columns: ["close", "change", "market_cap_basic"] }),
    });
    clearTimeout(tm);
    if (r.ok) {
      const j = await r.json();
      items = (j.data || []).map(row => {
        const [price, chg, cap] = row.d || [];
        return { t: String(row.s).replace("BIST:", ""), price, chg, cap };
      }).filter(i => i.price != null);
    }
  } catch (_) {}
  items.sort((a, b) => (b.cap || 0) - (a.cap || 0));
  return new Response(JSON.stringify({ updated: new Date().toISOString(), items }), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=60",
      "Netlify-CDN-Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
    },
  });
};
export const config = { path: "/api/bist30" };
