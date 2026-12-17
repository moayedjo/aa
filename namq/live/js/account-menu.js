/* نمق — زر الحساب في الهيدر (دخول / صورة العضو مع قائمة) */
import { isMember, login, logout, me, displayName, myPlans, boot } from "/js/namq-auth.js";

const en = () => document.documentElement.lang === "en";
const T = (ar, e) => (en() ? e : ar);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export async function activePlan() {
  try {
    const o = (await myPlans()).find((x) => x.status === "ACTIVE");
    return o || null;
  } catch (e) { return null; }
}

async function render(host) {
  if (!isMember()) {
    host.innerHTML = `<button type="button" class="pill acct-in">${T("دخول", "Sign in")}</button>`;
    host.querySelector("button").onclick = (ev) => { ev.currentTarget.disabled = true; login().catch(() => { ev.currentTarget.disabled = false; }); };
    return;
  }
  let m = null;
  try { m = await me(); } catch (e) {}
  const name = displayName(m) || T("حسابي", "Account"), email = (m && m.loginEmail) || "";
  host.innerHTML = `<button type="button" class="avatar" aria-haspopup="true" aria-expanded="false" aria-label="${esc(T("حسابي", "Account"))}">${esc(name.trim().charAt(0).toUpperCase() || "ن")}</button>
  <div class="acct-menu" role="menu" hidden>
    <div class="acct-head"><b>${esc(name)}</b><span class="note">${esc(email)}</span><span class="badge" data-plan>${T("مجاني", "Free")}</span></div>
    <a class="btn pri acct-up" href="/plans.html" data-up>${T("اشترك وافتح كل القوالب", "Subscribe to unlock all templates")}</a>
    <a role="menuitem" href="/account.html">${T("حسابي", "My account")}</a>
    <a role="menuitem" href="/index.html?view=mine">${T("تصاميمي", "My designs")}</a>
    <a role="menuitem" href="/plans.html">${T("الاشتراك", "Subscription")}</a>
    <button type="button" role="menuitem" class="acct-out">${T("تسجيل الخروج", "Sign out")}</button>
  </div>`;
  const b = host.querySelector(".avatar"), menu = host.querySelector(".acct-menu");
  const close = () => { menu.hidden = true; b.setAttribute("aria-expanded", "false"); };
  b.onclick = (ev) => { ev.stopPropagation(); menu.hidden = !menu.hidden; b.setAttribute("aria-expanded", String(!menu.hidden)); };
  document.addEventListener("click", (ev) => { if (!host.contains(ev.target)) close(); });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") close(); });
  host.querySelector(".acct-out").onclick = () => logout();
  const p = await activePlan();
  if (p) {
    host.querySelector("[data-plan]").textContent = p.planName || T("مشترك", "Subscribed");
    host.querySelector("[data-plan]").classList.add("pro");
    host.querySelector("[data-up]").hidden = true;
  }
}

export function mount() {
  document.querySelectorAll("[data-acct]").forEach((h) => render(h));
  boot();
}

mount();
