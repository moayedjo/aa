/* نمق — حسابات الأعضاء (Wix Members) ومزامنة «تصاميمي» و«المفضلة».
   تسجيل الدخول وإنشاء الحساب يتمّان في صفحة Wix الجاهزة (OAuth + PKCE)، ثم نرجع إلى /account.html.
   docs: https://dev.wix.com/docs/go-headless/authentication/members/wix-login-page/add-a-wix-login-page-rest */
import { wixRequest, mintTokens, setTokens, loadTokens, clearTokens } from "/js/wix/client.js";
import { WIX_CLIENT_ID } from "/js/wix/config.js";

const CB = location.origin + "/account.html";
const OKEY = "namq-oauth";
const COL = "NamqMemberData";
const TKEY = "namq-sync-t"; // آخر وقت تعديل محلي لكل مفتاح

const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const rand = (n = 32) => b64url(crypto.getRandomValues(new Uint8Array(n)));
const sha256 = async (s) => b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));

export function isMember() {
  const t = loadTokens();
  return !!(t && t.role === "member" && t.refreshToken);
}

/** يفتح صفحة Wix للدخول أو إنشاء حساب، ثم يرجع إلى returnTo */
export async function login(returnTo = location.pathname + location.search) {
  const verifier = rand(48), state = rand(16);
  localStorage.setItem(OKEY, JSON.stringify({ verifier, state, returnTo, t: Date.now() }));
  const body = {
    auth: {
      authRequest: {
        redirectUri: CB,
        clientId: WIX_CLIENT_ID,
        codeChallenge: await sha256(verifier),
        codeChallengeMethod: "S256",
        responseMode: "fragment",
        responseType: "code",
        scope: "offline_access",
        state,
      },
    },
    preferences: { additionalQueryParameters: { lang: document.documentElement.lang === "en" ? "en" : "ar" } },
  };
  const r = await wixRequest("/_api/redirects-api/v1/redirect-session", { body });
  location.href = r.redirectSession.fullUrl;
}

/** على /account.html: يحوّل code الراجع من Wix إلى توكنات عضو. يرجّع null إذا ما في دخول بالرابط */
export async function finishLogin() {
  const h = new URLSearchParams(location.hash.slice(1));
  if (!h.get("code") && !h.get("error")) return null;
  history.replaceState(null, "", location.pathname + location.search);
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(OKEY) || "null"); } catch (e) {}
  localStorage.removeItem(OKEY);
  if (h.get("error")) throw new Error(h.get("error_description") || h.get("error"));
  if (!saved || saved.state !== h.get("state")) throw new Error("STATE");
  const tokens = await mintTokens({ grantType: "authorization_code", code: h.get("code"), codeVerifier: saved.verifier, redirectUri: CB }, "member");
  setTokens(tokens);
  try { await syncAll(); } catch (e) { /* المزامنة تُعاد في الزيارة الجاية */ }
  return saved.returnTo || "/account.html";
}

export async function logout() {
  let url = location.origin + "/index.html";
  try {
    const r = await wixRequest("/_api/redirects-api/v1/redirect-session", { body: { logout: { clientId: WIX_CLIENT_ID }, callbacks: { postFlowUrl: url } } });
    url = r.redirectSession.fullUrl || url;
  } catch (e) {}
  clearTokens();
  try { localStorage.removeItem("namq-owner"); localStorage.removeItem("namq-buys"); } catch (e) {} /* المشتريات محفوظة على الحساب، ولا تنتقل لمن يستخدم الجهاز بعده */
  location.href = url;
}

let meCache = null;
export async function me() {
  if (!isMember()) return null;
  meCache ??= wixRequest("/members/v1/members/my", { method: "GET", query: { fieldsets: "FULL" } }).then((r) => r.member).catch((e) => { meCache = null; throw e; });
  return meCache;
}

export function displayName(m) {
  if (!m) return "";
  const p = m.profile || {}, c = m.contact || {};
  return p.nickname || [c.firstName, c.lastName].filter(Boolean).join(" ") || (m.loginEmail || "").split("@")[0] || "";
}

export async function myPlans() {
  const r = await wixRequest("/pricing-plans/v2/member/orders", { method: "GET" });
  return r.orders || [];
}

