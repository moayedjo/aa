// يتحقق من: صفحتي المساعدة والسياسات، التاريخ الهجري في الكِت، زر MP4 وتسجيل الفيديو
// الاستخدام: node verify-extras.mjs [local|live]
import { chromium, devices } from "playwright";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const mode = process.argv[2] || "local";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../live");
let base = "https://headless-ibjkosqmrcj-adlimoayed710-140d.wix-site-host.com", srv;
if (mode === "local") {
  const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".mp4": "video/mp4" };
  srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    const st = fs.statSync(f), ct = T[path.extname(f)] || "application/octet-stream", rg = q.headers.range;
    if (rg) { const [s, e] = rg.replace("bytes=", "").split("-"); const a = +s, z = e ? +e : st.size - 1; r.writeHead(206, { "content-type": ct, "content-range": `bytes ${a}-${z}/${st.size}`, "accept-ranges": "bytes", "content-length": z - a + 1 }); fs.createReadStream(f, { start: a, end: z }).pipe(r); }
    else { r.writeHead(200, { "content-type": ct, "content-length": st.size }); fs.createReadStream(f).pipe(r); } }).listen(8800);
  base = "http://localhost:8800";
}
const res = []; const ok = (n, c, d = "") => { res.push({ n, ok: !!c }); console.log((c ? "✓ " : "✗ ") + n + (d ? " — " + d : "")); };
const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
const errs = [];
try {
  const ctx = await b.newContext({ ...devices["iPhone 13"], acceptDownloads: true });
  const pg = await ctx.newPage(); pg.on("pageerror", (e) => errs.push(e.message));
  for (const [p, h] of [["/help.html", "المساعدة والأسئلة الشائعة"], ["/policies.html", "الشروط والسياسات"]]) {
    await pg.goto(base + p, { waitUntil: "load" });
    ok("صفحة " + p + " بالعربية", (await pg.locator(".ar h1").innerText()) === h && !(await pg.locator(".en").isVisible()));
  }
  await pg.evaluate(() => localStorage.setItem("namq-lang", "en")); await pg.reload({ waitUntil: "load" });
  ok("السياسات بالإنجليزية", (await pg.locator(".en h1").isVisible()) && !(await pg.locator(".ar").isVisible()) && /Terms/.test(await pg.title()));
  await pg.evaluate(() => localStorage.setItem("namq-lang", "ar"));
  await pg.goto(base + "/index.html", { waitUntil: "load" }); await pg.waitForTimeout(1500);
  ok("روابط المساعدة والسياسات في الرئيسية", (await pg.locator('.footlinks a[href="/help.html"]').count()) === 1 && (await pg.locator('.footlinks a[href="/policies.html"]').count()) === 1);
  // الهجري في الكِت
  await pg.goto(base + "/kit.html?o=wedding", { waitUntil: "load" }); await pg.evaluate(() => localStorage.removeItem("namq-kit-v1"));
  await pg.goto(base + "/kit.html?o=wedding", { waitUntil: "load" }); await pg.waitForTimeout(1200);
  const hij = pg.locator('[data-k="hijri"]');
  ok("خيار التاريخ الهجري ظاهر", (await hij.count()) === 1);
  const before = await pg.evaluate(() => document.getElementById("pv").toDataURL().length);
  await hij.check(); await pg.waitForTimeout(500);
  const after = await pg.evaluate(() => document.getElementById("pv").toDataURL().length);
  ok("تفعيل الهجري يغيّر التصميم", before !== after && (await pg.evaluate(() => window.NAMQKIT.state.d.hijri === true)));
  // MP4
  const ep = await (await b.newContext({ viewport: { width: 1100, height: 900 }, acceptDownloads: true })).newPage(); ep.on("pageerror", (e) => errs.push(e.message));
  await ep.goto(base + "/editor.html?mode=video", { waitUntil: "load" }); await ep.evaluate(() => window.NAMQ.ready); await ep.waitForTimeout(1500);
  ok("زر MP4 ظاهر ومفعّل للقالب المتحرك", (await ep.locator("#xMp4").isVisible()) && !(await ep.locator("#xMp4").isDisabled()));
  const dl = ep.waitForEvent("download", { timeout: 60000 }); await ep.click("#xMp4"); const d = await dl;
  const out = path.resolve(ROOT, "../test-output/extras-" + mode + "." + d.suggestedFilename().split(".").pop()); await d.saveAs(out);
  ok("تسجيل فيديو MP4", /\.mp4$/.test(d.suggestedFilename()) && fs.statSync(out).size > 100000, d.suggestedFilename() + " " + fs.statSync(out).size);
  ok("لا أخطاء جافاسكربت", errs.length === 0, errs.join(" | "));
} finally { await b.close(); srv && srv.close(); }
console.log(res.filter((r) => r.ok).length + "/" + res.length);
