import { createPlansStore } from "/js/wix/plans-store.js";
import { createPlanPurchaseStore } from "/js/wix/plan-purchase-store.js";
import { isMember, login } from "/js/namq-auth.js";

const root = document.getElementById("plans");
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const AR = { "per year": "سنويًا", "per month": "شهريًا", "per week": "أسبوعيًا" };
const num = (t) => { const n = String(t || "").match(/[0-9.,]+/); return n ? Number(n[0].replace(/,/g, "")) : NaN; };
const isFree = (t) => num(t) === 0 || /free|مجان/i.test(String(t || ""));
const money = (t) => { if (isFree(t)) return "مجانًا"; const v = num(t); return isNaN(v) ? t : "$" + v.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
/* يُفعَّل بعد ترقية باقة Wix وربط Stripe؛ قبلها لا نفتح صفحة دفع لا تكتمل */
const PAYMENTS_ON = !!window.NAMQ_PAYMENTS_ON;
const PAY = window.NAMQ_PAY;
let active = null, notice = "";
const plans = createPlansStore();
const purchase = createPlanPurchaseStore();

function render() {
  const list = plans.getState();
  const p = purchase.getState();
  if (list.plans === null) { root.innerHTML = '<p class="note">جارٍ التحميل…</p>'; return; }
  if (list.error) { root.innerHTML = '<p class="alert">' + esc(list.error) + "</p>"; return; }
  if (!list.plans.length) { root.innerHTML = '<p class="note">لا توجد باقات اشتراك متاحة حاليًا.</p>'; return; }
  let html = notice ? '<p class="note" role="status" style="flex-basis:100%;grid-column:1/-1">' + esc(notice) + "</p>" : "";
  const sorted = list.plans.slice().sort((a, b) => (isFree(a.price) ? 0 : num(a.price) || 0) - (isFree(b.price) ? 0 : num(b.price) || 0));
  const monthly = sorted.find((x) => /month/.test(x.billing || ""));
  sorted.forEach((plan) => {
    const busy = p.purchasingId === plan.id;
    const free = isFree(plan.price);
    const yearly = /year/.test(plan.billing || "");
    html += '<article class="plan"><h2>' + esc(plan.name) + "</h2>"
      + '<p><span class="amount">' + esc(money(plan.price)) + "</span> " + esc(free ? "" : (AR[plan.billing] || plan.billing || "")) + "</p>";
    if (yearly && monthly) { const save = Math.round((1 - num(plan.price) / (num(monthly.price) * 12)) * 100); if (save > 0) html += '<p class="note"><span class="badge pro">وفّر ' + save + "%</span> مقارنة بالشهري</p>"; }
    (plan.fees || []).forEach((f) => { html += '<p class="note">' + esc(f.name) + " " + esc(f.amount) + "</p>"; });
    if (plan.duration) html += '<p class="note">' + esc(plan.duration) + "</p>";
    if (plan.description) html += "<p>" + esc(plan.description) + "</p>";
    if ((plan.perks || []).length) html += "<ul>" + plan.perks.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>";
    if (free) html += isMember() ? '<button class="btn" type="button" disabled>مفعّلة على حسابك</button>' : '<button class="btn pri" type="button" data-join>ابدأ مجانًا</button>';
    else if (active && active.planId === plan.id) html += '<button class="btn" type="button" disabled>مفعّلة على حسابك</button>';
    else if (plan.buyable && !PAYMENTS_ON) html += '<button class="btn" type="button" disabled>متاح قريبًا</button>';
    else if (plan.buyable) {
      html += '<button class="btn pri" type="button" data-cycle="' + (/year/.test(plan.billing || "") ? "y" : "m") + '" data-plan="' + esc(plan.id) + '"' + (p.purchasingId ? " disabled" : "") + ">"
        + (busy ? "جارٍ التحويل إلى الدفع…" : "اشترك") + "</button>";
    }
    html += "</article>";
  });
  if (p.error) html += '<p class="alert" role="alert">' + esc(p.error) + "</p>";
  root.innerHTML = html;
}

plans.subscribe(render);
purchase.subscribe(render);
render();
plans.start();
root.addEventListener("click", (e) => {
  const j = e.target.closest("button[data-join]");
  if (j) { j.disabled = true; login("/plans.html").catch(() => { j.disabled = false; }); return; }
  const b = e.target.closest("button[data-plan]");
  if (b && !isMember()) { b.disabled = true; login("/plans.html").catch(() => { b.disabled = false; }); return; } /* الاشتراك مربوط بالحساب */
  if (b) purchase.purchase(b.dataset.plan, { thankYouPageUrl: location.origin + "/plans.html?sub=" + b.dataset.cycle }).catch(() => {});
});

/* حالة الاشتراك من Wix مباشرة (نفس العضو)، ومع الرجوع من الدفع ننتظر التأكيد */
if (PAY && PAY.on) (async () => {
  const back = PAY.returned === "sub";
  if (back) { notice = "نتحقق من الدفع…"; render(); }
  for (let i = 0; i < (back ? 6 : 1) && !active; i++) {
    if (i) await new Promise((r) => setTimeout(r, 2500));
    try { active = await PAY.activePlan(); } catch (e) { /* نعيد المحاولة */ }
  }
  if (back) notice = active ? "تم تفعيل اشتراكك. كل القوالب مفتوحة لك الآن." : "لم يصلنا تأكيد الدفع بعد. إذا اكتمل الدفع، حدّث الصفحة بعد دقيقة أو راسلنا على واتساب.";
  if (back || active) render();
})();
