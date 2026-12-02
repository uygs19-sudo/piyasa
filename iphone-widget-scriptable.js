// iPhone ana ekran widget'ı — Scriptable uygulaması için
// 1) Aşağıdaki SITE adresini kendi Netlify adresinle değiştir.
// 2) Widget'ı "Büyük" boyutta eklersen tüm kalemler sığar.
const SITE = "https://SENIN-SITEN.netlify.app";

const BONDS = ["sofr", "tr2y", "us2y", "us5y", "us10y"];
const nf = (v, d) =>
  v == null ? "—" : v.toLocaleString("tr-TR", { minimumFractionDigits: d, maximumFractionDigits: d });

const req = new Request(SITE + "/api/piyasa");
let data;
try { data = await req.loadJSON(); } catch (e) { data = null; }

const w = new ListWidget();
w.backgroundColor = new Color("#0b0d10");
w.setPadding(12, 14, 12, 14);
w.url = SITE;
w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

const head = w.addStack();
const h = head.addText("PİYASALAR");
h.font = Font.semiboldSystemFont(11); h.textColor = new Color("#8a93a0");
head.addSpacer();
const tm = head.addText(data ? new Date(data.updated).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) : "—");
tm.font = Font.systemFont(10); tm.textColor = new Color("#8a93a0");
w.addSpacer(6);

const fam = config.widgetFamily || "large";
let items = data ? data.items : [];
if (fam === "medium") items = items.filter(i => ["usdtry","eurtry","gram","bist100","tr2y","us10y"].includes(i.key));
if (fam === "small") items = items.filter(i => ["usdtry","gram","bist100","us10y"].includes(i.key));

const sz = fam === "large" ? 12 : 11;
for (const it of items) {
  const r = w.addStack(); r.centerAlignContent();
  const l = r.addText(it.label); l.font = Font.systemFont(sz); l.textColor = new Color("#cfd5dd");
  r.addSpacer();
  const v = r.addText(it.value == null ? "—" : (it.prefix || "") + nf(it.value, it.dec) + (it.suffix || ""));
  v.font = Font.semiboldMonospacedSystemFont(sz); v.textColor = Color.white();
  if (fam !== "small") {
    r.addSpacer(8);
    let txt = "", col = new Color("#8a93a0");
    if (it.change != null) {
      const up = it.change > 0, down = it.change < 0;
      col = up ? new Color("#3ecf6e") : down ? new Color("#ff5a5f") : col;
      txt = (up ? "▲" : down ? "▼" : "•") +
        (it.type === "bp" ? nf(Math.abs(it.change), 0) + "bp" : nf(Math.abs(it.change), 2) + "%");
    }
    const cs = r.addStack(); cs.size = new Size(58, 0);
    cs.addSpacer();
    const c = cs.addText(txt); c.font = Font.monospacedSystemFont(sz - 2); c.textColor = col;
  }
  w.addSpacer(fam === "large" ? 3 : 2);
}
if (!data) { const e = w.addText("Veri alınamadı"); e.textColor = new Color("#ff5a5f"); e.font = Font.systemFont(11); }

if (config.runsInWidget) Script.setWidget(w); else await w.presentLarge();
Script.complete();
