// يفحص لوحة الإدارة محليًا بردود Wix وهمية: node verify-panel.mjs <bg.jpg> [out-dir]
import { chromium } from "playwright"; import fs from "node:fs"; import path from "node:path";
const D = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../admin/panel.html"), BG = process.argv[2], OUT = process.argv[3];
const html = '<!doctype html><html data-theme="THEME"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">' + fs.readFileSync(D, "utf8");
let bad = 0; const ok = (n, c, d = "") => { if (!c) bad++; console.log((c ? "✓ " : "✗ ") + n + (c ? "" : " — " + d)); };
const mock = () => { const calls = (window.__calls = []); let failOnce = true;
  const P = (i) => ["id" + i, (i ? "دعوة زفاف · ورد أبيض وأوراق ذهبية " + i : "تنسيق حفلات") + " — ستوري 1080×1920", i ? "slug-" + i : "namq-party-kit", i % 7 ? 1 : 0, "6.49", i ? "f8300ae4-823e-4ad6-955a-f4ffc232e7f6" : "", i % 9 ? "ثابت" : "مجاني", ""];
  const R = { stats: (a) => ({ members: 1, active: 0, data: ["TOTAL_SESSIONS", "TOTAL_UNIQUE_VISITORS", "TOTAL_SALES", "TOTAL_ORDERS"].map((type, k) => ({ type, total: k > 1 ? 0 : 45, values: Array.from({ length: a.days }, (_, i) => ({ date: new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10), value: k > 1 ? 0 : (i * 7) % 11 })) })) }),
    list: (a) => ({ next: a.cursor ? null : "c", rows: Array.from({ length: 100 }, (_, i) => P(i + (a.cursor ? 100 : 0))) }), thumbs: () => ({}), price: (a) => ({ price: a.price }), show: (a) => ({ visible: a.visible }),
    publish: (a) => { if (failOnce) { failOnce = false; return { done: false, step: "القسم", id: "x", error: "test" }; } return { done: true, id: "x", slug: a.slug }; },
    subs: () => ({ total: 1, members: [{ id: "m", email: "member@example.com", name: "<b>x</b>", at: "2026-12-01" }], plans: [{ plan: "اشتراك شهري", who: "m", st: "ACTIVE", pay: "PAID", from: "2026-12-01", next: "2027-01-01" }] }), orders: () => [] };
  window.claude = { use: async () => ({ callTool: async (s, t, i) => { calls.push([t, i]); if (t !== "ExecuteWixAPI") return { payload: { files: [{ id: "114573_" + "a".repeat(31) + calls.length % 10 + "~mv2.jpg" }] } };
    const op = i.reason.split(": ")[1], a = JSON.parse(i.code.match(/const A = (.*);\n/)[1]); (0, eval)("(" + i.code + ")"); return { content: [{ type: "text", text: JSON.stringify({ ok: 1, data: R[op](a) }) }] }; } }) }; };
