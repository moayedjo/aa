// يتحقق من قفل الدفع وفتحه: node verify-pay.mjs
// يشغّل الملفات المحلية مع NAMQ_PAYMENTS_ON=true، ويحاكي ردود Wix لعمليات الشراء (لا دفع حقيقي).
// آخر اختبار يستخدم Wix الحقيقي: عربة غير مدفوعة لازم تبقى مقفلة، وزر الشراء لازم يوصل لصفحة الدفع.
import { chromium, devices } from "playwright";
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../live");
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml" };
const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split("?")[0]), f = path.join(ROOT, p === "/" ? "/index.html" : p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f); if (p === "/pay-config.js") b = b.toString().replace("NAMQ_PAYMENTS_ON = false", "NAMQ_PAYMENTS_ON = true");
  r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); r.end(b); }).listen(8811);
const base = "http://localhost:8811", SLUG = "دعوة-زفاف-بصورتكم-إطار-دانتيل-ستوري-1080-1920", PID = "497db638-a6a1-4494-8f70-f81439bbd2bb", KIT = "namq-party-kit";
let bad = 0; const ok = (n, c, d = "") => { if (!c) bad++; console.log((c ? "✓ " : "✗ ") + n + (c ? "" : " — " + d)); };
const b = await chromium.launch();
const line = (id) => [{ catalogReference: { catalogItemId: id } }];
const CART = "11111111-1111-4111-8111-111111111111", ORD = "22222222-2222-4222-8222-222222222222";
/* s: {cart, order, checkout, plans, member, buys, down} */
async function run(url, s, fn) {
  const ctx = await b.newContext({ ...devices["iPhone 13"], acceptDownloads: true });
  if (s.catalog) await ctx.route(/pricing-plans\/v3\/plans\/query/, (rt) => rt.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: JSON.stringify(s.catalog) }));
  await ctx.route(/wixapis\.com\/(ecom\/v2\/carts\/1111|ecom\/v1|pricing-plans\/v2\/member|members|wix-data\/v2\/items\/(save|query))/, async (rt) => {
    const u = rt.request().url(), J = (st, o) => rt.fulfill({ status: st, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(o) });
    if (rt.request().method() === "OPTIONS") return rt.fulfill({ status: 200, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
    if (u.includes("/items/query")) { if ((rt.request().postData() || "").includes("NamqMemberData")) return J(200, { dataItems: s.remote ? [{ id: "x", data: { key: "namq-buys", value: JSON.stringify({ t: 1, v: JSON.stringify(s.remote) }) } }] : [] }); return rt.continue(); }
    if (u.includes("/items/save")) return J(200, {});
    if (s.down) return J(500, { message: "down" });
    if (u.includes("/members/")) return J(200, { member: { id: s.member || "m1", loginEmail: "a@example.com" } });
    if (u.includes("/member/orders")) return J(200, { orders: s.plans || [] });
    const o = u.includes("/carts/") ? s.cart && { cart: s.cart } : u.includes("/orders/") ? s.order && { order: s.order } : s.checkout && { checkout: s.checkout };
    return o ? J(200, o) : J(404, { message: "nf" });
  });
  const pg = await ctx.newPage(); const errs = []; pg.on("pageerror", (e) => { if (pg.url().startsWith(base)) errs.push(e.message); });
  await pg.goto(base + "/favicon.svg");
  await pg.evaluate(([bs, m]) => { if (bs) localStorage.setItem("namq-buys", JSON.stringify(bs)); if (m) localStorage.setItem("wix-visitor-d2cc7c89-4f19-45b1-a547-f8ceec8f2e53", JSON.stringify({ accessToken: "t", refreshToken: "r", expiresAt: Date.now() + 36e5, role: "member" })); }, [s.buys || null, s.member || null]);
  if (s.pre) await pg.evaluate(s.pre);
  await pg.goto(base + url, { waitUntil: "load" });
  try { await fn(pg, errs); } catch (e) { ok(url, false, e.message.split("\n")[0]); } finally { await ctx.close(); }
}
const ED = "/editor.html?mode=static&p=" + encodeURIComponent(SLUG);
const mine = (sl = SLUG, p = PID) => [{ id: CART, s: sl, p, t: Date.now() }];
/* الفحص المباشر للدالة، بدون فتح صفحة دفع */
const chk = (pg, sl = SLUG) => pg.evaluate((x) => window.NAMQ_PAY.check(x).then(String, () => "error"), sl);
const cases = [
  ["زائر بلا شراء: مقفل", {}, "false"],
  ["علامة مزورة بالمتصفح لا تفتح", { pre: () => { localStorage.setItem("namq-paid-" + "دعوة-زفاف-بصورتكم-إطار-دانتيل-ستوري-1080-1920", "1"); localStorage.setItem("namq-sub-until", "9e15"); localStorage.setItem("namq-owner", "1145738b-0554-4b65-8569-876118dbab79"); } }, "false"],
  ["طلب مدفوع: مفتوح", { buys: mine(), cart: { orderId: ORD }, order: { status: "APPROVED", paymentStatus: "PAID", lineItems: line(PID) } }, "true"],
  ["طلب غير مدفوع: مقفل", { buys: mine(), cart: { orderId: ORD }, order: { status: "APPROVED", paymentStatus: "NOT_PAID", lineItems: line(PID) }, checkout: { completed: true, lineItems: line(PID) } }, "false"],
  ["طلب مسترجع بالكامل: مقفل", { buys: mine(), cart: { orderId: ORD }, order: { status: "APPROVED", paymentStatus: "FULLY_REFUNDED", lineItems: line(PID) } }, "false"],
  ["طلب ملغى: مقفل", { buys: mine(), cart: { orderId: ORD }, order: { status: "CANCELED", paymentStatus: "PAID", lineItems: line(PID) } }, "false"],
  ["مدفوع لقالب آخر: مقفل", { buys: mine(), cart: { orderId: ORD }, order: { status: "APPROVED", paymentStatus: "PAID", lineItems: line("x") } }, "false"],
  ["اشترى كزائر ثم سجّل (الطلب غير مقروء، الدفع مكتمل): مفتوح", { member: "m1", buys: mine(), cart: { orderId: ORD }, checkout: { completed: true, lineItems: line(PID) } }, "true"],
  ["عربة لم تكتمل: مقفل", { buys: mine(), cart: {}, checkout: { completed: false, lineItems: line(PID) } }, "false"],
  ["عضو اشترى من جهاز آخر: مفتوح", { member: "m1", remote: mine(), cart: { orderId: ORD }, order: { status: "APPROVED", paymentStatus: "PAID", lineItems: line(PID) } }, "true"],
  ["اشتراك فعّال مدفوع: مفتوح", { member: "m1", plans: [{ status: "ACTIVE", lastPaymentStatus: "PAID", planId: "c71e81de" }] }, "true"],
  ["اشتراك فشل دفعه: مقفل", { member: "m1", plans: [{ status: "ACTIVE", lastPaymentStatus: "FAILED", planId: "c71e81de" }] }, "false"],
  ["اشتراك منتهٍ: مقفل", { member: "m1", plans: [{ status: "ENDED", lastPaymentStatus: "PAID", planId: "c71e81de" }] }, "false"],
  ["الخطة المجانية لا تفتح المدفوع", { member: "m1", plans: [{ status: "ACTIVE", lastPaymentStatus: "PAID", planId: "9d8b2e8e-01ea-47de-a3ef-67c1db5eb9c7" }] }, "false"],
  ["الاشتراك لا يفتح تنسيق حفلات", { member: "m1", plans: [{ status: "ACTIVE", lastPaymentStatus: "PAID", planId: "c71e81de" }], slug: KIT }, "false"],
  ["صاحب المتجر: مفتوح", { member: "1145738b-0554-4b65-8569-876118dbab79" }, "true"],
  ["انقطاع الاتصال: خطأ واضح وليس فتحًا", { buys: mine(), down: true }, "error"],
];
await Promise.all([0, 1, 2, 3].map(async (w) => { for (let i = w; i < cases.length; i += 4) { const [n, s, want] = cases[i]; await run("/help.html", s, async (pg) => { const r = await chk(pg, s.slug); ok(n, r === want, r); }); } }));
const paid = { buys: mine(), cart: { orderId: ORD }, order: { status: "APPROVED", paymentStatus: "PAID", lineItems: line(PID) } };
const visitor = await b.newContext(), vp = await visitor.newPage(); let catalog = null;
vp.on("response", async (r) => { if (/plans\/query/.test(r.url()) && r.request().method() === "POST") catalog = await r.json().catch(() => catalog); });
await vp.goto(base + "/plans.html"); await vp.waitForFunction(() => document.querySelectorAll(".plan").length === 3, null, { timeout: 30000 });
await vp.waitForTimeout(300); await visitor.close();
await Promise.all([
  run(ED + "&paid=1", paid, async (pg, errs) => {
    await pg.waitForFunction(() => /تم الدفع/.test(document.getElementById("resMsg").textContent), null, { timeout: 40000 });
    const [d] = await Promise.all([pg.waitForEvent("download", { timeout: 30000 }), pg.click("#xPng")]);
    ok("المحرّر بعد الدفع: رسالة تأكيد وتنزيل PNG", /\.png$/.test(d.suggestedFilename())); ok("بلا أخطاء JavaScript", !errs.length, errs.join("|"));
    ok("الرابط نُظّف من paid", !pg.url().includes("paid="));
  }),
  run(ED, {}, async (pg) => { /* Wix الحقيقي: شراء بدون دفع */
    await pg.evaluate(() => window.NAMQ.ready); let dl = 0; pg.on("download", () => dl++);
    await pg.click("#xPng"); await pg.waitForURL((u) => !u.href.startsWith(base), { timeout: 60000 }).catch(() => {});
    ok("زر التنزيل يحوّل لصفحة الدفع بدون تنزيل", !pg.url().startsWith(base) && !dl, pg.url() + " " + (await pg.locator("#resMsg").textContent().catch(() => "")));
    console.log("   →", new URL(pg.url()).host + new URL(pg.url()).pathname);
    await pg.waitForTimeout(6000); await pg.screenshot({ path: process.env.SHOT || "/tmp/checkout.png" });
    await pg.goto(base + "/help.html"); const id = await pg.evaluate(() => JSON.parse(localStorage.getItem("namq-buys"))[0].id);
    await pg.context().unrouteAll(); ok("عربة حقيقية غير مدفوعة تبقى مقفلة", (await chk(pg)) === "false" && /^[0-9a-f-]{36}$/.test(id));
  }),
  run("/kit.html", {}, async (pg, errs) => {
    await pg.waitForTimeout(2500); let dl = 0; pg.on("download", () => dl++);
    await pg.click("#build"); await pg.waitForURL((u) => !u.href.startsWith(base), { timeout: 60000 }).catch(() => {});
    ok("تنسيق حفلات: يحوّل لصفحة الدفع بدون تنزيل", !pg.url().startsWith(base) && !dl, await pg.locator("#outMsg").textContent().catch(() => ""));
    ok("تنسيق حفلات: بلا أخطاء", !errs.length, errs.join("|"));
  }),
  run("/kit.html?paid=1", { buys: mine(KIT, "2c6a75c1-4b34-448d-ab5a-e4730faac4d3"), cart: { orderId: ORD }, order: { status: "APPROVED", paymentStatus: "PAID", lineItems: line("2c6a75c1-4b34-448d-ab5a-e4730faac4d3") } }, async (pg) => {
    await pg.waitForFunction(() => /تم الدفع|لم يصلنا/.test(document.getElementById("outMsg").textContent), null, { timeout: 40000 });
    const m = await pg.locator("#outMsg").textContent(); ok("تنسيق حفلات بعد الدفع: رسالة تأكيد", /تم الدفع/.test(m), m);
  }),
  run("/plans.html?sub=m", { catalog, member: "m1", plans: [{ status: "ACTIVE", lastPaymentStatus: "PAID", planId: "c71e81de-5d74-4cce-a36f-f1082250f110" }] }, async (pg, errs) => {
    await pg.waitForFunction(() => /تم تفعيل اشتراكك/.test(document.body.textContent) && document.querySelectorAll(".plan").length === 3, null, { timeout: 30000 });
    ok("صفحة الاشتراك تؤكد التفعيل", !errs.length, errs.join("|"));
  }),
  run("/index.html", {}, async (pg) => {
    await pg.waitForSelector(".tile:not(.sk)", { timeout: 30000 });
    ok("منتج الحفلات لا يظهر بين القوالب", !(await pg.evaluate(() => document.body.innerHTML.includes("namq-party-kit"))));
  }),
]);
await b.close(); srv.close(); console.log(bad ? bad + " FAILED" : "ALL PASS"); process.exit(bad ? 1 : 0);
