/* نمق — صفحة «حسابي» */
import { isMember, login, logout, finishLogin, me, displayName, myPlans, syncAll } from "/js/namq-auth.js";

const $ = (id) => document.getElementById(id);
const en = document.documentElement.lang === "en";
const T = (ar, e) => (en ? e : ar);
if (en) document.querySelectorAll("[data-en]").forEach((x) => { x.textContent = x.dataset.en; });
const msg = (s) => { $("msg").textContent = s || ""; $("msg").hidden = !s; };
const fmtDate = (d) => { try { return new Date(d).toLocaleDateString(en ? "en-GB" : "ar-AE-u-nu-latn", { year: "numeric", month: "long", day: "numeric" }); } catch (e) { return "—"; } };

function guest(note) {
  msg(note || "");
  $("guest").hidden = false;
  $("doLogin").onclick = async (ev) => {
    ev.currentTarget.disabled = true;
    try { await login("/account.html"); } catch (e) { ev.currentTarget.disabled = false; msg(T("ما قدرنا نفتح صفحة الدخول. جرّب مرة ثانية.", "Couldn't open the sign-in page. Try again.")); }
  };
}

function tabs() {
  const show = (k) => {
    document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tab === k)));
    document.querySelectorAll("[data-pane]").forEach((p) => { p.hidden = p.dataset.pane !== k; });
    history.replaceState(null, "", "#" + k);
  };
  document.querySelectorAll("[data-tab]").forEach((b) => { b.onclick = () => show(b.dataset.tab); });
  const h = location.hash.slice(1);
  if (["profile", "plan", "sync"].includes(h)) show(h);
}

function countLocal() {
  let d = 0, f = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("namq-draft-") && !k.startsWith("namq-draft-tpl-")) d++; }
    f = JSON.parse(localStorage.getItem("namq-favs") || "[]").length;
  } catch (e) {}
  return { d, f };
}

function paintSync(ok) {
  const c = countLocal();
  $("syncState").textContent = ok ? T("كل شي محفوظ على حسابك", "Everything is saved to your account") : T("ما قدرنا نزامن هلأ", "Couldn't sync right now");
  $("syncCount").textContent = T(`${c.d} تصميم · ${c.f} بالمفضلة`, `${c.d} designs · ${c.f} favourites`);
}

async function plan() {
  const box = $("planBox");
  try {
    const orders = await myPlans();
    const act = orders.find((o) => o.status === "ACTIVE");
    if (act) {
      $("badge").textContent = act.planName || T("مشترك", "Subscribed"); $("badge").classList.add("pro");
      const end = act.endDate ? T("يتجدد أو ينتهي في ", "Renews or ends on ") + fmtDate(act.endDate) : T("بدون تاريخ انتهاء", "No end date");
      box.innerHTML = `<p><span class="badge pro"></span></p><p class="note"></p>`;
      box.querySelector(".badge").textContent = act.planName || T("مشترك", "Subscribed");
      box.querySelector(".note").textContent = end;
    } else {
      box.innerHTML = `<p><span class="badge"></span></p><p class="note"></p><a class="btn pri" href="/plans.html"></a>`;
      box.querySelector(".badge").textContent = T("مجاني", "Free");
      box.querySelector(".note").textContent = T("بتقدر تشتري أي قالب لحاله، أو تشترك وتفتح كل القوالب.", "Buy any template on its own, or subscribe to unlock them all.");
      box.querySelector("a").textContent = T("شوف خطط الاشتراك", "See subscription plans");
    }
  } catch (e) {
    box.innerHTML = `<p class="note"></p>`;
    box.querySelector(".note").textContent = T("ما قدرنا نجيب حالة الاشتراك هلأ.", "Couldn't load your subscription right now.");
  }
}

/* القوالب المشتراة: فقط ما أكّد Wix دفعه عند فتحه */
async function purchases() {
  const list = window.NAMQ_PAY && window.NAMQ_PAY.list ? window.NAMQ_PAY.list().filter((b) => b.ok) : [];
  const slugs = [...new Set(list.map((b) => b.s))];
  if (!slugs.length) return;
  const cat = await import("/js/wix/catalog.js").catch(() => null);
  const items = await Promise.all(slugs.map(async (s) => {
    const kit = s === window.NAMQ_PAY.KIT; let name = "";
    if (kit) name = T("تنسيق حفلات", "Event kits"); else { try { name = (await cat.fetchProductBySlug(s)).name; } catch (e) {} }
    const a = document.createElement("a"); a.className = "btn"; a.textContent = name || s.replace(/-/g, " ");
    a.href = kit ? "/kit.html" : "/editor.html?mode=static&p=" + encodeURIComponent(s); return a;
  }));
  $("buysBox").replaceChildren(...items); $("buysBox").hidden = false; $("buysNote").hidden = true;
}

async function member() {
  let m;
  try { m = await me(); } catch (e) {
    guest(T("انتهت جلستك. سجّل دخولك مرة ثانية.", "Your session ended. Please sign in again.")); return;
  }
  msg("");
  $("member").hidden = false;
  const name = displayName(m) || T("عضو نمق", "Namq member");
  $("name").textContent = name;
  $("av").textContent = name.trim().charAt(0).toUpperCase() || "ن";
  $("email").textContent = m.loginEmail || "";
  $("since").textContent = m.createdDate ? fmtDate(m.createdDate) : "—";
  $("mid").textContent = m.id;
  $("copyId").onclick = async () => { try { await navigator.clipboard.writeText(m.id); $("copyId").textContent = T("تم النسخ", "Copied"); } catch (e) {} };
  $("doLogout").onclick = () => logout();
  tabs();
  plan();
  const run = async () => { $("syncState").textContent = T("جارٍ المزامنة…", "Syncing…"); try { await syncAll(); paintSync(true); purchases(); } catch (e) { paintSync(false); } };
  $("syncNow").onclick = run;
  run();
}

(async () => {
  try {
    const back = await finishLogin();
    if (back && back !== "/account.html" && back.startsWith("/")) { location.replace(back); return; }
  } catch (e) {
    guest(T("ما اكتمل تسجيل الدخول. جرّب مرة ثانية.", "Sign-in didn't complete. Please try again.")); return;
  }
  if (isMember()) member(); else guest();
})();
