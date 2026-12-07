// İsimsiz kullanım sayacı. Kimlik, IP ya da cihaz bilgisi kaydetmez.
// POST /api/sayac  {"e":"tema:kartlar"}  -> olayı kaydeder (her olay ayrı bir kayıt; üst üste yazma yok)
// GET  /api/sayac?anahtar=GIZLI        -> sadece anahtarı bilen toplamları görür
import { getStore } from "@netlify/blobs";

const OK = /^[a-z0-9:_-]{1,40}$/;
const store = () => getStore({ name: "sayac", consistency: "strong" });
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

export default async (req) => {
  const url = new URL(req.url);
  if (req.method === "POST") {
    let e = "";
    try { e = String((await req.json()).e || ""); } catch (_) {}
    if (!OK.test(e)) return json({ ok: false }, 400);
    const day = new Date().toISOString().slice(0, 10);
    const key = `${day}/${e}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    try { await store().set(key, "1"); } catch (_) { return json({ ok: false }, 500); }
    return json({ ok: true });
  }
  const secret = process.env.SAYAC_ANAHTAR;
  if (!secret || url.searchParams.get("anahtar") !== secret) return json({ hata: "yetkisiz" }, 403);
  const { blobs } = await store().list();
  const toplam = {}, gunluk = {};
  for (const { key } of blobs) {
    const [day, e] = key.split("/");
    toplam[e] = (toplam[e] || 0) + 1;
    (gunluk[day] ||= {})[e] = (gunluk[day][e] || 0) + 1;
  }
  const sirali = Object.fromEntries(Object.entries(toplam).sort((a, b) => b[1] - a[1]));
  return json({ toplam: sirali, gunluk });
};
export const config = { path: "/api/sayac" };
