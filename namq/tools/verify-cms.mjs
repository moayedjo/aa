// يتحقق من ربط أداة الإعداد بالمتجر عبر Wix CMS (NamqTemplates)
// الاستخدام: node verify-cms.mjs [local|live]
import { chromium, devices } from "playwright";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const mode = process.argv[2] || "local";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../live");
const OUT = path.resolve(ROOT, "../test-output");
let base = "https://headless-ibjkosqmrcj-adlimoayed710-140d.wix-site-host.com", srv;
if (mode === "local") {
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json" };
  srv = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html";
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
  }).listen(8791);
  base = "http://localhost:8791";
}
const res = []; const ok = (n, c, d = "") => { res.push({ n, ok: !!c, d }); console.log((c ? "✓ " : "✗ ") + n + (d ? " — " + d : "")); };
const b = await chromium.launch();
try {
  const ctx = await b.newContext({ ...devices["iPhone 13"] });
  const pg = await ctx.newPage();
  const errs = []; pg.on("pageerror", e => errs.push("editor: " + e.message + " @ " + (e.stack||"").split("\n").slice(1,3).join(" ")));
  const slug = "دعوة-زفاف-قوس-الورد-ستوري-1080-1920";
  await pg.goto(base + "/editor.html?mode=static&p=" + encodeURIComponent(slug), { waitUntil: "load" });
  await pg.waitForFunction(() => window.NAMQ && window.NAMQ.ready, null, { timeout: 15000 });
  await pg.evaluate(() => window.NAMQ.ready);
  await pg.waitForTimeout(800);
  const st = await pg.evaluate(() => { const s = window.NAMQ.state; return { texts: JSON.stringify(s).slice(0, 4000) }; });
  ok("المحرر يقرأ القالب المنشور من Wix", /"templateId":"cms-/.test(st.texts), st.texts.slice(0, 80));
  ok("نص الدعوة من التعريف", /زفاف|يتشرف|أحمد|سارة/.test(st.texts), st.texts.slice(0, 200));
  const segHidden = await pg.evaluate(() => document.getElementById("seg").hidden);
  ok("أزرار ثابت/متحرك مخفية للقالب المنشور", segHidden);
  const px = await pg.evaluate(() => { const c = document.getElementById("pv"); const d = c.getContext("2d").getImageData(Math.floor(c.width * 0.1), Math.floor(c.height * 0.05), 1, 1).data; return [...d]; });
  ok("خلفية القالب الوردية مرسومة", px[0] > 150 && px[0] >= px[2] - 10 && px[3] === 255, px.join(","));
  await pg.screenshot({ path: path.join(OUT, "cms-editor-" + mode + ".png") });
  // منتج بلا قالب منشور يبقى على القالب الداخلي
  await pg.goto(base + "/editor.html?mode=static", { waitUntil: "load" });
  await pg.evaluate(() => window.NAMQ.ready);
  const st2 = await pg.evaluate(() => JSON.stringify(window.NAMQ.state));
  ok("بدون منتج: القالب الداخلي كما هو", st2 !== st.texts && !st2.includes("قوس الورد"));
  // أداة الإعداد: بطاقة النشر
  const sp = await ctx.newPage(); sp.on("pageerror", e => errs.push("studio: " + e.message + " @ " + (e.stack||"").split("\n").slice(1,3).join(" ")));
  await sp.goto(base + "/studio.html", { waitUntil: "load" });
  await sp.click("#new").catch(() => {});
  await sp.waitForFunction(() => document.querySelectorAll("#pubProd option").length >= 5, null, { timeout: 15000 });
  const n = await sp.locator("#pubProd option").count();
  ok("قائمة المنتجات في بطاقة النشر", n >= 5, n + " خيار");
  await sp.waitForFunction(() => !/جارٍ/.test(document.getElementById("pubList").textContent), null, { timeout: 15000 });
  const lt = await sp.locator("#pubList").innerText();
  ok("قائمة المنشور تعرض قوالب CMS", lt.includes("قوس الورد"), lt.slice(0, 80));
  await sp.selectOption("#pubProd", slug);
  ok("الرابط المختصر يظهر", (await sp.locator("#pubSlug").innerText()) === slug);
  ok("لا أخطاء جافاسكربت", errs.length === 0, errs.join(" | "));
} finally { await b.close(); srv && srv.close(); }
fs.writeFileSync(path.join(OUT, "verify-cms-" + mode + ".json"), JSON.stringify(res, null, 1));
console.log(res.filter(r => r.ok).length + "/" + res.length);
