// Geçici: TR 2Y kaynaklarını incelemek için
const UA = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",
  Accept: "text/html,application/json,*/*",
  "Accept-Language": "tr-TR,tr;q=0.9",
};
const URLS = [
  "https://www.doviz.com/tahvil/tr-2-yillik-tahvil",
  "https://www.bloomberght.com/tahvil/faiz",
];
export default async () => {
  const out = [];
  for (const u of URLS) {
    try {
      const r = await fetch(u, { headers: UA });
      const t = await r.text();
      const snips = [];
      const re = /TAHVIL/g;
      let m;
      while ((m = re.exec(t)) && snips.length < 6) snips.push(t.slice(Math.max(0, m.index - 150), m.index + 250));
      out.push({ u, status: r.status, len: t.length, snips });
    } catch (e) {
      out.push({ u, err: String(e) });
    }
  }
  return new Response(JSON.stringify(out, null, 1), { headers: { "Content-Type": "application/json" } });
};
export const config = { path: "/api/debug" };