const b = await chromium.launch();
async function go(w, theme, tag, full) {
  const c = await b.newContext({ viewport: { width: w, height: 900 }, hasTouch: w < 500 }), p = await c.newPage(), er = []; p.on("pageerror", (e) => er.push(e.message));
  await p.route("http://panel.test/", (r) => r.fulfill({ contentType: "text/html", body: html.replace("THEME", theme) })); await p.addInitScript(mock); await p.goto("http://panel.test/");
  const shot = async (n) => { if (OUT) await p.screenshot({ path: `${OUT}/panel-${tag}-${n}.png`, fullPage: true }); };
  const wide = async (n) => ok(`${tag} ${n}: بلا تمرير أفقي`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), await p.evaluate(() => document.documentElement.scrollWidth + ">" + innerWidth));
  await p.waitForSelector("#chart rect", { state: "attached" }); await wide("home"); await shot("home");
  await p.click('[data-tab="list"]'); await p.waitForSelector(".row"); ok(tag + " القائمة 200", (await p.innerText("#cnt")) === "200"); await wide("list"); 
  await p.fill("#q", "ابيض 14"); await p.waitForTimeout(350); ok(tag + " البحث المتسامح", (await p.locator(".row").count()) >= 1 && (await p.locator(".row").count()) < 30); await shot("list");
  await p.locator(".row input").first().fill("9.5"); await p.locator(".row .act button").first().click(); await p.waitForFunction(() => /حُفظ السعر/.test(document.querySelector(".row").innerText)); ok(tag + " تعديل السعر", true);
  await p.click('[data-tab="subs"]'); await p.waitForSelector("td"); ok(tag + " النص يُعرض كنص", (await p.locator("td b").count()) === 0); await wide("subs"); await shot("subs");
  await p.click('[data-tab="orders"]'); await p.waitForSelector("#ordersBody .empty b"); await wide("orders");
  await p.click('[data-tab="add"]'); await shot("add0"); await p.setInputFiles("#file", BG); await p.waitForSelector("#form:not([hidden])"); await p.waitForTimeout(900); await wide("add"); await shot("add");
  if (full) {
    await p.click("#pub"); ok("يرفض الاسم الناقص", /اكتب اسمًا/.test(await p.innerText("#pubMsg")));
    const cv = await p.locator("#cv").boundingBox(), y0 = await p.evaluate(() => els[2].y); const X = cv.x + cv.width / 2, Y = cv.y + (y0 / 1920) * cv.height;
    await p.mouse.move(X, Y); await p.mouse.down(); await p.mouse.move(X, Y + 20, { steps: 4 }); await p.mouse.up(); ok("السحب يحرّك النص", (await p.evaluate(() => els[2].y)) > y0 + 40);
    await p.fill("#title", "دعوة زفاف · اختبار"); await p.click("#pub"); await p.waitForFunction(() => /أكمل النشر/.test(document.getElementById("pub").textContent)); ok("فشل جزئي يعرض زر الإكمال", true);
    await p.click("#pub"); await p.waitForFunction(() => /نُشر/.test(document.getElementById("pubMsg").textContent));
    const calls = await p.evaluate(() => window.__calls.map(([t, i]) => [t, (i.imageBase64 || "").length, i.reason || "", i.code || ""])); const up = calls.filter((c) => c[0] !== "ExecuteWixAPI"), pb = calls.filter((c) => /publish/.test(c[2]));
    ok("صورتان فقط رغم الإعادة", up.length === 2); ok("الصور تحت حد 1MB", up.every((u) => u[1] < 1e6), String(up.map((u) => u[1])));
    const a = pb.map((x) => JSON.parse(x[3].match(/const A = (.*);\n/)[1])); ok("نفس الرابط بالمحاولتين", a[0].slug === a[1].slug); const d = JSON.parse(a[1].def);
    ok("التصميم كامل", d.elements.length === 7 && d.bgUrl.includes(a[1].bg) && d.elements.every((e) => /^#/.test(e.color) && !("s0" in e) && !("role" in e)), JSON.stringify(d.elements[0])); console.log("  ", a[1].slug, a[1].name);
    if (OUT) { fs.writeFileSync(OUT + "/thumb.b64", (await p.evaluate(() => window.__calls.filter((c) => c[0] !== "ExecuteWixAPI")[1][1].imageBase64))); fs.writeFileSync(OUT + "/thumb.jpg", Buffer.from(fs.readFileSync(OUT + "/thumb.b64", "utf8"), "base64")); }
    await p.setInputFiles("#file", BG); await p.waitForTimeout(700); ok("قالب جديد بعد النشر", (await p.locator("#pub").isEnabled()) && (await p.locator("#title").isEnabled()));
    await p.selectOption("#size", "1080"); await p.selectOption("#cat", { index: 4 }); await p.waitForTimeout(300); ok("المقاس المربع والشعار", await p.evaluate(() => cv.height === 1080 && els.some((e) => e.kind === "logo") && els.every((e) => bx(e).y > 0 && bx(e).y < 1080))); await shot("sq");
  }
  ok(tag + " بلا أخطاء", !er.length, er.join("|")); await c.close();
}
await Promise.all([go(390, "light", "m", false), go(1200, "light", "d", true), go(1200, "dark", "k", false)]);
await b.close(); console.log(bad ? bad + " FAILED" : "ALL PASS");