/* ---------- المزامنة ---------- */
const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
const times = () => { try { return JSON.parse(localStorage.getItem(TKEY) || "{}"); } catch (e) { return {}; } };
const setTime = (k, t) => { const m = times(); m[k] = t; try { localStorage.setItem(TKEY, JSON.stringify(m)); } catch (e) {} };
const syncKeys = () => {
  const out = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && (k === "namq-favs" || k === "namq-buys" || (k.startsWith("namq-draft-") && !k.startsWith("namq-draft-tpl-")))) out.push(k);
  }
  return out;
};

async function remoteAll() {
  const r = await wixRequest("/wix-data/v2/items/query", { body: { dataCollectionId: COL, query: { paging: { limit: 1000 } } } });
  const map = {};
  for (const it of r.dataItems || []) {
    const d = it.data || {};
    try { map[d.key] = { id: it.id, ...JSON.parse(d.value) }; } catch (e) {}
  }
  return map;
}

async function push(key, raw, t) {
  const m = await me();
  const body = { dataCollectionId: COL, dataItem: { id: m.id + "_" + fnv(key), data: { key, value: JSON.stringify({ t, v: raw }) } } };
  await wixRequest("/wix-data/v2/items/save", { body });
  setTime(key, t);
}

/** يدمج المحلي مع الحساب: الأحدث يكسب، والمفضلة تُجمع */
export async function syncAll() {
  if (!isMember()) return;
  const remote = await remoteAll(), local = times();
  const keys = new Set([...syncKeys(), ...Object.keys(remote)]);
  for (const k of keys) {
    const lv = localStorage.getItem(k), rv = remote[k];
    if (k === "namq-favs") {
      let a = [], b = [];
      try { a = JSON.parse(lv || "[]"); } catch (e) {}
      try { b = JSON.parse((rv && rv.v) || "[]"); } catch (e) {}
      const u = Array.from(new Set([...a, ...b]));
      localStorage.setItem(k, JSON.stringify(u));
      if (!rv || u.length !== b.length) await push(k, JSON.stringify(u), Date.now());
      continue;
    }
    if (k === "namq-buys") { /* عمليات الشراء تُجمع من كل الأجهزة؛ وكل واحدة يُعاد التحقق منها عند Wix */
      const rd = (s) => { try { const a = JSON.parse(s || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
      const map = {}, b = rd(rv && rv.v);
      [...b, ...rd(lv)].forEach((x) => { if (x && x.id && x.s) map[x.id + "|" + x.s] = { ...map[x.id + "|" + x.s], ...x }; });
      const u = JSON.stringify(Object.values(map).sort((x, y) => x.t - y.t));
      localStorage.setItem(k, u);
      if (u !== JSON.stringify(b)) await push(k, u, Date.now());
      continue;
    }
    const lt = local[k] || (lv ? 1 : 0), rt = rv ? rv.t : 0;
    if (rv && rt > lt) { localStorage.setItem(k, rv.v); setTime(k, rt); }
    else if (lv && lt > rt) await push(k, lv, lt > 1 ? lt : Date.now());
  }
}

/** يُستدعى بعد كل حفظ محلي (المحرر، المفضلة) — يرفع بعد ثانيتين من آخر تعديل */
const timers = {};
export function queue(key) {
  setTime(key, Date.now());
  if (!isMember()) return;
  clearTimeout(timers[key]);
  timers[key] = setTimeout(() => { const v = localStorage.getItem(key); if (v != null) push(key, v, times()[key] || Date.now()).catch(() => {}); }, 2000);
}

/** لصفحات الموقع: زر الحساب في القائمة + مزامنة خفيفة عند الفتح */
export async function boot() {
  window.NAMQ_SYNC = { queue };
  const links = document.querySelectorAll("[data-account]");
  if (!isMember()) return;
  try {
    const m = await me(), n = displayName(m);
    links.forEach((a) => { const l = a.querySelector("[data-account-label]"); if (l && n) l.textContent = n; a.classList.add("in"); });
  } catch (e) {}
  syncAll().then(() => window.dispatchEvent(new Event("namq-synced"))).catch(() => {});
}
